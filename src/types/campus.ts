export type BuildingId =
  | 'audio-visual-room'
  | 'registrar'
  | 'technology-building'
  | 'administration-building'
  | 'gymnasium'
  | 'food-tech-laboratories'
  | 'canteen'
  | 'lounge'
  | 'computer-studies-department'
  | 'dormstel'
  | 'nursing-department'
  | 'center-for-student-services'
  | 'salceda-building'
  | 'rdepo'
  | 'automotive-building'
  | 'machine-welding-shop';

export type StartingLocationId = BuildingId | 'campus-entrance';

export type FloorLevel = 1 | 2;

export interface Building {
  id: BuildingId;
  name: string;
  legendLabel: string;
  searchAliases: string[];
  category: string;
  descriptionNote: string;
  confirmedFloors: number | null;
  floorPlanStatus: 'available-framework' | 'pending-confirmation';
  color: string;
  availableFunctions: string[];
  locationCountOnMap?: number;
}

export interface BuildingShapeGeometry {
  buildingId: BuildingId;
  paths: string[];
  innerCourtyardPaths?: string[];
  labelPoint: { x: number; y: number };
  shortCode: string;
  bounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
}

export interface CampusMapBaseGeometry {
  viewBox: { width: number; height: number };
  grassZones: string[];
  roadPolygons: string[];
  unlabeledStructures: Array<{
    id: string;
    path: string;
    note: string;
  }>;
  entrancePoint: { x: number; y: number; label: string };
}

export interface RoomRegionSlot {
  id: string;
  buildingId: BuildingId;
  floor: FloorLevel;
  slotCode: string;
  svgPath: string;
  labelPoint: { x: number; y: number };
  status: 'awaiting-room-data';
}

export interface RoomIdentity {
  id: string;
  buildingId: BuildingId;
  floor: FloorLevel;
}

export interface RoomMetadata {
  displayName: string;
  verification: 'synthetic-demo';
  scheduleStatus: 'not-configured';
  availability: 'unknown';
}

export interface Room extends RoomIdentity {
  metadata: RoomMetadata;
}

/** Prototype association with a drawing region, separate from the room record. */
export interface RoomRegionAssignment {
  roomId: RoomIdentity['id'];
  slotId: RoomRegionSlot['id'];
}

export interface BuildingFloorPlan {
  buildingId: BuildingId;
  buildingName: string;
  viewBox: string;
  footprintOutlinePath: string;
  courtyardPath?: string;
  floors: Record<
    FloorLevel,
    {
      floor: FloorLevel;
      label: string;
      roomSlots: RoomRegionSlot[];
      circulationNote: string;
    }
  >;
}

export interface PedestrianNode {
  id: string;
  x: number;
  y: number;
  corridorName: string;
  linkedLocationId?: StartingLocationId;
  isEntranceNode?: boolean;
}

export interface PedestrianEdge {
  id: string;
  from: string;
  to: string;
  corridorName: string;
  classification: 'verified-pedestrian' | 'road-segment-unverified';
  lengthUnits: number;
}

export interface RouteStep {
  edgeId: string;
  corridorName: string;
  fromNodeId: string;
  toNodeId: string;
  instruction: string;
}

export interface WalkingRoute {
  fromId: StartingLocationId;
  toId: BuildingId;
  nodeIds: string[];
  coordinates: Array<{ x: number; y: number }>;
  steps: RouteStep[];
  corridorSequence: string[];
}

/* -------------------------------------------------------------------------- */
/* Future Integration Contracts (Rooms, Schedules, Faculty & Guardhouse QR)   */
/* -------------------------------------------------------------------------- */

export interface RoomScheduleEntry {
  scheduleId: string;
  roomId: string;
  buildingId: BuildingId;
  floor: FloorLevel;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  isAvailableDuringSlot: boolean;
}

export interface FacultyDirectoryEntry {
  facultyId: string;
  fullName: string;
  departmentBuildingId?: BuildingId;
}

export interface FacultyPresenceRecord {
  facultyId: string;
  /** Derived strictly from timetable data; never conflated with live presence. */
  scheduledLocation: {
    buildingId: BuildingId;
    floor: FloorLevel;
    roomId: string;
  } | null;
  /** Derived strictly from verified room/building check-in when implemented. */
  verifiedCurrentLocation: {
    buildingId: BuildingId;
    floor?: FloorLevel;
    roomId?: string;
    verifiedAtIso: string;
  } | null;
  /** Guardhouse QR scan strictly indicates campus entry/exit perimeter status. */
  campusPerimeterStatus: 'on-campus' | 'off-campus' | 'unknown';
}

export interface GuardhouseQrScanEvent {
  scanId: string;
  personId: string;
  eventType: 'campus-entry' | 'campus-exit';
  timestampIso: string;
}
