import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormArray, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  CommuteLegService, RouteService,
  DestinationService, DelayReasonService, FareClassService
} from '../../services/entity.services';
import { CommuteRoute, Destination, DelayReason, FareClass } from '../../models/models';

@Component({
  selector: 'app-commute-entry',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './commute-entry.component.html',
  styleUrls: ['./commute-entry.component.css']
})
export class CommuteEntryComponent implements OnInit {
  private legSvc = inject(CommuteLegService);
  private routeSvc = inject(RouteService);
  private destSvc = inject(DestinationService);
  private delaySvc = inject(DelayReasonService);
  private fareSvc = inject(FareClassService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  routes = signal<CommuteRoute[]>([]);
  destinations = signal<Destination[]>([]);
  delayReasons = signal<DelayReason[]>([]);
  fareClasses = signal<FareClass[]>([]);
  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);

  form = this.fb.group({
    legs: this.fb.array([])
  });

  get legs() { return this.form.get('legs') as FormArray; }

  // Derived commute preview. FormArray/FormGroup state isn't a signal, so we
  // can't rely on computed() to track it — instead we recompute manually on
  // every valueChanges emission and store the result in a plain signal.
  derived = signal<{ start: string | null; end: string | null; destinationId: number | null; delaySeconds: number }>({
    start: null, end: null, destinationId: null, delaySeconds: 0
  });

  private recomputeDerived() {
    const controls = this.legs.controls;
    if (!controls.length) {
      this.derived.set({ start: null, end: null, destinationId: null, delaySeconds: 0 });
      return;
    }
    const first = controls[0].value;
    const last = controls[controls.length - 1].value;
    const start = first?.startTime || null;
    const end = last?.endTime || null;
    const rawDest = last?.destinationId;
    const destinationId = rawDest != null && rawDest !== '' ? Number(rawDest) : null;
    const delaySeconds = controls.reduce((sum, c) => sum + (Number(c.value.delaySeconds) || 0), 0);
    this.derived.set({ start, end, destinationId, delaySeconds });
  }

  ngOnInit() {
    forkJoin({
      routes: this.routeSvc.getAll(),
      destinations: this.destSvc.getAll(),
      delayReasons: this.delaySvc.getAll(),
      fareClasses: this.fareSvc.getAll()
    }).subscribe({
      next: data => {
        this.routes.set(data.routes);
        this.destinations.set(data.destinations);
        this.delayReasons.set(data.delayReasons);
        this.fareClasses.set(data.fareClasses);
        this.loading.set(false);
        this.addLeg();
        this.form.valueChanges.subscribe(() => this.recomputeDerived());
      },
      error: () => { this.error.set('Failed to load reference data.'); this.loading.set(false); }
    });
  }

  addLeg() {
    this.legs.push(this.fb.group({
      routeId: [null as number | null, Validators.required],
      destinationId: [null as number | null, Validators.required],
      delayReasonId: [null as number | null, Validators.required],
      fareClassId: [null as number | null, Validators.required],
      startTime: ['', Validators.required],
      endTime: ['', Validators.required],
      delaySeconds: [0],
      notes: ['']
    }));
    this.error.set(null);
    this.recomputeDerived();
  }

  removeLeg(index: number) {
    this.legs.removeAt(index);
    this.error.set(null);
    this.recomputeDerived();
  }

  destName(id: number | null) {
    if (id == null) return '—';
    return this.destinations().find(d => d.id === id)?.name ?? '—';
  }

  save() {
    this.error.set(null);

    if (this.legs.length === 0) {
      this.error.set('Add at least one leg before completing the commute.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Please fill in all required fields on every leg.');
      return;
    }

    this.saving.set(true);
    const legValues = this.legs.value as any[];

    // Post legs sequentially — the API groups unassigned legs in insertion order.
    // finalLeg=true on the last one triggers the API to create the Commute record.
    const postNext = (index: number) => {
      const leg = {
        ...legValues[index],
        routeId:      Number(legValues[index].routeId),
        destinationId: Number(legValues[index].destinationId),
        delayReasonId: Number(legValues[index].delayReasonId),
        fareClassId:   Number(legValues[index].fareClassId),
        delaySeconds:  Number(legValues[index].delaySeconds) || 0
      };
      const isFinal = index === legValues.length - 1;

      this.legSvc.createWithFinalLeg(leg, isFinal).subscribe({
        next: () => {
          if (!isFinal) {
            postNext(index + 1);
          } else {
            this.saving.set(false);
            this.router.navigate(['/commutes']);
          }
        },
        error: () => {
          this.saving.set(false);
          this.error.set(`Failed to save leg ${index + 1}. Please try again.`);
        }
      });
    };

    postNext(0);
  }
  cancel() { this.router.navigate(['/commutes']); }
}
