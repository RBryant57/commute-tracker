import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormArray, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  CommuteService, RouteService,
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
  private commuteSvc = inject(CommuteService);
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
    // Mirror the API: legs are ordered by start time; the commute starts with the
    // earliest leg, ends with the latest, and takes its destination from the earliest.
    const vals = controls.map(c => c.value as any);
    const timed = vals.filter(v => v.startTime).sort((x, y) => (x.startTime < y.startTime ? -1 : x.startTime > y.startTime ? 1 : 0));
    const first = timed[0];
    const last = timed[timed.length - 1];
    const start = first?.startTime || null;
    const end = last?.endTime || null;
    const rawDest = first?.destinationId;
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

    // One request: the API creates the commute and all its legs together,
    // so either everything is saved or nothing is.
    const legs = legValues.map(v => ({
      ...v,
      routeId:       Number(v.routeId),
      destinationId: Number(v.destinationId),
      delayReasonId: Number(v.delayReasonId),
      fareClassId:   Number(v.fareClassId),
      delaySeconds:  Number(v.delaySeconds) || 0
    }));

    this.commuteSvc.create({ legs }).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/commutes']);
      },
      error: err => {
        this.saving.set(false);
        const detail = typeof err?.error === 'string' ? err.error : err?.error?.detail;
        this.error.set(`The commute was not saved${detail ? ': ' + detail : ''}. Nothing was created; please try again.`);
      }
    });
  }
  cancel() { this.router.navigate(['/commutes']); }
}
