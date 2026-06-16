import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CommuteService, CommuteLegService, RouteService, DestinationService } from '../../services/entity.services';
import { fmtDateTime, durationBetween, DurationPipe } from '../../shared/utils';
import { Commute } from '../../models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, DurationPipe],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  private commuteSvc = inject(CommuteService);
  private legSvc = inject(CommuteLegService);
  private routeSvc = inject(RouteService);
  private destSvc = inject(DestinationService);

  loading = signal(true);
  recentCommutes = signal<Commute[]>([]);
  totalCommutes = signal(0);
  totalLegs = signal(0);
  avgDuration = signal(0);
  totalDelay = signal(0);
  routeCount = signal(0);
  destCount = signal(0);
  private destinations: any[] = [];

  ngOnInit() {
    forkJoin({
      commutes: this.commuteSvc.getAll(),
      legs: this.legSvc.getAll(),
      routes: this.routeSvc.getAll(),
      destinations: this.destSvc.getAll()
    }).subscribe({
      next: ({ commutes, legs, routes, destinations }) => {
        this.destinations = destinations;
        this.totalCommutes.set(commutes.length);
        this.totalLegs.set(legs.length);
        this.routeCount.set(routes.length);
        this.destCount.set(destinations.length);
        const durations = commutes.map(c => durationBetween(c.startTime, c.endTime));
        this.avgDuration.set(durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0);
        this.totalDelay.set(commutes.reduce((a, c) => a + (c.delaySeconds ?? 0), 0));
        this.recentCommutes.set([...commutes].reverse().slice(0, 10));
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  fmt = fmtDateTime;
  dur = durationBetween;
  destName(id: number) { return this.destinations.find(d => d.id === id)?.name ?? id; }
}
