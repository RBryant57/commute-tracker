import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CommuteService, DestinationService } from '../../services/entity.services';
import { Commute, Destination } from '../../models/models';
import { fmtDateTime, durationBetween, DurationPipe } from '../../shared/utils';

@Component({
  selector: 'app-commutes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, DurationPipe],
  templateUrl: './commutes.component.html',
  styleUrls: ['./commutes.component.css']
})
export class CommutesComponent implements OnInit {
  private svc = inject(CommuteService);
  private destSvc = inject(DestinationService);
  private fb = inject(FormBuilder);

  commutes = signal<Commute[]>([]);
  destinations = signal<Destination[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  showForm = signal(false);
  editingId = signal<number | null>(null);

  form = this.fb.group({
    startTime: ['', Validators.required],
    endTime: ['', Validators.required],
    destinationId: [null as number | null, Validators.required],
    delaySeconds: [0],
    notes: ['']
  });

  ngOnInit() {
    forkJoin({ commutes: this.svc.getAll(), destinations: this.destSvc.getAll() }).subscribe({
      next: ({ commutes, destinations }) => {
        this.commutes.set(commutes);
        this.destinations.set(destinations);
        this.loading.set(false);
      },
      error: () => { this.error.set('Failed to load data.'); this.loading.set(false); }
    });
  }

  load() {
    this.svc.getAll().subscribe({
      next: d => this.commutes.set(d),
      error: () => this.error.set('Failed to reload.')
    });
  }

  toggleForm() {
    if (this.showForm()) { this.showForm.set(false); this.editingId.set(null); this.form.reset({ delaySeconds: 0 }); }
    else this.showForm.set(true);
  }

  edit(c: Commute) {
    this.editingId.set(c.id);
    this.form.patchValue({ ...c, startTime: c.startTime?.slice(0, 16), endTime: c.endTime?.slice(0, 16) });
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save() {
    if (this.form.invalid) return;
    const id = this.editingId();
    if (!id) return; // new commutes are created on the commute-entry page
    const val = { ...(this.form.value as any), id };
    this.svc.update(id, val).subscribe({ next: () => { this.load(); this.toggleForm(); }, error: () => this.error.set('Save failed.') });
  }

  remove(id: number) {
    if (!confirm('Delete this commute?')) return;
    this.svc.delete(id).subscribe({ next: () => this.load(), error: () => this.error.set('Delete failed.') });
  }

  fmt = fmtDateTime;
  dur = durationBetween;
  destName(id: number) { return this.destinations().find(d => d.id === id)?.name ?? id; }
}
