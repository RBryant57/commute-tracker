import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  Commute, CommuteLeg, CommuteRoute, Destination,
  DelayReason, FareClass, PassCondition, RouteType, ServiceInfo
} from '../models/models';

@Injectable({ providedIn: 'root' })
export class CommuteService {
  private api = inject(ApiService);
  getAll(): Observable<Commute[]>            { return this.api.get<Commute[]>('commutes'); }
  getById(id: number): Observable<Commute>   { return this.api.getById<Commute>('commutes', id); }
  create(b: Partial<Commute>)                { return this.api.post<Commute>('commutes', b); }
  update(id: number, b: Partial<Commute>)    { return this.api.put<Commute>('commutes', id, b); }
  delete(id: number)                         { return this.api.delete('commutes', id); }
}

@Injectable({ providedIn: 'root' })
export class CommuteLegService {
  private api = inject(ApiService);
  getAll(commuteId?: number): Observable<CommuteLeg[]> {
    return this.api.get<CommuteLeg[]>('commuteLegs', commuteId ? { commuteId } : undefined);
  }
  getByCommuteId(commuteId: number): Observable<CommuteLeg[]> {
    return this.api.get<CommuteLeg[]>(`commuteLegs/GetCommuteLegByCommuteId/${commuteId}`);
  }
  getById(id: number): Observable<CommuteLeg>         { return this.api.getById<CommuteLeg>('commuteLegs', id); }
  create(b: Partial<CommuteLeg>)                      { return this.api.post<CommuteLeg>('commuteLegs', b); }
  createWithFinalLeg(b: Partial<CommuteLeg>, finalLeg: boolean) { return this.api.post<CommuteLeg>('commuteLegs', b, { finalLeg }); }
  update(id: number, b: Partial<CommuteLeg>)          { return this.api.put<CommuteLeg>('commuteLegs', id, b); }
  delete(id: number)                                  { return this.api.delete('commuteLegs', id); }
}

@Injectable({ providedIn: 'root' })
export class RouteService {
  private api = inject(ApiService);
  getAll(): Observable<CommuteRoute[]>                { return this.api.get<CommuteRoute[]>('routes'); }
  getById(id: number): Observable<CommuteRoute>       { return this.api.getById<CommuteRoute>('routes', id); }
  create(b: Partial<CommuteRoute>)                    { return this.api.post<CommuteRoute>('routes', b); }
  update(id: number, b: Partial<CommuteRoute>)        { return this.api.put<CommuteRoute>('routes', id, b); }
  delete(id: number)                                  { return this.api.delete('routes', id); }
}

@Injectable({ providedIn: 'root' })
export class DestinationService {
  private api = inject(ApiService);
  getAll(): Observable<Destination[]>                 { return this.api.get<Destination[]>('destinations'); }
  getById(id: number): Observable<Destination>        { return this.api.getById<Destination>('destinations', id); }
  create(b: Partial<Destination>)                     { return this.api.post<Destination>('destinations', b); }
  update(id: number, b: Partial<Destination>)         { return this.api.put<Destination>('destinations', id, b); }
  delete(id: number)                                  { return this.api.delete('destinations', id); }
}

@Injectable({ providedIn: 'root' })
export class DelayReasonService {
  private api = inject(ApiService);
  getAll(): Observable<DelayReason[]>                 { return this.api.get<DelayReason[]>('delayReasons'); }
  getById(id: number): Observable<DelayReason>        { return this.api.getById<DelayReason>('delayReasons', id); }
  create(b: Partial<DelayReason>)                     { return this.api.post<DelayReason>('delayReasons', b); }
  update(id: number, b: Partial<DelayReason>)         { return this.api.put<DelayReason>('delayReasons', id, b); }
  delete(id: number)                                  { return this.api.delete('delayReasons', id); }
}

@Injectable({ providedIn: 'root' })
export class FareClassService {
  private api = inject(ApiService);
  getAll(): Observable<FareClass[]>                   { return this.api.get<FareClass[]>('fareClasses'); }
  getById(id: number): Observable<FareClass>          { return this.api.getById<FareClass>('fareClasses', id); }
  create(b: Partial<FareClass>)                       { return this.api.post<FareClass>('fareClasses', b); }
  update(id: number, b: Partial<FareClass>)           { return this.api.put<FareClass>('fareClasses', id, b); }
  delete(id: number)                                  { return this.api.delete('fareClasses', id); }
}

@Injectable({ providedIn: 'root' })
export class PassConditionService {
  private api = inject(ApiService);
  getAll(): Observable<PassCondition[]>               { return this.api.get<PassCondition[]>('passConditions'); }
  getById(id: number): Observable<PassCondition>      { return this.api.getById<PassCondition>('passConditions', id); }
  create(b: Partial<PassCondition>)                   { return this.api.post<PassCondition>('passConditions', b); }
  update(id: number, b: Partial<PassCondition>)       { return this.api.put<PassCondition>('passConditions', id, b); }
  delete(id: number)                                  { return this.api.delete('passConditions', id); }
}

@Injectable({ providedIn: 'root' })
export class RouteTypeService {
  private api = inject(ApiService);
  getAll(): Observable<RouteType[]>                   { return this.api.get<RouteType[]>('routeTypes'); }
  getById(id: number): Observable<RouteType>          { return this.api.getById<RouteType>('routeTypes', id); }
  create(b: Partial<RouteType>)                       { return this.api.post<RouteType>('routeTypes', b); }
  update(id: number, b: Partial<RouteType>)           { return this.api.put<RouteType>('routeTypes', id, b); }
  delete(id: number)                                  { return this.api.delete('routeTypes', id); }
}

@Injectable({ providedIn: 'root' })
export class ServiceInfoService {
  private api = inject(ApiService);
  get(): Observable<ServiceInfo>                      { return this.api.get<ServiceInfo>('serviceInfo'); }
}
