import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { RouteService, RouteTypeService } from '../../services/entity.services';
import { CommuteRoute, RouteType } from '../../models/models';

@Component({
  selector: 'app-routes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './routes.component.html',
  styleUrls: ['./routes.component.css']
})
export class RoutesComponent implements OnInit {
  private svc = inject(RouteService);
  private typeSvc = inject(RouteTypeService);
  private fb = inject(FormBuilder);

  routes = signal<CommuteRoute[]>([]);
  routeTypes = signal<RouteType[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  showForm = signal(false);
  editingId = signal<number | null>(null);

  form = this.fb.group({
    name: ['', Validators.required],
    number: ['0'],
    type: [null as number | null, Validators.required],
    miles: [0],
    notes: [null as string | null]
  });

  ngOnInit() {
    forkJoin({ routes: this.svc.getAll(), routeTypes: this.typeSvc.getAll() }).subscribe({
      next: ({ routes, routeTypes }) => {
        this.routes.set(routes);
        this.routeTypes.set(routeTypes);
        this.loading.set(false);
      },
      error: () => { this.error.set('Failed to load.'); this.loading.set(false); }
    });
  }

  load() { this.svc.getAll().subscribe({ next: d => this.routes.set(d) }); }

  toggleForm() {
    if (this.showForm()) { this.showForm.set(false); this.editingId.set(null); this.form.reset({ number: '0', miles: 0 }); }
    else this.showForm.set(true);
  }

  edit(r: CommuteRoute) {
    this.editingId.set(r.id);
    this.form.patchValue(r);
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save() {
    if (this.form.invalid) return;
    const val = this.form.value as any;
    const id = this.editingId();
    const obs = id ? this.svc.update(id, val) : this.svc.create(val);
    obs.subscribe({ next: () => { this.load(); this.toggleForm(); }, error: () => this.error.set('Save failed.') });
  }

  remove(id: number) {
    if (!confirm('Delete this route?')) return;
    this.svc.delete(id).subscribe({ next: () => this.load(), error: () => this.error.set('Delete failed.') });
  }

  typeName(typeId: number) { return this.routeTypes().find(t => t.id === typeId)?.name ?? typeId; }
}
