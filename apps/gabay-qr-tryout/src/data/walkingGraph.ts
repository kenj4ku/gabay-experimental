// Graph-based pedestrian routing network aligned to image_1e341961.png (1254x1254)
// Derived strictly from the orange walkable lines and 22 yellow access point markers
// in the campus walking route guide reference.
// Unconnected locations (e.g., Guard House, Sidewalk Shed) have no nodes/edges here.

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
  // Primary Road Intersections & Corners
  'r-north-west': { id: 'r-north-west', x: 362, y: 138, label: 'Northwest campus road corner' },
  'r-north-center': { id: 'r-north-center', x: 655, y: 146, label: 'North-central road junction' },
  'r-north-east': { id: 'r-north-east', x: 944, y: 157, label: 'Northeast campus road corner' },

  'r-mid-west': { id: 'r-mid-west', x: 362, y: 486, label: 'Mid-west campus road junction' },
  'r-mid-center': { id: 'r-mid-center', x: 655, y: 486, label: 'Central campus crossroads' },
  'r-mid-east': { id: 'r-mid-east', x: 944, y: 490, label: 'Mid-east campus road junction' },

  'r-south-west': { id: 'r-south-west', x: 362, y: 928, label: 'Southwest campus road corner' },
  'r-south-center': { id: 'r-south-center', x: 655, y: 928, label: 'South-central road intersection' },

  // North Road Walkways
  'w-entrep-bldg': { id: 'w-entrep-bldg', x: 435, y: 140, label: 'North road by Entrepreneurship Bldg' },
  'w-dormstel': { id: 'w-dormstel', x: 829, y: 152, label: 'North road by Dormstel' },

  // West Campus Road Junctions
  'w-tech': { id: 'w-tech', x: 362, y: 435, label: 'West road by Technology Bldg' },
  'w-pdmo': { id: 'w-pdmo', x: 362, y: 506, label: 'West road by Physical Dev. Mgmt. Office' },
  'w-rdepo': { id: 'w-rdepo', x: 362, y: 577, label: 'West road by R&D Extension Office' },
  'w-csd-west': { id: 'w-csd-west', x: 362, y: 704, label: 'West road at CSD-Admin walkway' },
  'w-auto': { id: 'w-auto', x: 362, y: 713, label: 'West road by Automotive Bldg' },
  'w-admin-west': { id: 'w-admin-west', x: 362, y: 752, label: 'West road at Admin Bldg south walkway' },
  'w-registrar': { id: 'w-registrar', x: 362, y: 791, label: 'West road by Registrar' },

  // Center Avenue Junctions
  'w-gym-ftl': { id: 'w-gym-ftl', x: 655, y: 302, label: 'Central avenue between Gymnasium and FTL' },
  'j-ftl': { id: 'j-ftl', x: 725, y: 302, label: 'FTL pedestrian walkway' },
  'w-student-services': { id: 'w-student-services', x: 655, y: 562, label: 'Central avenue by Student Services' },
  'w-lounge-mid': { id: 'w-lounge-mid', x: 655, y: 648, label: 'Central avenue mid-quad junction' },
  'w-lounge-west': { id: 'w-lounge-west', x: 655, y: 739, label: 'Central avenue by Lounge (east of Admin Bldg)' },
  'w-admin-east': { id: 'w-admin-east', x: 655, y: 752, label: 'Central avenue by Admin Bldg south walkway' },
  'w-avr-north': { id: 'w-avr-north', x: 655, y: 804, label: 'Central avenue by AVR north path' },

  // Middle Horizontal Road Junctions
  'w-gym-csd-mid': { id: 'w-gym-csd-mid', x: 511, y: 486, label: 'Middle road between Gymnasium and CSD' },
  'w-canteen': { id: 'w-canteen', x: 747, y: 488, label: 'Middle road by Canteen' },
  'w-salceda-nw': { id: 'w-salceda-nw', x: 786, y: 488, label: 'Middle road at Salceda west corridor' },
  'w-nd-south': { id: 'w-nd-south', x: 862, y: 488, label: 'Middle road south of Nursing Dept' },
  'w-salceda-ne': { id: 'w-salceda-ne', x: 901, y: 488, label: 'Middle road at Salceda east corridor' },

  // East Campus Road Junctions
  'w-nd-east': { id: 'w-nd-east', x: 944, y: 305, label: 'East road by Nursing Dept' },
  'w-entrep-stalls': { id: 'w-entrep-stalls', x: 944, y: 503, label: 'East road by Entrep Stalls' },
  'w-salceda-east': { id: 'w-salceda-east', x: 944, y: 697, label: 'East road by Salceda Bldg' },
  'w-plaza-ne': { id: 'w-plaza-ne', x: 944, y: 837, label: 'East road at South Plaza walkway' },

  // CSD Courtyard Walkways
  'csd-court-n': { id: 'csd-court-n', x: 511, y: 582, label: 'CSD courtyard north walkway' },
  'csd-court-nw': { id: 'csd-court-nw', x: 445, y: 582, label: 'CSD courtyard northwest corner' },
  'csd-court-ne': { id: 'csd-court-ne', x: 572, y: 582, label: 'CSD courtyard northeast corner' },
  'csd-court-sw': { id: 'csd-court-sw', x: 445, y: 704, label: 'CSD courtyard southwest walkway' },
  'csd-court-se': { id: 'csd-court-se', x: 572, y: 704, label: 'CSD courtyard southeast walkway' },

  // Nursing Department Inner Courtyard Loop
  'nd-court-nw': { id: 'nd-court-nw', x: 815, y: 228, label: 'Nursing Dept courtyard northwest corner' },
  'nd-court-ne': { id: 'nd-court-ne', x: 898, y: 228, label: 'Nursing Dept courtyard northeast corner' },
  'nd-court-e': { id: 'nd-court-e', x: 898, y: 305, label: 'Nursing Dept courtyard east walkway' },
  'nd-court-e-bot': { id: 'nd-court-e-bot', x: 898, y: 404, label: 'Nursing Dept courtyard southeast corner' },
  'nd-court-se': { id: 'nd-court-se', x: 862, y: 404, label: 'Nursing Dept courtyard south exit' },
  'nd-court-sw': { id: 'nd-court-sw', x: 815, y: 404, label: 'Nursing Dept courtyard southwest corner' },

  // Salceda Building Corridors
  'w-salceda-mid-w': { id: 'w-salceda-mid-w', x: 786, y: 704, label: 'Salceda west corridor junction' },
  'salceda-sw': { id: 'salceda-sw', x: 786, y: 813, label: 'Salceda southwest courtyard corner' },
  'salceda-mid-e': { id: 'salceda-mid-e', x: 901, y: 697, label: 'Salceda east corridor junction' },
  'salceda-se': { id: 'salceda-se', x: 901, y: 813, label: 'Salceda southeast courtyard corner' },

  // South Plaza & Semicircle Walkways
  'plaza-nw': { id: 'plaza-nw', x: 715, y: 804, label: 'South plaza northwest corner' },
  'plaza-curve': { id: 'plaza-curve', x: 735, y: 832, label: 'South plaza curved walkway' },
  'avr-court-arc': { id: 'avr-court-arc', x: 724, y: 852, label: 'AVR courtyard curved walkway' },
  'plaza-mid': { id: 'plaza-mid', x: 780, y: 837, label: 'South plaza walkway junction' },
  'plaza-salceda-s': { id: 'plaza-salceda-s', x: 848, y: 837, label: 'South plaza by Salceda south entrance' },

  'plaza-arc-w-mid': { id: 'plaza-arc-w-mid', x: 780, y: 889, label: 'South plaza west arc' },
  'plaza-arc-w-sw': { id: 'plaza-arc-w-sw', x: 792, y: 913, label: 'South plaza southwest curve' },
  'plaza-arc-w-bot': { id: 'plaza-arc-w-bot', x: 812, y: 928, label: 'South plaza south-west bend' },

  'w-south-avr': { id: 'w-south-avr', x: 713, y: 935, label: 'South road by AVR' },
  'r-south-plaza-s': { id: 'r-south-plaza-s', x: 848, y: 936, label: 'South road below green plaza' },
  'r-south-east-bend': { id: 'r-south-east-bend', x: 912, y: 928, label: 'Southeast plaza bend' },
  'r-south-east-curve': { id: 'r-south-east-curve', x: 932, y: 910, label: 'Southeast plaza curve' },
  'w-plaza-e-curve': { id: 'w-plaza-e-curve', x: 944, y: 880, label: 'East road south plaza curve' },

  // Mapped 22 Yellow Entrance Markers + Connected Facilities
  'n-entrep-bldg': { id: 'n-entrep-bldg', x: 435, y: 121, label: 'Entrepreneurship Bldg', isBuildingAccess: true },
  'n-dormstel': { id: 'n-dormstel', x: 829, y: 125, label: 'Dormstel', isBuildingAccess: true },
  'n-ftl': { id: 'n-ftl', x: 732, y: 256, label: 'Food Technology Laboratories (FTL)', isBuildingAccess: true },
  'n-gym-east': { id: 'n-gym-east', x: 613, y: 301, label: 'Gymnasium (East Entrance)', isBuildingAccess: true },
  'n-gym-south': { id: 'n-gym-south', x: 511, y: 435, label: 'Gymnasium (South Entrance)', isBuildingAccess: true },
  'n-nd-east': { id: 'n-nd-east', x: 926, y: 305, label: 'Nursing Department (East Entrance)', isBuildingAccess: true },
  'n-nd-south': { id: 'n-nd-south', x: 873, y: 435, label: 'Nursing Department (South Entrance)', isBuildingAccess: true },
  'n-tech': { id: 'n-tech', x: 348, y: 435, label: 'Technology Bldg', isBuildingAccess: true },
  'n-canteen': { id: 'n-canteen', x: 747, y: 462, label: 'Canteen', isBuildingAccess: true },
  'n-entrep-stalls': { id: 'n-entrep-stalls', x: 980, y: 503, label: 'Entrep Stalls', isBuildingAccess: true },
  'n-pdmo': { id: 'n-pdmo', x: 334, y: 506, label: 'Physical Development Mgmt. Office', isBuildingAccess: true },
  'n-csd': { id: 'n-csd', x: 511, y: 524, label: 'Computer Studies Department (CSD)', isBuildingAccess: true },
  'n-salceda-nw': { id: 'n-salceda-nw', x: 786, y: 549, label: 'Salceda Building (Northwest Entrance)', isBuildingAccess: true },
  'n-salceda-ne': { id: 'n-salceda-ne', x: 901, y: 549, label: 'Salceda Building (Northeast Entrance)', isBuildingAccess: true },
  'n-student-services': { id: 'n-student-services', x: 705, y: 562, label: 'Center for Student Services', isBuildingAccess: true },
  'n-rdepo': { id: 'n-rdepo', x: 334, y: 577, label: 'R&D Extension Production Office', isBuildingAccess: true },
  'n-salceda-east': { id: 'n-salceda-east', x: 921, y: 697, label: 'Salceda Building (East Entrance)', isBuildingAccess: true },
  'n-automotive': { id: 'n-automotive', x: 348, y: 713, label: 'Automotive Building', isBuildingAccess: true },
  'n-admin': { id: 'n-admin', x: 572, y: 752, label: 'Administration Building', isBuildingAccess: true },
  'n-registrar': { id: 'n-registrar', x: 334, y: 791, label: 'Registrar', isBuildingAccess: true },
  'n-salceda-south': { id: 'n-salceda-south', x: 848, y: 813, label: 'Salceda Building (South Entrance)', isBuildingAccess: true },
  'n-avr': { id: 'n-avr', x: 713, y: 870, label: 'Audio Visual Room (AVR)', isBuildingAccess: true },

  // Additional connected facilities along mapped orange paths
  'n-lounge': { id: 'n-lounge', x: 676, y: 739, label: 'Lounge', isBuildingAccess: true },
  'n-elevated-sidewalk': { id: 'n-elevated-sidewalk', x: 655, y: 704, label: 'Central Avenue at CSD-Admin walkway', isBuildingAccess: false },
};

