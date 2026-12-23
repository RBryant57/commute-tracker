import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  CommuteLegService, CommuteService, RouteService,
  DestinationService, DelayReasonService, FareClassService
} from '../../services/entity.services';
import { CommuteLeg, Commute, CommuteRoute, Destination, DelayReason, FareClass } from '../../models/models';
import { fmtDateTime, durationBetween, DurationPipe } from '../../shared/utils';

@Component({
  selector: 'app-commute-legs',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DurationPipe],
  templateUrl: './commute-legs.component.html',
  styleUrls: ['./commute-legs.component.css']
})
export class CommuteLegsComponent implements OnInit {
  private svc = inject(CommuteLegService);
  private commuteSvc = inject(CommuteService);
  private routeSvc = inject(RouteService);
  private destSvc = inject(DestinationService);
  private delaySvc = inject(DelayReasonService);
  private fareSvc = inject(FareClassService);
  private activatedRoute = inject(ActivatedRoute);
  private fb = inject(FormBuilder);

  legs = signal<CommuteLeg[]>([]);
  commutes = signal<Commute[]>([]);
  routes = signal<CommuteRoute[]>([]);
  destinations = signal<Destination[]>([]);
  delayReasons = signal<DelayReason[]>([]);
  fareClasses = signal<FareClass[]>([]);
  filterCommuteId = signal<number | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  showForm = signal(false);
  editingId = signal<number | null>(null);

  form = this.fb.group({
    commuteId: [null as number | null, Validators.required],
    routeId: [null as number | null, Validators.required],
    destinationId: [null as number | null, Validators.required],
    delayReasonId: [null as number | null, Validators.required],
    fareClassId: [null as number | null, Validators.required],
    startTime: ['', Validators.required],
    endTime: ['', Validators.required],
    delaySeconds: [0],
    notes: ['']
  });

  ngOnInit() {
    const qId = this.activatedRoute.snapshot.queryParamMap.get('commuteId');
    if (qId) this.filterCommuteId.set(+qId);

    forkJoin({
      //legs: this.svc.getAll(qId ? +qId : undefined),
      legs: qId ? this.svc.getByCommuteId(+qId) : this.svc.getAll(),
      commutes: this.commuteSvc.getAll(),
      routes: this.routeSvc.getAll(),
      destinations: this.destSvc.getAll(),
      delayReasons: this.delaySvc.getAll(),
      fareClasses: this.fareSvc.getAll()
    }).subscribe({
      next: data => {
        this.legs.set(data.legs);
        this.commutes.set(data.commutes);
        this.routes.set(data.routes);
        this.destinations.set(data.destinations);
        this.delayReasons.set(data.delayReasons);
        this.fareClasses.set(data.fareClasses);
        this.loading.set(false);
      },
      error: () => { this.error.set('Failed to load data.'); this.loading.set(false); }
    });
  }

  load() {
    //this.svc.getAll(this.filterCommuteId() ?? undefined).subscribe({ next: d => this.legs.set(d) });
    const id = this.filterCommuteId();
    const obs = id ? this.svc.getByCommuteId(id) : this.svc.getAll();
    obs.subscribe({ next: d => this.legs.set(d) });
  }

  toggleForm() {
    if (this.showForm()) { this.showForm.set(false); this.editingId.set(null); this.form.reset({ delaySeconds: 0 }); }
    else this.showForm.set(true);
  }

  edit(l: CommuteLeg) {
    this.editingId.set(l.id);
    this.form.patchValue({ ...l, startTime: l.startTime?.slice(0, 16), endTime: l.endTime?.slice(0, 16) });
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save() {
    if (this.form.invalid) return;
    const val = this.form.value as any;
    const id = this.editingId();
    if (!id) return; // legs are created with their commute (commute-entry page)
    this.svc.update(id, { ...val, id }).subscribe({ next: () => { this.load(); this.toggleForm(); }, error: () => this.error.set('Save failed.') });
  }

  remove(id: number) {
    if (!confirm('Delete this leg?')) return;
    this.svc.delete(id).subscribe({ next: () => this.load(), error: () => this.error.set('Delete failed.') });
  }

  fmt = fmtDateTime;
  dur = durationBetween;
  routeName(id: number)  { return this.routes().find(r => r.id === id)?.name ?? id; }
  destName(id: number)   { return this.destinations().find(d => d.id === id)?.name ?? id; }
  delayName(id: number)  { return this.delayReasons().find(d => d.id === id)?.name ?? id; }
  fareName(id: number)   { return this.fareClasses().find(f => f.id === id)?.name ?? id; }
}
