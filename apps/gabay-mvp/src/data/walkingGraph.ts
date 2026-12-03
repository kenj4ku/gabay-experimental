// Predefined graph-based pedestrian routing network aligned to image_1e341961.png (1254x1254)
// Illustrative graph. Paths and access points require on-campus verification.
// Uses A* (with Euclidean admissible heuristic) over the connected pedestrian graph.

export interface GraphNode {
  id: string;
  x: number;
  y: number;
  label: string;
  isBuildingAccess?: boolean;
}

export interface GraphEdge {
  to: string;
  weight: number;
  instruction: string;
}

export const WALKING_NODES: Record<string, GraphNode> = {
  'r-north-west': { id: 'r-north-west', x: 352, y: 136, label: "Northwest road corner" },
  'r-north-center': { id: 'r-north-center', x: 649, y: 142, label: "North-central junction" },
  'r-north-east-bend': { id: 'r-north-east-bend', x: 938, y: 158, label: "Northeast road bend" },
  'r-north-east': { id: 'r-north-east', x: 958, y: 177, label: "Northeast road corner" },
  'r-mid-west': { id: 'r-mid-west', x: 354, y: 483, label: "Mid-west junction" },
  'r-mid-center': { id: 'r-mid-center', x: 649, y: 483, label: "Central crossroads" },
  'r-mid-east': { id: 'r-mid-east', x: 957, y: 483, label: "Mid-east junction" },
  'r-south-west': { id: 'r-south-west', x: 354, y: 933, label: "Southwest road corner" },
  'r-south-center': { id: 'r-south-center', x: 649, y: 934, label: "South-central junction" },
  'r-south-gate': { id: 'r-south-gate', x: 797, y: 938, label: "Main entrance road junction" },
  'r-south-east': { id: 'r-south-east', x: 957, y: 934, label: "Southeast road corner" },
  'n-entrep-bldg': { id: 'n-entrep-bldg', x: 338, y: 146, label: "Entrepreneurship Building roadside approach" },
  'n-dormstel': { id: 'n-dormstel', x: 842, y: 152, label: "Dormstel roadside approach" },
  'n-tech': { id: 'n-tech', x: 358, y: 378, label: "Technology Building roadside approach" },
  'n-pdmo': { id: 'n-pdmo', x: 354, y: 510, label: "Physical Development Office roadside approach" },
  'n-rdepo': { id: 'n-rdepo', x: 354, y: 576, label: "Research and Development Office roadside approach" },
  'n-automotive': { id: 'n-automotive', x: 354, y: 679, label: "Automotive Building roadside approach" },
  'n-registrar': { id: 'n-registrar', x: 354, y: 837, label: "Registrar roadside approach" },
  'n-csd': { id: 'n-csd', x: 513, y: 481, label: "CSD north roadside approach" },
  'n-admin': { id: 'n-admin', x: 649, y: 737, label: "Administration Building east roadside approach" },
  'n-avr': { id: 'n-avr', x: 712, y: 864, label: "AVR east curved-walkway approach (illustrative)" },
  'avr-curved-west': { id: 'avr-curved-west', x: 716, y: 872, label: "Curved east-side footpath beside AVR" },
  'avr-curved-center': { id: 'avr-curved-center', x: 727, y: 884, label: "Curved path center junction beside AVR" },
  'avr-curved-middle': { id: 'avr-curved-middle', x: 751, y: 899, label: "Curved footpath toward AVR" },
  'avr-curved-east': { id: 'avr-curved-east', x: 775, y: 909, label: "Curved path connection to south plaza" },
  'avr-south-road': { id: 'avr-south-road', x: 782, y: 932, label: "South paved road at AVR path entrance" },
  'n-ftl': { id: 'n-ftl', x: 649, y: 275, label: "Food Technology Laboratories roadside approach" },
  'n-student-services': { id: 'n-student-services', x: 649, y: 555, label: "Student Services roadside approach" },
  'n-lounge': { id: 'n-lounge', x: 649, y: 648, label: "Lounge roadside approach" },
  'canteen-junction': { id: 'canteen-junction', x: 744, y: 484, label: "Middle road by the Canteen" },
  'n-canteen': { id: 'n-canteen', x: 744, y: 471, label: "Canteen south paved approach" },
  'n-nd': { id: 'n-nd', x: 852, y: 468, label: "Nursing Department south paved approach" },
  'nursing-junction': { id: 'nursing-junction', x: 852, y: 485, label: "Middle road by Nursing Department" },
  'n-entrep-stalls': { id: 'n-entrep-stalls', x: 956, y: 538, label: "Entrepreneurship Stalls roadside approach" },
  'n-sidewalk-shed': { id: 'n-sidewalk-shed', x: 789, y: 1082, label: "Sidewalk Shed roadside approach" },
  'n-guard-house': { id: 'n-guard-house', x: 784, y: 1217, label: "Guard House paved approach" },
  'gym-west-upper-road': { id: 'gym-west-upper-road', x: 352, y: 218, label: "West road at Gym upper connector" },
  'gym-west-lower-road': { id: 'gym-west-lower-road', x: 355, y: 403, label: "West road at Gym lower connector" },
  'n-gym-nw': { id: 'n-gym-nw', x: 429, y: 218, label: "Gymnasium upper west paved approach" },
  'n-gym': { id: 'n-gym', x: 430, y: 403, label: "Gymnasium lower west paved approach" },
  'gym-east-road': { id: 'gym-east-road', x: 649, y: 304, label: "Central road at Gym east connector" },
  'n-gym-e': { id: 'n-gym-e', x: 615, y: 304, label: "Gymnasium east paved approach" },
  'gym-south-road': { id: 'gym-south-road', x: 510, y: 480, label: "Middle road at Gym south apron" },
  'n-gym-south': { id: 'n-gym-south', x: 510, y: 456, label: "Gymnasium south paved approach" },
  'n-elevated-sidewalk': { id: 'n-elevated-sidewalk', x: 649, y: 706, label: "Central road at illustrated sidewalk crossing" },
  'n-salceda-west': { id: 'n-salceda-west', x: 750, y: 706, label: "Salceda west paved approach" },
  'n-salceda-u-west': { id: 'n-salceda-u-west', x: 778, y: 484, label: "Salceda U west arm north roadside approach (entrance to confirm)" },
  'n-salceda-u-east': { id: 'n-salceda-u-east', x: 904, y: 484, label: "Salceda U east arm north roadside approach (entrance to confirm)" },
  'salceda-south-bend': { id: 'salceda-south-bend', x: 787, y: 918, label: "South plaza bend by Salceda" },
  'salceda-plaza-north': { id: 'salceda-plaza-north', x: 786, y: 849, label: "Paved plaza south of Salceda" },
  'n-salceda': { id: 'n-salceda', x: 817, y: 840, label: "Salceda south paved approach" },
};

