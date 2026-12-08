import assert from 'node:assert/strict';
import test from 'node:test';
import { clampMapView, fittedMapSize, FIT_MAP_VIEW, zoomMapAt } from '../src/utils/mapViewport.ts';

test('fitted maps preserve aspect ratio and cannot be panned', () => {
  const layout = { width: 800, height: 300, mapWidth: 1254, mapHeight: 1254 };
  assert.deepEqual(fittedMapSize(layout), { width: 300, height: 300 });
  assert.deepEqual(clampMapView(layout, { zoom: .2, x: 999, y: -999 }), FIT_MAP_VIEW);
});

test('each axis centers while smaller and clamps exactly at image edges when larger', () => {
  const layout = { width: 800, height: 300, mapWidth: 1254, mapHeight: 1254 };
  assert.deepEqual(clampMapView(layout, { zoom: 2, x: 999, y: -999 }), { zoom: 2, x: 0, y: -150 });
  assert.deepEqual(clampMapView(layout, { zoom: 4, x: -9999, y: 9999 }), { zoom: 4, x: -200, y: 450 });
});

test('zoom preserves the pointer coordinate until bounds intervene', () => {
  const layout = { width: 400, height: 400, mapWidth: 710, mapHeight: 580 };
  const next = zoomMapAt(layout, FIT_MAP_VIEW, 2, { x: 300, y: 180 });
  assert.deepEqual(next, { zoom: 2, x: -100, y: 20 });
  const pinch = zoomMapAt(layout, FIT_MAP_VIEW, 2, { x: 200, y: 200 }, { x: 250, y: 180 });
  assert.deepEqual(pinch, { zoom: 2, x: 50, y: -20 });
});

test('all corners remain covered through zoom, resize and repeated zoom-out', () => {
  for (const width of [320, 350, 800]) for (const height of [250, 500]) {
    const layout = { width, height, mapWidth: 710, mapHeight: 580 };
    const fit = fittedMapSize(layout);
    for (const zoom of [1, 1.5, 2, 4, 100]) for (const x of [-1e6, 1e6]) for (const y of [-1e6, 1e6]) {
      const view = clampMapView(layout, { zoom, x, y });
      for (const [container, image, pan] of [[width, fit.width * view.zoom, view.x], [height, fit.height * view.zoom, view.y]]) {
        const start = (container - image) / 2 + pan;
        if (image <= container) assert.equal(pan, 0);
        else { assert.ok(start <= .00001); assert.ok(start + image >= container - .00001); }
      }
      assert.deepEqual(zoomMapAt(layout, view, .01, { x: 5, y: 5 }), FIT_MAP_VIEW);
    }
  }
});
