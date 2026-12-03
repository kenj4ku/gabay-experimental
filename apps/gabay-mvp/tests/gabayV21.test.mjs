import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CSD_FLOOR_SPACES } from '../src/data/campusData.ts';
import { WALKING_NODES, WALKING_ADJ, findShortestCampusRoute } from '../src/data/walkingGraph.ts';

test('north lab corrected to CL 1, central lab remains CL 3 and IDs stay stable', () => {
  const north=CSD_FLOOR_SPACES.find(r => r.id==='csd-2f-cl3-north');
  const central=CSD_FLOOR_SPACES.find(r => r.id==='csd-2f-cl3-center');
  assert.equal(north.label,'CL 1');
  assert.equal(central.label,'CL 3');
  assert.notEqual(north.id,central.id);
});

test('AVR east curved walkway is graph-connected from paved southern plaza', () => {
  assert.equal(WALKING_NODES['n-avr'].x,712);
  const route=findShortestCampusRoute('n-guard-house','n-avr');
  assert.ok(route);
  for(const name of ['avr-south-road','avr-curved-east','avr-curved-middle','avr-curved-center','avr-curved-west','n-avr']) {
    assert.ok(route.nodeIds.includes(name), `Missing ${name}`);
  }
  assert.ok(!WALKING_ADJ['n-avr'].some(e=>e.to==='n-admin'), 'AVR must not connect directly to west road');
});

test('Salceda north U-arm roadside approaches give Nursing a direct option', () => {
  const route=findShortestCampusRoute('n-nd','n-salceda');
  assert.ok(route);
  assert.equal(route.nodeIds.at(-1),'n-salceda-u-east');
  assert.equal(WALKING_NODES['n-salceda-u-west'].y,484);
  assert.equal(WALKING_NODES['n-salceda-u-east'].y,484);
});

test('floor plan view crops redundant captions while maintaining room coordinates', () => {
  const source=readFileSync(new URL('../src/components/RoomDirectoryModule.tsx',import.meta.url),'utf8');
  assert.ok(source.includes("'460 18 730 585'"));
  assert.ok(source.includes("'460 650 730 585'"));
  for (const { id, floor, rect } of CSD_FLOOR_SPACES) {
    const [x, y, width, height] = floor === 'second-floor' ? [460, 18, 730, 585] : [460, 650, 730, 585];
    assert.ok(rect.x >= x && rect.y >= y && rect.x + rect.width <= x + width &&
      rect.y + rect.height <= y + height, id + ' must fit within the floor viewport');
  }
});
