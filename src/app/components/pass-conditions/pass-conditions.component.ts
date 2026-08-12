import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PassConditionService, RouteService, DelayReasonService } from '../../services/entity.services';
import { PassCondition, CommuteRoute, DelayReason } from '../../models/models';
import { fmtDate } from '../../shared/utils';

@Component({
  selector: 'app-pass-conditions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './pass-conditions.component.html',
  styleUrls: ['./pass-conditions.component.css']
})
export class PassConditionsComponent implements OnInit {
  private svc = inject(PassConditionService);
  private routeSvc = inject(RouteService);
  private delaySvc = inject(DelayReasonService);
  private fb = inject(FormBuilder);

  conditions = signal<PassCondition[]>([]);
  routes = signal<CommuteRoute[]>([]);
  delayReasons = signal<DelayReason[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  showForm = signal(false);
  editingId = signal<number | null>(null);

  sortCol = signal<string>('date');
  sortDir = signal<'asc' | 'desc'>('desc');

  form = this.fb.group({
    date: ['', Validators.required],
    routeId: [null as number | null, Validators.required],
    delayReasonId: [null as number | null, Validators.required],
    minutes: [null as number | null, Validators.required],
    usualMinutes: [null as number | null, Validators.required],
    notes: ['']
  });

  ngOnInit() {
    forkJoin({
      conditions: this.svc.getAll(),
      routes: this.routeSvc.getAll(),
      delayReasons: this.delaySvc.getAll()
    }).subscribe({
      next: data => {
        this.conditions.set(data.conditions);
        this.routes.set(data.routes);
        this.delayReasons.set(data.delayReasons);
        this.loading.set(false);
      },
      error: () => { this.error.set('Failed to load.'); this.loading.set(false); }
    });
  }

  load() { this.svc.getAll().subscribe({ next: d => this.conditions.set(d) }); }

  sort(col: string) {
    if (this.sortCol() === col) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortCol.set(col);
      this.sortDir.set('asc');
    }
  }

  sorted(): PassCondition[] {
    const col = this.sortCol();
    const dir = this.sortDir() === 'asc' ? 1 : -1;
    return [...this.conditions()].sort((a, b) => {
      const av = (a as any)[col];
      const bv = (b as any)[col];
      if (av == null) return 1;
      if (bv == null) return -1;
      return av < bv ? -dir : av > bv ? dir : 0;
    });
  }

  sortIcon(col: string): string {
    if (this.sortCol() !== col) return '↕';
    return this.sortDir() === 'asc' ? '↑' : '↓';
  }

  toggleForm() {
    if (this.showForm()) { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }
    else this.showForm.set(true);
  }

  edit(c: PassCondition) {
    this.editingId.set(c.id);
    this.form.patchValue({ ...c, date: c.date?.slice(0, 16) });
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save() {
    if (this.form.invalid) return;
    const val = this.form.value as any;
    const id = this.editingId();
    const obs = id ? this.svc.update(id, { ...val, id}) : this.svc.create(val);
    obs.subscribe({ next: () => { this.load(); this.toggleForm(); }, error: () => this.error.set('Save failed.') });
  }

  remove(id: number) {
    if (!confirm('Delete this record?')) return;
    this.svc.delete(id).subscribe({ next: () => this.load(), error: () => this.error.set('Delete failed.') });
  }

  fmtDate = fmtDate;
  routeName(id: number)  { return this.routes().find(r => r.id === id)?.name ?? id; }
  delayName(id: number)  { return this.delayReasons().find(d => d.id === id)?.name ?? id; }

  diffLabel(c: PassCondition) {
    const d = c.minutes - c.usualMinutes;
    return d === 0 ? 'On time' : d > 0 ? `+${d}m` : `${d}m`;
  }

  diffClass(c: PassCondition) {
    const d = c.minutes - c.usualMinutes;
    return d <= 0 ? 'pill-green' : d <= 10 ? 'pill-yellow' : 'pill-red';
  }
}
