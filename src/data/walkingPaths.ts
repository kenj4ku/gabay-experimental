import type {
  BuildingId,
  PedestrianEdge,
  PedestrianNode,
  RouteStep,
  StartingLocationId,
  WalkingRoute,
} from '../types/campus';
import { BUILDING_BY_ID } from './buildings';

/**
 * Verified Pedestrian Pathway Network
 *
 * Strictly models walkable campus corridors along established roadways and
 * verified building frontage access nodes. Does NOT assume every paved road
 * or courtyard cut-through is an accessible pedestrian shortcut.
 */
export const PEDESTRIAN_NODES: PedestrianNode[] = [
  // Campus Entrance (South Access Road)
  {
    id: 'campus-entrance',
    x: 258,
    y: 595,
    corridorName: 'South Campus Access Road',
    linkedLocationId: 'campus-entrance',
    isEntranceNode: true,
  },
  {
    id: 'n-roundabout',
    x: 269,
    y: 481,
    corridorName: 'South Entrance Plaza',
  },

  // South Perimeter Corridor
  {
    id: 'n-south-east',
    x: 335,
    y: 482,
    corridorName: 'South Perimeter Walkway',
  },
  {
    id: 'n-south-salceda',
    x: 252,
    y: 478,
    corridorName: 'South Perimeter Walkway',
  },
  {
    id: 'n-south-avr',
    x: 196,
    y: 476,
    corridorName: 'South Perimeter Walkway',
  },
  {
    id: 'n-south-admin',
    x: 132,
    y: 474,
    corridorName: 'South Perimeter Walkway',
  },
  {
    id: 'n-south-west',
    x: 66,
    y: 471,
    corridorName: 'South Perimeter Walkway',
  },

  // West Campus Corridor (serving Registrar, Automotive, RDEPO, Tech Bldg, Machine Shop)
  {
    id: 'n-west-registrar',
    x: 66,
    y: 429,
    corridorName: 'West Campus Walkway',
    linkedLocationId: 'registrar',
  },
  {
    id: 'n-west-automotive',
    x: 67,
    y: 352,
    corridorName: 'West Campus Walkway',
    linkedLocationId: 'automotive-building',
  },
  {
    id: 'n-west-rdepo',
    x: 68,
    y: 277,
    corridorName: 'West Campus Walkway',
    linkedLocationId: 'rdepo',
  },
  {
    id: 'n-cross-west',
    x: 69,
    y: 249,
    corridorName: 'Central Cross Corridor & West Walkway',
  },
  {
    id: 'n-west-tech',
    x: 70,
    y: 200,
    corridorName: 'West Campus Walkway',
    linkedLocationId: 'technology-building',
  },
  {
    id: 'n-west-machine',
    x: 71,
    y: 108,
    corridorName: 'West Campus Walkway',
    linkedLocationId: 'machine-welding-shop',
  },
  {
    id: 'n-north-west',
    x: 72,
    y: 75,
    corridorName: 'North Cross Corridor',
  },

  // Main Central North-South Spine Walkway
  {
    id: 'n-spine-avr',
    x: 197,
    y: 445,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'audio-visual-room',
  },
  {
    id: 'n-spine-lounge3',
    x: 198,
    y: 383,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'lounge',
  },
  {
    id: 'n-spine-admin',
    x: 198,
    y: 379,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'administration-building',
  },
  {
    id: 'n-spine-csd',
    x: 199,
    y: 315,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'computer-studies-department',
  },
  {
    id: 'n-spine-css',
    x: 200,
    y: 293,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'center-for-student-services',
  },
  {
    id: 'n-cross-center',
    x: 201,
    y: 251,
    corridorName: 'Central Campus Intersection',
  },
  {
    id: 'n-spine-canteen',
    x: 202,
    y: 220,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'canteen',
  },
  {
    id: 'n-spine-gym',
    x: 203,
    y: 170,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'gymnasium',
  },
  {
    id: 'n-spine-foodtech',
    x: 203,
    y: 155,
    corridorName: 'Main Central Spine Walkway',
    linkedLocationId: 'food-tech-laboratories',
  },
  {
    id: 'n-cross-north',
    x: 205,
    y: 77,
    corridorName: 'North Campus Intersection',
  },

  // North Cross Corridor (serving Dormstel & northern campus)
  {
    id: 'n-north-dormstel',
    x: 275,
    y: 81,
    corridorName: 'North Cross Corridor',
    linkedLocationId: 'dormstel',
  },
  {
    id: 'n-north-east',
    x: 351,
    y: 88,
    corridorName: 'North-East Corner Walkway',
  },

  // Central Cross Corridor (eastward toward Salceda & East Perimeter)
  {
    id: 'n-cross-salceda',
    x: 290,
    y: 253,
    corridorName: 'Central Cross Corridor',
    linkedLocationId: 'salceda-building',
  },
  {
    id: 'n-cross-east',
    x: 344,
    y: 255,
    corridorName: 'Central Cross & East Perimeter',
  },

  // East Perimeter Walkway (serving Nursing Department & Salceda East Wing)
  {
    id: 'n-east-nursing',
    x: 347,
    y: 171,
    corridorName: 'East Perimeter Walkway',
    linkedLocationId: 'nursing-department',
  },
  {
    id: 'n-east-salceda',
    x: 340,
    y: 360,
    corridorName: 'East Perimeter Walkway',
  },
];

