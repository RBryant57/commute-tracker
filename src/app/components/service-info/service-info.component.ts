import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ServiceInfoService } from '../../services/entity.services';
import { ServiceInfo } from '../../models/models';
import { fmtDateTime } from '../../shared/utils';

@Component({
  selector: 'app-service-info',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './service-info.component.html',
  styleUrls: ['./service-info.component.css']
})
export class ServiceInfoComponent implements OnInit {
  private svc = inject(ServiceInfoService);

  info = signal<ServiceInfo | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  fmtDateTime = fmtDateTime;

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.svc.get().subscribe({
      next: d => { this.info.set(d); this.loading.set(false); },
      error: () => { this.error.set('Could not reach the service.'); this.loading.set(false); }
    });
  }
}
