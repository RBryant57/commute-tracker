import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/shared/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'commutes',
    loadComponent: () => import('./components/commutes/commutes.component').then(m => m.CommutesComponent)
  },
  {
    path: 'commute-entry',
    loadComponent: () => import('./components/commute-entry/commute-entry.component').then(m => m.CommuteEntryComponent)
  },
  {
    path: 'commute-legs',
    loadComponent: () => import('./components/commute-legs/commute-legs.component').then(m => m.CommuteLegsComponent)
  },
  {
    path: 'routes',
    loadComponent: () => import('./components/routes/routes.component').then(m => m.RoutesComponent)
  },
  {
    path: 'destinations',
    loadComponent: () => import('./components/destinations/destinations.component').then(m => m.DestinationsComponent)
  },
  {
    path: 'delay-reasons',
    loadComponent: () => import('./components/delay-reasons/delay-reasons.component').then(m => m.DelayReasonsComponent)
  },
  {
    path: 'fare-classes',
    loadComponent: () => import('./components/fare-classes/fare-classes.component').then(m => m.FareClassesComponent)
  },
  {
    path: 'route-types',
    loadComponent: () => import('./components/route-types/route-types.component').then(m => m.RouteTypesComponent)
  },
  {
    path: 'pass-conditions',
    loadComponent: () => import('./components/pass-conditions/pass-conditions.component').then(m => m.PassConditionsComponent)
  },
  {
    path: 'service-info',
    loadComponent: () => import('./components/service-info/service-info.component').then(m => m.ServiceInfoComponent)
  },
  { path: '**', redirectTo: '' }
];
