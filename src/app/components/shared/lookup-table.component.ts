import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

export interface LookupItem {
  id: number;
  name: string;
  notes?: string | null;
}

export interface LookupService {
  getAll(): Observable<LookupItem[]>;
  create(b: any): Observable<LookupItem>;
  update(id: number, b: any): Observable<LookupItem>;
  delete(id: number): Observable<void>;
}

@Component({
  selector: 'app-lookup-table',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './lookup-table.component.html',
  styleUrls: ['./lookup-table.component.css']
})
export class LookupTableComponent implements OnInit {
  @Input() title = 'Items';
  @Input() svc!: LookupService;
  private fb = inject(FormBuilder);

  items = signal<LookupItem[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  showForm = signal(false);
  editingId = signal<number | null>(null);

  form = this.fb.group({
    name: ['', Validators.required],
    notes: [null as string | null]
  });

  ngOnInit() {
    this.svc.getAll().subscribe({
      next: d => { this.items.set(d); this.loading.set(false); },
      error: () => { this.error.set('Failed to load.'); this.loading.set(false); }
    });
  }

  load() { this.svc.getAll().subscribe({ next: d => this.items.set(d) }); }

  toggleForm() {
    if (this.showForm()) { this.showForm.set(false); this.editingId.set(null); this.form.reset(); }
    else this.showForm.set(true);
  }

  edit(item: LookupItem) {
    this.editingId.set(item.id);
    this.form.patchValue(item);
    this.showForm.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  save() {
    if (this.form.invalid) return;
    const val = this.form.value;
    const id = this.editingId();
    const obs = id ? this.svc.update(id, val) : this.svc.create(val);
    obs.subscribe({
      next: () => { this.load(); this.toggleForm(); },
      error: () => this.error.set('Save failed.')
    });
  }

  remove(id: number) {
    if (!confirm('Delete this item?')) return;
    this.svc.delete(id).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Delete failed.')
    });
  }
}