function dist(a: PedestrianNode, b: PedestrianNode): number {
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
}

const NODE_MAP: Record<string, PedestrianNode> = Object.fromEntries(
  PEDESTRIAN_NODES.map((n) => [n.id, n]),
);

function makeEdge(
  id: string,
  from: string,
  to: string,
  corridorName: string,
  classification: PedestrianEdge['classification'] = 'verified-pedestrian',
): PedestrianEdge {
  const a = NODE_MAP[from];
  const b = NODE_MAP[to];
  return {
    id,
    from,
    to,
    corridorName,
    classification,
    lengthUnits: a && b ? dist(a, b) : 10,
  };
}

export const PEDESTRIAN_EDGES: PedestrianEdge[] = [
  // South Entrance Approach
  makeEdge('e-entry', 'campus-entrance', 'n-roundabout', 'South Campus Access Road'),

  // South Perimeter Corridor
  makeEdge('e-se-round', 'n-roundabout', 'n-south-east', 'South Perimeter Walkway'),
  makeEdge('e-s-sal-round', 'n-south-salceda', 'n-roundabout', 'South Perimeter Walkway'),
  makeEdge('e-s-avr-sal', 'n-south-avr', 'n-south-salceda', 'South Perimeter Walkway'),
  makeEdge('e-s-adm-avr', 'n-south-admin', 'n-south-avr', 'South Perimeter Walkway'),
  makeEdge('e-s-w-adm', 'n-south-west', 'n-south-admin', 'South Perimeter Walkway'),

  // West Campus Walkway
  makeEdge('e-w-reg-s', 'n-south-west', 'n-west-registrar', 'West Campus Walkway'),
  makeEdge('e-w-auto-reg', 'n-west-registrar', 'n-west-automotive', 'West Campus Walkway'),
  makeEdge('e-w-rdepo-auto', 'n-west-automotive', 'n-west-rdepo', 'West Campus Walkway'),
  makeEdge('e-w-cross-rdepo', 'n-west-rdepo', 'n-cross-west', 'West Campus Walkway'),
  makeEdge('e-w-tech-cross', 'n-cross-west', 'n-west-tech', 'West Campus Walkway'),
  makeEdge('e-w-mach-tech', 'n-west-tech', 'n-west-machine', 'West Campus Walkway'),
  makeEdge('e-w-nw-mach', 'n-west-machine', 'n-north-west', 'West Campus Walkway'),

  // Main Central North-South Spine Walkway
  makeEdge('e-sp-s-avr', 'n-south-avr', 'n-spine-avr', 'Main Central Spine Walkway'),
  makeEdge('e-sp-avr-l3', 'n-spine-avr', 'n-spine-lounge3', 'Main Central Spine Walkway'),
  makeEdge('e-sp-l3-adm', 'n-spine-lounge3', 'n-spine-admin', 'Main Central Spine Walkway'),
  makeEdge('e-sp-adm-csd', 'n-spine-admin', 'n-spine-csd', 'Main Central Spine Walkway'),
  makeEdge('e-sp-csd-css', 'n-spine-csd', 'n-spine-css', 'Main Central Spine Walkway'),
  makeEdge('e-sp-css-ctr', 'n-spine-css', 'n-cross-center', 'Main Central Spine Walkway'),
  makeEdge('e-sp-ctr-cnt', 'n-cross-center', 'n-spine-canteen', 'Main Central Spine Walkway'),
  makeEdge('e-sp-cnt-gym', 'n-spine-canteen', 'n-spine-gym', 'Main Central Spine Walkway'),
  makeEdge('e-sp-gym-ft', 'n-spine-gym', 'n-spine-foodtech', 'Main Central Spine Walkway'),
  makeEdge('e-sp-ft-nc', 'n-spine-foodtech', 'n-cross-north', 'Main Central Spine Walkway'),

  // North Cross Corridor
  makeEdge('e-n-w-c', 'n-north-west', 'n-cross-north', 'North Cross Corridor'),
  makeEdge('e-n-c-dorm', 'n-cross-north', 'n-north-dormstel', 'North Cross Corridor'),
  makeEdge('e-n-dorm-e', 'n-north-dormstel', 'n-north-east', 'North Cross Corridor'),

  // Central Cross Corridor
  makeEdge('e-c-w-ctr', 'n-cross-west', 'n-cross-center', 'Central Cross Corridor'),
  makeEdge('e-c-ctr-sal', 'n-cross-center', 'n-cross-salceda', 'Central Cross Corridor'),
  makeEdge('e-c-sal-e', 'n-cross-salceda', 'n-cross-east', 'Central Cross Corridor'),

  // East Perimeter Walkway
  makeEdge('e-e-n-nur', 'n-north-east', 'n-east-nursing', 'East Perimeter Walkway'),
  makeEdge('e-e-nur-c', 'n-east-nursing', 'n-cross-east', 'East Perimeter Walkway'),
  makeEdge('e-e-c-sal', 'n-cross-east', 'n-east-salceda', 'East Perimeter Walkway'),
  makeEdge('e-e-sal-s', 'n-east-salceda', 'n-south-east', 'East Perimeter Walkway'),
];