// Each run traces visible gray pavement on the original 1254 ? 1254 image.
// Entrance endpoints stop at the paved approach rather than inside a building.
const roadRuns = [
  ['r-north-west', 'r-north-center', 'n-dormstel', 'r-north-east-bend', 'r-north-east'],
  ['r-north-west', 'gym-west-upper-road', 'n-tech', 'gym-west-lower-road', 'r-mid-west', 'n-pdmo', 'n-rdepo', 'n-automotive', 'n-registrar', 'r-south-west'],
  ['r-north-center', 'n-ftl', 'gym-east-road', 'r-mid-center', 'n-student-services', 'n-lounge', 'n-elevated-sidewalk', 'n-admin', 'r-south-center'],
  ['r-north-east', 'r-mid-east', 'n-entrep-stalls', 'r-south-east'],
  ['r-mid-west', 'gym-south-road', 'n-csd', 'r-mid-center', 'canteen-junction', 'n-salceda-u-west', 'nursing-junction', 'n-salceda-u-east', 'r-mid-east'],
  ['r-south-west', 'r-south-center', 'r-south-gate', 'r-south-east'],
  ['r-south-gate', 'n-sidewalk-shed', 'n-guard-house'],
  // User-reported AVR access: curved gray paths on east side, not the west roadside.
  ['r-south-gate', 'avr-south-road', 'avr-curved-east', 'avr-curved-middle', 'avr-curved-center', 'avr-curved-west', 'n-avr'],
];
const accessRuns = [
  ['r-north-west', 'n-entrep-bldg'],
  ['canteen-junction', 'n-canteen'],
  ['nursing-junction', 'n-nd'],
  ['gym-west-upper-road', 'n-gym-nw', 'n-gym', 'gym-west-lower-road'],
  ['gym-east-road', 'n-gym-e'],
  ['gym-south-road', 'n-gym-south'],
  ['n-elevated-sidewalk', 'n-salceda-west'],
  ['r-south-gate', 'salceda-south-bend', 'salceda-plaza-north', 'n-salceda'],
];

export const WALKING_SEGMENTS = [...roadRuns, ...accessRuns].flatMap((run) =>
  run.slice(1).map((to, index) => ({ from: run[index], to })),
);

const alternativeApproaches: Readonly<Record<string, readonly string[]>> = {
  'n-gym': ['n-gym-nw', 'n-gym-e', 'n-gym-south'],
  'n-salceda': ['n-salceda-west', 'n-salceda-u-west', 'n-salceda-u-east'],
};

