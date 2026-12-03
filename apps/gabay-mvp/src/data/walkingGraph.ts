// Predefined graph-based pedestrian routing network aligned to image_1e341961.png (1254x1254)
// Uses ONLY verified paved roads, sidewalks, and interior campus walkways visible on the 3D map.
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
  // Primary Road Intersections
  'r-north-west': { id: 'r-north-west', x: 357, y: 149, label: 'Northwest road corner' },
  'r-north-center': { id: 'r-north-center', x: 650, y: 149, label: 'North-central road junction' },
  'r-north-east': { id: 'r-north-east', x: 958, y: 149, label: 'Northeast road corner' },

  'r-mid-west': { id: 'r-mid-west', x: 357, y: 485, label: 'Mid-west road junction' },
  'r-mid-center': { id: 'r-mid-center', x: 650, y: 485, label: 'Central campus crossroads' },
  'r-mid-east': { id: 'r-mid-east', x: 958, y: 485, label: 'Mid-east road junction' },

  'r-south-west': { id: 'r-south-west', x: 357, y: 937, label: 'Southwest road corner' },
  'r-south-center': { id: 'r-south-center', x: 650, y: 937, label: 'South-central road intersection' },
  'r-south-gate': { id: 'r-south-gate', x: 798, y: 937, label: 'Main entrance road junction' },
  'r-south-east': { id: 'r-south-east', x: 958, y: 937, label: 'Southeast road corner' },

  // Road Frontage & Verified Walkway Junctions
  'w-entrep-bldg': { id: 'w-entrep-bldg', x: 357, y: 149, label: 'Entrepreneurship Bldg corner' },
  'w-dormstel': { id: 'w-dormstel', x: 842, y: 149, label: 'North road by Dormstel' },
  'w-gym-nw': { id: 'w-gym-nw', x: 357, y: 215, label: 'West road at Gym north walkway' },
  'w-tech': { id: 'w-tech', x: 357, y: 377, label: 'West road by Technology Bldg' },
  'w-gym-sw': { id: 'w-gym-sw', x: 357, y: 405, label: 'West road at Gym south walkway' },
  'w-pdmo': { id: 'w-pdmo', x: 357, y: 504, label: 'West road by Physical Dev. Mgmt. Office' },
  'w-rdepo': { id: 'w-rdepo', x: 357, y: 573, label: 'West road by R&D Ext. Office' },
  'w-auto': { id: 'w-auto', x: 357, y: 678, label: 'West road by Automotive Bldg' },
  'w-csd-west': { id: 'w-csd-west', x: 357, y: 698, label: 'West road at CSD-Admin walkway' },
  'w-registrar': { id: 'w-registrar', x: 357, y: 837, label: 'West road by Registrar' },

  'w-csd-admin-mid': { id: 'w-csd-admin-mid', x: 506, y: 698, label: 'Central walkway between CSD and Admin Bldg' },
  'w-csd-admin-east': { id: 'w-csd-admin-east', x: 650, y: 698, label: 'Central avenue at CSD-Admin walkway' },

  'w-lounge-top': { id: 'w-lounge-top', x: 650, y: 190, label: 'Central avenue by North Lounge' },
  'w-ftl': { id: 'w-ftl', x: 650, y: 283, label: 'Central avenue by FTL' },
  'w-gym-east': { id: 'w-gym-east', x: 650, y: 312, label: 'Central avenue at Gym east walkway' },
  'w-canteen': { id: 'w-canteen', x: 650, y: 406, label: 'Central avenue by Canteen' },
  'w-student-services': { id: 'w-student-services', x: 650, y: 555, label: 'Central avenue by Student Services' },
  'w-lounge-mid': { id: 'w-lounge-mid', x: 650, y: 647, label: 'Central avenue by Lounge' },
  'w-admin-east': { id: 'w-admin-east', x: 650, y: 732, label: 'Central avenue by Admin Bldg' },
  'w-avr': { id: 'w-avr', x: 650, y: 860, label: 'Central avenue by AVR' },

  'w-nd-south': { id: 'w-nd-south', x: 859, y: 485, label: 'Middle road south of Nursing Dept' },
  'w-nd-east': { id: 'w-nd-east', x: 958, y: 315, label: 'East road by Nursing Dept' },
  'w-entrep-stalls': { id: 'w-entrep-stalls', x: 958, y: 537, label: 'East road by Entrep Stalls' },
  'w-salceda-east': { id: 'w-salceda-east', x: 958, y: 700, label: 'East road by Salceda Bldg' },
  'w-salceda-south': { id: 'w-salceda-south', x: 843, y: 937, label: 'South road at Salceda plaza' },

  // Verified Building & Facility Destination Access Points
  'n-guard-house': { id: 'n-guard-house', x: 768, y: 1214, label: 'Guard House', isBuildingAccess: true },
  'n-sidewalk-shed': { id: 'n-sidewalk-shed', x: 782, y: 1082, label: 'Sidewalk Shed', isBuildingAccess: true },
  'n-avr': { id: 'n-avr', x: 672, y: 860, label: 'Audio Visual Room (AVR)', isBuildingAccess: true },
  'n-elevated-sidewalk': { id: 'n-elevated-sidewalk', x: 658, y: 698, label: 'Elevated Sidewalk', isBuildingAccess: true },
  'n-admin': { id: 'n-admin', x: 506, y: 710, label: 'Administration Building', isBuildingAccess: true },
  'n-csd': { id: 'n-csd', x: 506, y: 668, label: 'Computer Studies Department (CSD)', isBuildingAccess: true },
  'n-registrar': { id: 'n-registrar', x: 340, y: 837, label: 'Registrar', isBuildingAccess: true },
  'n-automotive': { id: 'n-automotive', x: 344, y: 678, label: 'Automotive Building', isBuildingAccess: true },
  'n-rdepo': { id: 'n-rdepo', x: 328, y: 573, label: 'R&D Extension Production Office', isBuildingAccess: true },
  'n-pdmo': { id: 'n-pdmo', x: 328, y: 504, label: 'Physical Development Management Office', isBuildingAccess: true },
  'n-tech': { id: 'n-tech', x: 347, y: 377, label: 'Technology Bldg', isBuildingAccess: true },
  'n-entrep-bldg': { id: 'n-entrep-bldg', x: 330, y: 149, label: 'Entrepreneurship Bldg', isBuildingAccess: true },
  'n-gym': { id: 'n-gym', x: 442, y: 405, label: 'Gymnasium', isBuildingAccess: true },
  'n-gym-nw': { id: 'n-gym-nw', x: 442, y: 215, label: 'Gymnasium (Northwest Walkway)', isBuildingAccess: false },
  'n-gym-e': { id: 'n-gym-e', x: 620, y: 312, label: 'Gymnasium (East Walkway)', isBuildingAccess: false },
  'n-dormstel': { id: 'n-dormstel', x: 842, y: 121, label: 'Dormstel', isBuildingAccess: true },
  'n-ftl': { id: 'n-ftl', x: 725, y: 283, label: 'Food Technology Laboratories (FTL)', isBuildingAccess: true },
  'n-canteen': { id: 'n-canteen', x: 717, y: 406, label: 'Canteen', isBuildingAccess: true },
  'n-nd': { id: 'n-nd', x: 859, y: 441, label: 'Nursing Department (ND)', isBuildingAccess: true },
  'n-student-services': { id: 'n-student-services', x: 704, y: 555, label: 'Center for Student Services', isBuildingAccess: true },
  'n-lounge': { id: 'n-lounge', x: 712, y: 647, label: 'Lounge', isBuildingAccess: true },
  'n-salceda': { id: 'n-salceda', x: 843, y: 817, label: 'Salceda Building', isBuildingAccess: true },
  'n-entrep-stalls': { id: 'n-entrep-stalls', x: 976, y: 537, label: 'Entrep Stalls', isBuildingAccess: true },
};

