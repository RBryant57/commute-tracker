import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormArray, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  CommuteService, CommuteLegService, RouteService,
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
    startTime: ['', Validators.required],
    endTime: ['', Validators.required],
    destinationId: [null as number | null, Validators.required],
    delaySeconds: [0],
    notes: [''],
    legs: this.fb.array([])
  });

  get legs() { return this.form.get('legs') as FormArray; }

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
  }

  removeLeg(index: number) {
    this.legs.removeAt(index);
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.error.set(null);

    const { legs, ...commuteFields } = this.form.value as any;

    this.commuteSvc.create(commuteFields).subscribe({
      next: (commute: any) => {
        const legSaves = legs.map((leg: any) =>
          this.legSvc.create({ ...leg, commuteId: commute.id })
        );
        forkJoin(legSaves).subscribe({
          next: () => {
            this.saving.set(false);
            this.router.navigate(['/commutes']);
          },
          error: () => {
            this.saving.set(false);
            this.error.set('Commute created but some legs failed to save. Check the Legs page.');
          }
        });
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Failed to create commute.');
      }
    });
  }

  cancel() { this.router.navigate(['/commutes']); }
}
