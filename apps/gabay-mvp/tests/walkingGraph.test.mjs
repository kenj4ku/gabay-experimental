import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CAMPUS_ENTRIES } from '../src/data/campusData.ts';
import { approachNodes, findShortestCampusRoute, WALKING_ADJ, WALKING_SEGMENTS, WALKING_NODES } from '../src/data/walkingGraph.ts';

function dijkstra(start) {
  const distances = new Map([[start, 0]]);
  const pending = new Set(Object.keys(WALKING_ADJ));
  while (pending.size) {
    const next = [...pending].reduce((best, id) =>
      (distances.get(id) ?? Infinity) < (distances.get(best) ?? Infinity) ? id : best);
    const cost = distances.get(next);
    if (cost === undefined) break;
    pending.delete(next);
    for (const edge of WALKING_ADJ[next]) {
      const candidate = cost + edge.weight;
      if (candidate < (distances.get(edge.to) ?? Infinity)) distances.set(edge.to, candidate);
    }
  }
  return distances;
}

test('every mapped pair follows graph edges and matches Dijkstra cost', () => {
  for (const start of INITIAL_CAMPUS_ENTRIES) {
    const starts = approachNodes(start.graphNodeId);
    const distanceMaps = starts.map(dijkstra);
    for (const end of INITIAL_CAMPUS_ENTRIES) {
      const label = start.id + ' → ' + end.id;
      const route = findShortestCampusRoute(start.graphNodeId, end.graphNodeId);
      assert.ok(route, label);
      assert.ok(starts.includes(route.nodeIds[0]), label);
      const ends = approachNodes(end.graphNodeId);
      assert.ok(ends.includes(route.nodeIds.at(-1)), label);
      let cost = 0;
      for (let i = 1; i < route.nodeIds.length; i++) {
        const edge = WALKING_ADJ[route.nodeIds[i - 1]].find(({ to }) => to === route.nodeIds[i]);
        assert.ok(edge, label);
        cost += edge.weight;
      }
      assert.ok(Math.abs(cost - Math.min(...distanceMaps.flatMap((distances) => ends.map((id) => distances.get(id) ?? Infinity)))) < 1e-8, label);
      assert.ok(!('estimatedMeters' in route) && !('estimatedMinutes' in route), label);
    }
  }
});

test('segments join distinct in-bounds nodes and exclude unsupported connections', () => {
  const edges = new Set();
  for (const { from, to } of WALKING_SEGMENTS) {
    const a = WALKING_NODES[from];
    const b = WALKING_NODES[to];
    assert.ok(a && b);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 0);
    assert.ok([a.x, a.y, b.x, b.y].every((value) => value >= 0 && value <= 1254));
    const key = [from, to].sort().join('|');
    assert.ok(!edges.has(key), key);
    edges.add(key);
  }
  for (const oldId of ['n-salceda-east', 'w-csd-admin-mid', 'w-csd-west', 'w-ftl']) {
    assert.equal(WALKING_NODES[oldId], undefined);
  }
});

test('routing selects the paved approach nearest the rest of the graph', () => {
  for (const [start, end, expected] of [
    ['r-north-west', 'n-gym', 'n-gym-nw'],
    ['n-ftl', 'n-gym', 'n-gym-e'],
    ['r-south-gate', 'n-salceda', 'n-salceda'],
    ['n-elevated-sidewalk', 'n-salceda', 'n-salceda-west'],
  ]) {
    assert.equal(findShortestCampusRoute(start, end).nodeIds.at(-1), expected);
    assert.equal(findShortestCampusRoute(end, start).nodeIds[0], expected);
  }
  assert.equal(findShortestCampusRoute('unmapped', 'n-gym'), null);
});