export function approachNodes(primaryNodeId: string): readonly string[] {
  return [primaryNodeId, ...(alternativeApproaches[primaryNodeId] ?? [])];
}

export function findShortestCampusRoute(startNodeId: string, endNodeId: string): WalkingRouteResult | null {
  let best: WalkingRouteResult | null = null;
  for (const start of approachNodes(startNodeId)) {
    for (const end of approachNodes(endNodeId)) {
      const candidate = findShortestWalkingRoute(start, end);
      if (candidate && (!best || candidate.totalPixels < best.totalPixels)) best = candidate;
    }
  }
  return best;
}

export const WALKING_ADJ: Record<string, GraphEdge[]> = {};
for (const nodeId of Object.keys(WALKING_NODES)) {
  WALKING_ADJ[nodeId] = [];
}

for (const { from, to } of WALKING_SEGMENTS) {
  const a = WALKING_NODES[from];
  const b = WALKING_NODES[to];
  const weight = Math.hypot(b.x - a.x, b.y - a.y);
  WALKING_ADJ[from].push({ to, weight, instruction: `Head toward ${b.label}` });
  WALKING_ADJ[to].push({ to: from, weight, instruction: `Head toward ${a.label}` });
}

export interface WalkingRouteResult {
  nodeIds: string[];
  points: Array<{ x: number; y: number }>;
  totalPixels: number;

  steps: string[];
}

/**
 * Computes the shortest valid walking path using A* over the illustrated pedestrian graph.
 */
export function findShortestWalkingRoute(
  startNodeId: string,
  endNodeId: string
): WalkingRouteResult | null {
  const startNode = WALKING_NODES[startNodeId];
  const goalNode = WALKING_NODES[endNodeId];
  if (!startNode || !goalNode) return null;

  if (startNodeId === endNodeId) {
    return {
      nodeIds: [startNodeId],
      points: [{ x: startNode.x, y: startNode.y }],
      totalPixels: 0,

      steps: [`Start and destination share ${startNode.label}.`],
    };
  }

  const gScore: Record<string, number> = {};
  const fScore: Record<string, number> = {};
  const cameFrom: Record<string, string | null> = {};
  const openSet = new Set<string>([startNodeId]);
  const closedSet = new Set<string>();

  for (const id of Object.keys(WALKING_NODES)) {
    gScore[id] = Infinity;
    fScore[id] = Infinity;
    cameFrom[id] = null;
  }
  gScore[startNodeId] = 0;
  fScore[startNodeId] = Math.hypot(goalNode.x - startNode.x, goalNode.y - startNode.y);

  while (openSet.size > 0) {
    let current: string | null = null;
    let lowestF = Infinity;
    for (const id of openSet) {
      if (fScore[id] < lowestF) {
        lowestF = fScore[id];
        current = id;
      }
    }
    if (!current) break;
    if (current === endNodeId) break;

    openSet.delete(current);
    closedSet.add(current);

    for (const edge of WALKING_ADJ[current] || []) {
      if (closedSet.has(edge.to)) continue;
      const tentativeG = gScore[current] + edge.weight;
      if (tentativeG < gScore[edge.to]) {
        cameFrom[edge.to] = current;
        gScore[edge.to] = tentativeG;
        const target = WALKING_NODES[edge.to];
        fScore[edge.to] =
          tentativeG + Math.hypot(goalNode.x - target.x, goalNode.y - target.y);
        openSet.add(edge.to);
      }
    }
  }

  if (gScore[endNodeId] === Infinity) return null;

  const nodeIds: string[] = [];
  let cursor: string | null = endNodeId;
  while (cursor) {
    nodeIds.unshift(cursor);
    cursor = cameFrom[cursor];
  }

  const points = nodeIds.map((id) => ({
    x: WALKING_NODES[id].x,
    y: WALKING_NODES[id].y,
  }));

  const totalPixels = gScore[endNodeId];

  const steps: string[] = [];
  steps.push(`Start at the illustrated approach: ${startNode.label}.`);
  for (let i = 0; i < nodeIds.length - 1; i++) {
    const from = WALKING_NODES[nodeIds[i]];
    const to = WALKING_NODES[nodeIds[i + 1]];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    let dir = 'Proceed';
    if (Math.abs(dy) >= Math.abs(dx)) {
      dir = dy < 0 ? 'Walk north' : 'Walk south';
    } else {
      dir = dx > 0 ? 'Walk east' : 'Walk west';
    }
    steps.push(`${dir} toward ${to.label}.`);
  }
  steps.push(`Arrive at ${goalNode.label}.`);

  return {
    nodeIds,
    points,
    totalPixels,
    steps,
  };
}