/**
 * Maps each campus building or starting point to its verified pedestrian access node
 * on the walkway network (never inventing unverified rear shortcuts).
 */
export const LOCATION_ACCESS_NODE: Record<StartingLocationId, string> = {
  'campus-entrance': 'campus-entrance',
  'machine-welding-shop': 'n-west-machine',
  'technology-building': 'n-west-tech',
  rdepo: 'n-west-rdepo',
  'automotive-building': 'n-west-automotive',
  registrar: 'n-west-registrar',
  gymnasium: 'n-spine-gym',
  'computer-studies-department': 'n-spine-csd',
  'administration-building': 'n-spine-admin',
  dormstel: 'n-north-dormstel',
  'food-tech-laboratories': 'n-spine-foodtech',
  canteen: 'n-spine-canteen',
  'nursing-department': 'n-east-nursing',
  'center-for-student-services': 'n-spine-css',
  lounge: 'n-spine-lounge3',
  'audio-visual-room': 'n-spine-avr',
  'salceda-building': 'n-cross-salceda',
};

function getLocationDisplayName(id: StartingLocationId): string {
  if (id === 'campus-entrance') return 'Campus Entrance (South Access Road)';
  return BUILDING_BY_ID[id]?.name ?? id;
}

/**
 * Computes the shortest walking path strictly over verified-pedestrian edges
 * using Dijkstra's algorithm.
 */
