import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_BY_ID } from '../src/data/buildings.ts';
import { FLOOR_PLANS } from '../src/data/floorPlans.ts';
import {
  DEMO_ROOMS,
  DEMO_ROOM_REGION_ASSIGNMENTS,
  findRoomForRegion,
} from '../src/data/rooms.ts';

const csdId = 'computer-studies-department';

test('each demo room links to a unique schematic slot on its own building and floor', () => {
  assert.equal(new Set(DEMO_ROOMS.map(({ id }) => id)).size, DEMO_ROOMS.length);
  assert.equal(new Set(DEMO_ROOM_REGION_ASSIGNMENTS.map(({ slotId }) => slotId)).size,
    DEMO_ROOM_REGION_ASSIGNMENTS.length);
  for (const { roomId, slotId } of DEMO_ROOM_REGION_ASSIGNMENTS) {
    const room = DEMO_ROOMS.find(({ id }) => id === roomId);
    assert.ok(room && BUILDING_BY_ID[room.buildingId]);
    const region = FLOOR_PLANS[room.buildingId]?.floors[room.floor].roomSlots.find(
      ({ id }) => id === slotId,
    );
    assert.ok(region);
    assert.equal(findRoomForRegion(region), room);
  }
});

test('only the intended CSD region resolves to the synthetic demonstration room', () => {
  const floor = FLOOR_PLANS[csdId].floors[1];
  const region = floor.roomSlots.find(({ id }) => id === 'csd-1f-west-1');
  assert.ok(region);
  assert.deepEqual(findRoomForRegion(region), {
    id: 'CSD-DEMO-101',
    buildingId: csdId,
    floor: 1,
    metadata: {
      displayName: 'Demo Room 101',
      verification: 'synthetic-demo',
      scheduleStatus: 'not-configured',
      availability: 'unknown',
    },
  });
  assert.equal(findRoomForRegion({ ...region, floor: 2 }), undefined);
  assert.equal(findRoomForRegion({ ...region, buildingId: 'administration-building' }), undefined);
  for (const plan of Object.values(FLOOR_PLANS)) {
    for (const { roomSlots } of Object.values(plan.floors)) {
      for (const slot of roomSlots) {
        if (slot !== region) assert.equal(findRoomForRegion(slot), undefined);
      }
    }
  }
});