const rawConnections: Array<[string, string, string]> = [
  // North Horizontal Road
  ['r-north-west', 'w-entrep-bldg', 'Walk east along the north campus road'],
  ['w-entrep-bldg', 'r-north-center', 'Continue east to the north-central junction'],
  ['r-north-center', 'w-dormstel', 'Walk east along the north campus road past Dormstel'],
  ['w-dormstel', 'r-north-east', 'Continue east to the northeast road corner'],

  // West Vertical Road
  ['r-north-west', 'w-tech', 'Walk south along the west campus road'],
  ['w-tech', 'r-mid-west', 'Continue south to the mid-west junction'],
  ['r-mid-west', 'w-pdmo', 'Walk south past PDMO frontage'],
  ['w-pdmo', 'w-rdepo', 'Continue south past R&D Extension Office'],
  ['w-rdepo', 'w-csd-west', 'Continue south to the CSD-Admin walkway'],
  ['w-csd-west', 'w-auto', 'Pass the Automotive Building frontage'],
  ['w-auto', 'w-admin-west', 'Continue south to the Admin south walkway'],
  ['w-admin-west', 'w-registrar', 'Pass the Registrar frontage'],
  ['w-registrar', 'r-south-west', 'Continue south to the southwest road corner'],

  // Center Avenue
  ['r-north-center', 'w-gym-ftl', 'Walk along Central Avenue between Gymnasium and FTL'],
  ['w-gym-ftl', 'r-mid-center', 'Continue along Central Avenue to the central crossroads'],
  ['r-mid-center', 'w-student-services', 'Walk south along Central Avenue past Student Services'],
  ['w-student-services', 'w-lounge-mid', 'Continue along Central Avenue past Student Services'],
  ['w-lounge-mid', 'n-elevated-sidewalk', 'Continue along Central Avenue toward the CSD-Admin walkway'],
  ['n-elevated-sidewalk', 'w-lounge-west', 'Walk south along Central Avenue beside the Lounge'],
  ['w-lounge-west', 'w-admin-east', 'Continue along Central Avenue beside Admin Bldg'],
  ['w-admin-east', 'w-avr-north', 'Walk along Central Avenue toward the south plaza'],
  ['w-avr-north', 'r-south-center', 'Continue along Central Avenue to the south road'],

  // Middle Horizontal Road
  ['r-mid-west', 'w-gym-csd-mid', 'Walk east along the middle campus road'],
  ['w-gym-csd-mid', 'r-mid-center', 'Continue east to the central crossroads'],
  ['r-mid-center', 'w-canteen', 'Walk east along the middle road past Canteen'],
  ['w-canteen', 'w-salceda-nw', 'Continue east to the Salceda west corridor'],
  ['w-salceda-nw', 'w-nd-south', 'Continue east past Nursing Department'],
  ['w-nd-south', 'w-salceda-ne', 'Continue east to the Salceda east corridor'],
  ['w-salceda-ne', 'r-mid-east', 'Continue east to the mid-east road junction'],

  // East Vertical Road
  ['r-north-east', 'w-nd-east', 'Walk south along the east campus road'],
  ['w-nd-east', 'r-mid-east', 'Continue south to the mid-east road junction'],
  ['r-mid-east', 'w-entrep-stalls', 'Walk south past Entrep Stalls'],
  ['w-entrep-stalls', 'w-salceda-east', 'Continue south along the east road beside Salceda Bldg'],
  ['w-salceda-east', 'w-plaza-ne', 'Continue south to the south plaza walkway'],
  ['w-plaza-ne', 'w-plaza-e-curve', 'Follow the east campus road curve south'],
  ['w-plaza-e-curve', 'r-south-east-curve', 'Follow the curved southeast plaza road'],
  ['r-south-east-curve', 'r-south-east-bend', 'Continue around the southeast plaza curve'],
  ['r-south-east-bend', 'r-south-plaza-s', 'Reach the south road below the plaza'],

  // South Horizontal Road & Semicircle Plaza Arc
  ['r-south-west', 'r-south-center', 'Walk along the south campus road'],
  ['r-south-center', 'w-south-avr', 'Walk along the south campus road past AVR'],
  ['w-south-avr', 'r-south-plaza-s', 'Continue along the south road below the plaza'],
  ['r-south-plaza-s', 'plaza-arc-w-bot', 'Follow the curved plaza path north-west'],
  ['plaza-arc-w-bot', 'plaza-arc-w-sw', 'Follow the curved plaza path'],
  ['plaza-arc-w-sw', 'plaza-arc-w-mid', 'Walk north beside the green semicircle plaza'],
  ['plaza-arc-w-mid', 'plaza-mid', 'Reach the south plaza horizontal walkway'],

  // South Plaza Upper Walkways
  ['w-avr-north', 'plaza-nw', 'Turn east onto the south plaza north walkway'],
  ['plaza-nw', 'plaza-curve', 'Follow the plaza walkway curve'],
  ['plaza-curve', 'plaza-mid', 'Continue onto the south plaza walkway'],
  ['plaza-mid', 'plaza-salceda-s', 'Walk east in front of Salceda Building'],
  ['plaza-salceda-s', 'w-plaza-ne', 'Continue east to the east campus road'],

  // CSD Courtyard & Admin Walkways
  ['w-gym-csd-mid', 'n-csd', 'Enter the Computer Studies Department (CSD) north entrance'],
  ['n-csd', 'csd-court-n', 'Walk into the CSD courtyard'],
  ['csd-court-n', 'csd-court-nw', 'Follow the CSD courtyard walkway west'],
  ['csd-court-nw', 'csd-court-sw', 'Follow the CSD courtyard walkway south'],
  ['csd-court-n', 'csd-court-ne', 'Follow the CSD courtyard walkway east'],
  ['csd-court-ne', 'csd-court-se', 'Follow the CSD courtyard walkway south'],
  ['w-csd-west', 'csd-court-sw', 'Walk along the paved path between CSD and Admin Bldg'],
  ['csd-court-sw', 'csd-court-se', 'Walk along the paved path between CSD and Admin Bldg'],
  ['csd-court-se', 'n-elevated-sidewalk', 'Continue to Central Avenue at the Elevated Sidewalk'],
  ['n-elevated-sidewalk', 'w-salceda-mid-w', 'Cross Central Avenue toward Salceda west corridor'],

  ['w-admin-west', 'n-admin', 'Follow the south Admin walkway to the Administration Building'],
  ['n-admin', 'w-admin-east', 'Continue along the Admin south walkway to Central Avenue'],

  // Nursing Department Inner Courtyard Loop
  ['nd-court-nw', 'nd-court-ne', 'Walk along the Nursing Dept north courtyard path'],
  ['nd-court-ne', 'nd-court-e', 'Walk along the Nursing Dept east courtyard path'],
  ['nd-court-e', 'nd-court-e-bot', 'Walk along the Nursing Dept east courtyard path'],
  ['nd-court-e-bot', 'nd-court-se', 'Turn toward the Nursing Dept south courtyard exit'],
  ['nd-court-se', 'nd-court-sw', 'Walk along the Nursing Dept south courtyard path'],
  ['nd-court-sw', 'nd-court-nw', 'Walk along the Nursing Dept west courtyard path'],

  ['nd-court-e', 'n-nd-east', 'Pass through the Nursing Dept east entrance'],
  ['n-nd-east', 'w-nd-east', 'Step out to the east campus road'],
  ['nd-court-se', 'n-nd-south', 'Pass through the Nursing Dept south entrance'],
  ['n-nd-south', 'w-nd-south', 'Step out to the middle campus road'],

  // Salceda Corridors & Courtyard
  ['w-salceda-nw', 'n-salceda-nw', 'Enter Salceda Building northwest corridor'],
  ['n-salceda-nw', 'w-salceda-mid-w', 'Walk along the Salceda west corridor'],
  ['w-salceda-mid-w', 'salceda-sw', 'Continue south along the Salceda west corridor'],
  ['w-salceda-ne', 'n-salceda-ne', 'Enter Salceda Building northeast corridor'],
  ['n-salceda-ne', 'salceda-mid-e', 'Walk along the Salceda east corridor'],
  ['salceda-mid-e', 'salceda-se', 'Continue south along the Salceda east corridor'],
  ['salceda-mid-e', 'n-salceda-east', 'Exit via the Salceda east entrance'],
  ['n-salceda-east', 'w-salceda-east', 'Step out to the east campus road'],
  ['salceda-sw', 'n-salceda-south', 'Walk across the Salceda south corridor'],
  ['n-salceda-south', 'salceda-se', 'Walk across the Salceda south corridor'],
  ['n-salceda-south', 'plaza-salceda-s', 'Step onto the south plaza walkway'],

  // Building & Facility Access Spurs (Yellow Markers & Connected Pavilions)
  ['w-entrep-bldg', 'n-entrep-bldg', 'Enter Entrepreneurship Building'],
  ['w-dormstel', 'n-dormstel', 'Enter Dormstel'],
  ['w-gym-ftl', 'n-gym-east', 'Take the east walkway to the Gymnasium'],
  ['w-gym-csd-mid', 'n-gym-south', 'Take the south walkway to the Gymnasium'],
  ['w-gym-ftl', 'j-ftl', 'Walk east toward Food Technology Laboratories'],
  ['j-ftl', 'n-ftl', 'Arrive at Food Technology Laboratories (FTL)'],
  ['w-canteen', 'n-canteen', 'Step onto the Canteen entrance'],
  ['w-student-services', 'n-student-services', 'Walk onto the Center for Student Services path'],
  ['w-lounge-west', 'n-lounge', 'Step onto the Lounge entrance on the right side of Admin Bldg'],
  ['w-entrep-stalls', 'n-entrep-stalls', 'Step over to Entrep Stalls'],
  ['w-tech', 'n-tech', 'Step onto Technology Building entrance'],
  ['w-pdmo', 'n-pdmo', 'Step onto Physical Development Mgmt. Office'],
  ['w-rdepo', 'n-rdepo', 'Step onto R&D Extension Production Office'],
  ['w-auto', 'n-automotive', 'Step onto Automotive Building entrance'],
  ['w-registrar', 'n-registrar', 'Step onto Registrar entrance'],
  ['w-south-avr', 'n-avr', 'Walk north onto the Audio Visual Room (AVR) courtyard path'],
  ['n-avr', 'avr-court-arc', 'Follow the AVR courtyard walkway north-east'],
  ['avr-court-arc', 'plaza-curve', 'Connect onto the south plaza walkway'],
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

function runAStarSinglePair(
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
    steps.push(`${dir} (~${segMeters} m) along mapped pedestrian path toward ${to.label}.`);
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

/**
 * Computes the shortest valid walking route over the mapped pedestrian graph.
 * Accepts single node IDs or arrays of entrance node IDs for multi-entrance buildings,
 * automatically selecting the entrance pair yielding the shortest valid connected route.
 * Returns null if either side has no connected entrance or no valid path exists.
 */
export function findShortestWalkingRoute(
  startNodeIds: string | string[],
  endNodeIds: string | string[]
): WalkingRouteResult | null {
  const starts = (Array.isArray(startNodeIds) ? startNodeIds : [startNodeIds]).filter(
    (id) => Boolean(id && WALKING_NODES[id])
  );
  const ends = (Array.isArray(endNodeIds) ? endNodeIds : [endNodeIds]).filter(
    (id) => Boolean(id && WALKING_NODES[id])
  );

  if (starts.length === 0 || ends.length === 0) {
    return null;
  }

  // Same building/entrance check: if start and end share an access node, user is already there
  for (const s of starts) {
    if (ends.includes(s)) {
      return runAStarSinglePair(s, s);
    }
  }

  let best: WalkingRouteResult | null = null;
  for (const s of starts) {
    for (const e of ends) {
      const candidate = runAStarSinglePair(s, e);
      if (candidate && (!best || candidate.totalPixels < best.totalPixels)) {
        best = candidate;
      }
    }
  }

  return best;
}
