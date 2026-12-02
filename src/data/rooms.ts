import type { Room, RoomRegionAssignment, RoomRegionSlot } from '../types/campus';

export const DEMO_ROOMS: readonly Room[] = [
  {
    id: 'CSD-DEMO-101',
    buildingId: 'computer-studies-department',
    floor: 1,
    metadata: {
      displayName: 'Demo Room 101',
      verification: 'synthetic-demo',
      scheduleStatus: 'not-configured',
      availability: 'unknown',
    },
  },
];

export const DEMO_ROOM_REGION_ASSIGNMENTS: readonly RoomRegionAssignment[] = [
  { roomId: 'CSD-DEMO-101', slotId: 'csd-1f-west-1' },
];

export function findRoomForRegion(
  region: Pick<RoomRegionSlot, 'id' | 'buildingId' | 'floor'>,
): Room | undefined {
  const assignment = DEMO_ROOM_REGION_ASSIGNMENTS.find(({ slotId }) => slotId === region.id);
  if (!assignment) return undefined;
  return DEMO_ROOMS.find(
    (room) =>
      room.id === assignment.roomId &&
      room.buildingId === region.buildingId &&
      room.floor === region.floor,
  );
}