const rawConnections: Array<[string, string, string]> = [
  // Main Entrance Avenue (Guard House -> Sidewalk Shed -> South Gate Junction)
  ['n-guard-house', 'n-sidewalk-shed', 'Walk north under the Sidewalk Shed'],
  ['n-sidewalk-shed', 'r-south-gate', 'Continue north to the main campus entrance junction'],

  // South Campus Horizontal Road (west to east)
  ['r-south-west', 'r-south-center', 'Follow the south campus road'],
  ['r-south-center', 'r-south-gate', 'Follow the south campus road'],
  ['r-south-gate', 'w-salceda-south', 'Follow the south campus road past the round plaza'],
  ['w-salceda-south', 'r-south-east', 'Continue to the southeast campus corner'],

  // West Vertical Campus Road (south to north)
  ['r-south-west', 'w-registrar', 'Walk along the west campus road'],
  ['w-registrar', 'w-csd-west', 'Walk along the west campus road'],
  ['w-csd-west', 'w-auto', 'Pass the Automotive Building frontage'],
  ['w-auto', 'w-rdepo', 'Pass the R&D Extension Production Office'],
  ['w-rdepo', 'w-pdmo', 'Pass the Physical Development Mgmt. Office'],
  ['w-pdmo', 'r-mid-west', 'Reach the mid-west campus junction'],
  ['r-mid-west', 'w-gym-sw', 'Continue north along the west campus road'],
  ['w-gym-sw', 'w-tech', 'Pass the Technology Building frontage'],
  ['w-tech', 'w-gym-nw', 'Continue north along the west campus road'],
  ['w-gym-nw', 'r-north-west', 'Reach the northwest road corner'],

  // Center Vertical Avenue (south to north)
  ['r-south-center', 'w-avr', 'Walk along the central campus avenue'],
  ['w-avr', 'w-admin-east', 'Continue along the central avenue beside Admin Bldg'],
  ['w-admin-east', 'w-csd-admin-east', 'Reach the CSD-Admin central walkway junction'],
  ['w-csd-admin-east', 'w-lounge-mid', 'Continue along the central avenue'],
  ['w-lounge-mid', 'w-student-services', 'Pass Center for Student Services frontage'],
  ['w-student-services', 'r-mid-center', 'Reach the central campus crossroads'],
  ['r-mid-center', 'w-canteen', 'Continue north past the Canteen frontage'],
  ['w-canteen', 'w-gym-east', 'Continue north beside the Gymnasium'],
  ['w-gym-east', 'w-ftl', 'Continue past Food Technology Laboratories'],
  ['w-ftl', 'w-lounge-top', 'Continue north along the central avenue'],
  ['w-lounge-top', 'r-north-center', 'Reach the north-central road junction'],

  // East Vertical Campus Road (south to north)
  ['r-south-east', 'w-salceda-east', 'Walk along the east campus road'],
  ['w-salceda-east', 'w-entrep-stalls', 'Pass the Entrep Stalls along the east road'],
  ['w-entrep-stalls', 'r-mid-east', 'Reach the mid-east road junction'],
  ['r-mid-east', 'w-nd-east', 'Walk along the east road beside Nursing Dept'],
  ['w-nd-east', 'r-north-east', 'Reach the northeast road corner'],

  // Middle Campus Horizontal Road (west to east)
  ['r-mid-west', 'r-mid-center', 'Walk along the middle campus road'],
  ['r-mid-center', 'w-nd-south', 'Walk east along the middle campus road'],
  ['w-nd-south', 'r-mid-east', 'Continue east to the mid-east road junction'],

  // North Campus Horizontal Road (west to east)
  ['r-north-west', 'r-north-center', 'Walk along the north campus road'],
  ['r-north-center', 'w-dormstel', 'Walk east along the north road beside Dormstel'],
  ['w-dormstel', 'r-north-east', 'Continue to the northeast road corner'],

  // Verified Interior Campus Walkways
  ['w-csd-west', 'w-csd-admin-mid', 'Walk along the paved walkway between CSD and Admin Bldg'],
  ['w-csd-admin-mid', 'w-csd-admin-east', 'Walk along the paved walkway between CSD and Admin Bldg'],
  ['w-csd-admin-mid', 'n-csd', 'Enter the Computer Studies Department (CSD) courtyard'],
  ['w-csd-admin-mid', 'n-admin', 'Approach the Administration Building entrance'],

  // Gymnasium verified walkways (West NW, West SW, East)
  ['w-gym-nw', 'n-gym-nw', 'Take the northwest paved walkway to the Gymnasium'],
  ['w-gym-sw', 'n-gym', 'Take the southwest paved walkway to the Gymnasium'],
  ['w-gym-east', 'n-gym-e', 'Take the east paved walkway to the Gymnasium'],
  // Perimeter sidewalk around Gymnasium connecting its three entrances without crossing interior
  ['n-gym-nw', 'n-gym', 'Walk along the Gymnasium west perimeter path'],
  ['n-gym-e', 'n-gym', 'Walk along the Gymnasium south-east perimeter path'],

  // Short perpendicular building/facility entrance spurs from adjacent road/walkway
  ['r-north-west', 'n-entrep-bldg', 'Step onto Entrepreneurship Bldg entrance'],
  ['w-tech', 'n-tech', 'Step onto Technology Bldg entrance'],
  ['w-pdmo', 'n-pdmo', 'Step onto Physical Development Mgmt. Office'],
  ['w-rdepo', 'n-rdepo', 'Step onto R&D Extension Production Office'],
  ['w-auto', 'n-automotive', 'Step onto Automotive Building entrance'],
  ['w-registrar', 'n-registrar', 'Step onto Registrar entrance'],
  ['w-dormstel', 'n-dormstel', 'Step onto Dormstel entrance'],
  ['w-ftl', 'n-ftl', 'Walk across the short path to Food Technology Labs'],
  ['w-canteen', 'n-canteen', 'Walk across the short path to the Canteen'],
  ['w-nd-south', 'n-nd', 'Approach Nursing Department (ND) south entrance'],
  ['w-student-services', 'n-student-services', 'Walk onto Center for Student Services path'],
  ['w-lounge-mid', 'n-lounge', 'Walk onto the campus Lounge pavilion path'],
  ['w-csd-admin-east', 'n-elevated-sidewalk', 'Step onto the Elevated Sidewalk'],
  ['w-avr', 'n-avr', 'Walk onto Audio Visual Room (AVR) path'],
  ['w-salceda-south', 'n-salceda', 'Enter Salceda Building from the south plaza'],
  ['w-entrep-stalls', 'n-entrep-stalls', 'Step over to Entrep Stalls'],
];

