export interface RouteType {
  id: number;
  name: string;
  notes: string | null;
}

export interface CommuteRoute {
  id: number;
  name: string;
  type: number;
  number: string;
  miles: number;
  notes: string | null;
  routeType?: RouteType;
}

export interface Destination {
  id: number;
  name: string;
  notes: string | null;
  commuteLegs?: CommuteLeg[];
  commuteMultiRoutes?: any[];
  commutes?: Commute[];
}

export interface DelayReason {
  id: number;
  name: string;
  notes: string | null;
  commuteLegs?: CommuteLeg[];
  commuteMultiRoutes?: any[];
  passConditions?: PassCondition[];
}

export interface FareClass {
  id: number;
  name: string;
  notes: string | null;
  commuteLegs?: CommuteLeg[];
}

export interface CommuteLeg {
  id: number;
  startTime: string;
  endTime: string;
  destinationId: number;
  delayReasonId: number;
  delaySeconds: number;
  fareClassId: number;
  routeId: number;
  commuteId: number;
  notes: string;
  commuteNavigation?: Commute | null;
  delayNavigation?: DelayReason | null;
  destinationNavigation?: Destination | null;
  fareClassNavigation?: FareClass | null;
  routeNavigation?: CommuteRoute | null;
}

export interface Commute {
  id: number;
  startTime: string;
  endTime: string;
  destinationId: number;
  delaySeconds: number;
  notes: string;
  destinationNavigation?: Destination | null;
  commuteLegs?: CommuteLeg[];
}

/** Body for POST /api/Commutes: the commute is built server-side from its legs. */
export interface NewCommute {
  legs: Partial<CommuteLeg>[];
}

export interface ServiceInfo {
  service: {
    name: string;
    version: string;
    commit: string | null;
    assemblyVersion: string;
    builtUtc: string | null;
    environment: string;
    framework: string;
    machineName: string;
  };
  database: {
    server: string;
    name: string;
    provider: string;
    authentication: string;
    encrypt: boolean;
    connected: boolean;
    responseMs: number;
    serverVersion: string | null;
    edition: string | null;
    error: string | null;
  };
}

export interface PassCondition {
  id: number;
  date: string;
  minutes: number;
  usualMinutes: number;
  routeId: number;
  delayReasonId: number;
  notes: string;
  delayReason?: DelayReason | null;
  route?: CommuteRoute | null;
}