export function findShortestWalkingRoute(
  fromId: StartingLocationId,
  toId: BuildingId,
): WalkingRoute | null {
  if (fromId === toId) return null;

  const startNodeId = LOCATION_ACCESS_NODE[fromId];
  const endNodeId = LOCATION_ACCESS_NODE[toId];
  if (!startNodeId || !endNodeId) return null;

  // Build adjacency list from verified-pedestrian edges only
  const adj: Record<string, Array<{ to: string; edge: PedestrianEdge }>> = {};
  for (const edge of PEDESTRIAN_EDGES) {
    if (edge.classification !== 'verified-pedestrian') continue;
    (adj[edge.from] ??= []).push({ to: edge.to, edge });
    (adj[edge.to] ??= []).push({ to: edge.from, edge });
  }

  const distMap: Record<string, number> = {};
  const prevNode: Record<string, string | null> = {};
  const prevEdge: Record<string, PedestrianEdge | null> = {};
  const unvisited = new Set<string>(PEDESTRIAN_NODES.map((n) => n.id));

  for (const id of unvisited) {
    distMap[id] = Infinity;
    prevNode[id] = null;
    prevEdge[id] = null;
  }
  distMap[startNodeId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (distMap[id] < best) {
        best = distMap[id];
        current = id;
      }
    }
    if (!current || best === Infinity || current === endNodeId) break;
    unvisited.delete(current);

    for (const neighbor of adj[current] ?? []) {
      if (!unvisited.has(neighbor.to)) continue;
      const alt = distMap[current] + neighbor.edge.lengthUnits;
      if (alt < distMap[neighbor.to]) {
        distMap[neighbor.to] = alt;
        prevNode[neighbor.to] = current;
        prevEdge[neighbor.to] = neighbor.edge;
      }
    }
  }

  if (distMap[endNodeId] === Infinity) return null;

  // Reconstruct node path and edge steps
  const nodeIds: string[] = [];
  const rawEdges: PedestrianEdge[] = [];
  let cursor: string | null = endNodeId;
  while (cursor) {
    nodeIds.unshift(cursor);
    const e = prevEdge[cursor];
    if (e) rawEdges.unshift(e);
    cursor = prevNode[cursor];
  }

  const coordinates = nodeIds.map((id) => ({
    x: NODE_MAP[id].x,
    y: NODE_MAP[id].y,
  }));

  // Group consecutive edges sharing the same corridorName into clear human-readable steps
  const steps: RouteStep[] = [];
  const corridorSequence: string[] = [];

  for (let i = 0; i < rawEdges.length; i++) {
    const edge = rawEdges[i];
    const fromN = nodeIds[i];
    const toN = nodeIds[i + 1];

    const last = steps[steps.length - 1];
    if (last && last.corridorName === edge.corridorName) {
      last.toNodeId = toN;
    } else {
      corridorSequence.push(edge.corridorName);
      steps.push({
        edgeId: edge.id,
        corridorName: edge.corridorName,
        fromNodeId: fromN,
        toNodeId: toN,
        instruction: `Walk along ${edge.corridorName}`,
      });
    }
  }

  // Enrich first and final step phrasing factually without inventing distances
  if (steps.length > 0) {
    steps[0].instruction = `Begin from ${getLocationDisplayName(fromId)} onto ${steps[0].corridorName}.`;
    if (steps.length > 1) {
      for (let i = 1; i < steps.length - 1; i++) {
        steps[i].instruction = `Continue along ${steps[i].corridorName}.`;
      }
      const finalStep = steps[steps.length - 1];
      finalStep.instruction = `Follow ${finalStep.corridorName} to reach ${getLocationDisplayName(toId)}.`;
    } else {
      steps[0].instruction = `Walk along ${steps[0].corridorName} directly to ${getLocationDisplayName(toId)}.`;
    }
  }

  return {
    fromId,
    toId,
    nodeIds,
    coordinates,
    steps,
    corridorSequence,
  };
}