export const WALKING_ADJ: Record<string, GraphEdge[]> = {};
for (const nodeId of Object.keys(WALKING_NODES)) {
  WALKING_ADJ[nodeId] = [];
}

for (const [a, b, desc] of rawConnections) {
  const na = WALKING_NODES[a];
  const nb = WALKING_NODES[b];
  if (!na || !nb) continue;
  const dist = Math.hypot(nb.x - na.x, nb.y - na.y);
  WALKING_ADJ[a].push({ to: b, weight: dist, instruction: desc });
  WALKING_ADJ[b].push({ to: a, weight: dist, instruction: `Head toward ${na.label}` });
}

export interface WalkingRouteResult {
  nodeIds: string[];
  points: Array<{ x: number; y: number }>;
  totalPixels: number;
  estimatedMeters: number;
  estimatedMinutes: number;
  steps: string[];
}

/**
 * Computes the shortest valid walking path using A* over the verified pedestrian graph.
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
      estimatedMeters: 0,
      estimatedMinutes: 0,
      steps: [`YOU ARE HERE: You are already at ${startNode.label}.`],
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

  const totalPixels = Math.round(gScore[endNodeId]);
  const estimatedMeters = Math.max(10, Math.round(totalPixels * 0.32));
  const estimatedMinutes = Math.max(1, Math.round(estimatedMeters / 75));

  const steps: string[] = [];
  steps.push(`YOU ARE HERE: Start at ${startNode.label}.`);
  for (let i = 0; i < nodeIds.length - 1; i++) {
    const from = WALKING_NODES[nodeIds[i]];
    const to = WALKING_NODES[nodeIds[i + 1]];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const segMeters = Math.max(6, Math.round(Math.hypot(dx, dy) * 0.32));
    let dir = 'Proceed';
    if (Math.abs(dy) >= Math.abs(dx)) {
      dir = dy < 0 ? 'Walk north' : 'Walk south';
    } else {
      dir = dx > 0 ? 'Walk east' : 'Walk west';
    }
    steps.push(`${dir} (~${segMeters} m) along verified path toward ${to.label}.`);
  }
  steps.push(`Arrive at ${goalNode.label}.`);

  return {
    nodeIds,
    points,
    totalPixels,
    estimatedMeters,
    estimatedMinutes,
    steps,
  };
}
