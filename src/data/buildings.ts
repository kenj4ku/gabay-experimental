import type { Building, BuildingId } from '../types/campus';

/**
 * Authoritative list of the 16 campus buildings and facilities identified
 * on the GABAY reference campus map legend.
 *
 * Strictly avoids fabricated descriptions, unverified room lists, or fake hours.
 */
export const CAMPUS_BUILDINGS: Building[] = [
  {
    id: 'administration-building',
    name: 'Administration Building',
    legendLabel: 'ADMIN BUILDG',
    searchAliases: ['admin', 'admin buildg', 'administration', 'admin building'],
    category: 'Administrative Building',
    descriptionNote:
      'Identified on the GABAY campus reference map with two floors represented in the prototype. Detailed office directory and room layouts are pending verification.',
    confirmedFloors: 2,
    floorPlanStatus: 'available-framework',
    color: '#FEBD59',
    availableFunctions: [
      'Campus map location & highlight',
      'First Floor & Second Floor plan switcher',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'audio-visual-room',
    name: 'Audio Visual Room',
    legendLabel: 'AUDIO VISUAL ROOM',
    searchAliases: ['avr', 'audio visual', 'audio visual room', 'media'],
    category: 'Media & Presentation Facility',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#30FF55',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'automotive-building',
    name: 'Automotive Building',
    legendLabel: 'AUTOMATIVE BUILDING',
    searchAliases: ['automotive', 'automative', 'automotive building', 'automative building'],
    category: 'Technical & Workshop Building',
    descriptionNote:
      'Identified on the GABAY campus reference map (labeled "AUTOMATIVE BUILDING"). Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#00BF62',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'canteen',
    name: 'Canteen',
    legendLabel: 'CANTEEN',
    searchAliases: ['canteen', 'cafeteria', 'dining', 'food'],
    category: 'Campus Dining Facility',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#FE3231',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'center-for-student-services',
    name: 'Center for Student Services',
    legendLabel: 'CENTER FOR STUDENT SERVVICES',
    searchAliases: ['css', 'student services', 'center for student services', 'servvices'],
    category: 'Student Services Facility',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#637ED9',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'computer-studies-department',
    name: 'Computer Studies Department',
    legendLabel: 'COMPUTER STUDIES DEPARTMENT',
    searchAliases: ['csd', 'cs', 'computer studies', 'computer studies department', 'com studies'],
    category: 'Academic Department',
    descriptionNote:
      'Identified on the GABAY campus reference map with two floors represented in the prototype. Interior room labels and schedules will be added once verified.',
    confirmedFloors: 2,
    floorPlanStatus: 'available-framework',
    color: '#FF65C3',
    availableFunctions: [
      'Campus map location & highlight',
      'First Floor & Second Floor plan switcher',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'dormstel',
    name: 'Dormstel',
    legendLabel: 'DORMSTEL',
    searchAliases: ['dorm', 'dormstel', 'hostel', 'lodging'],
    category: 'Residential / Lodging Facility',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#E383FF',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'food-tech-laboratories',
    name: 'Food Tech Laboratories',
    legendLabel: 'FOOD TECH LABORATORIES',
    searchAliases: ['food tech', 'food tech laboratories', 'food laboratory', 'lab'],
    category: 'Laboratory Facility',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#FE7676',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'gymnasium',
    name: 'Gymnasium',
    legendLabel: 'GYMNASIUM',
    searchAliases: ['gym', 'gymnasium', 'sports', 'court'],
    category: 'Sports & Assembly Facility',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#FF741F',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'lounge',
    name: 'Lounge',
    legendLabel: 'LOUNGE',
    searchAliases: ['lounge', 'student lounge', 'waiting area'],
    category: 'Campus Lounge Areas (3 Map Locations)',
    descriptionNote:
      'Identified across 3 matching lounge locations on the GABAY campus reference map. Floor count and interior details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#FFA9DC',
    availableFunctions: [
      'Campus map location & highlight (all 3 mapped sites)',
      'Illustrative Pedestrian walking directions',
    ],
    locationCountOnMap: 3,
  },
  {
    id: 'machine-welding-shop',
    name: 'Machine & Welding Shop Building',
    legendLabel: 'MACHINE & WELDING SHOP BLDG',
    searchAliases: ['machine shop', 'welding', 'machine and welding', 'machine & welding shop bldg'],
    category: 'Workshop & Technical Facility',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#C1DF0D',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'nursing-department',
    name: 'Nursing Department',
    legendLabel: 'NURSING DEPARTMENT',
    searchAliases: ['nursing', 'nursing department', 'nursing dept'],
    category: 'Academic Department',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#C800FF',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'registrar',
    name: 'Registrar',
    legendLabel: 'REGISTRAR',
    searchAliases: ['registrar', 'records', 'enrollment'],
    category: 'Administrative Office',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#C0FF72',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'rdepo',
    name: 'Research and Development Extension Production Office',
    legendLabel: 'RESEARCH AND DEVELOPMENT EXTENSION PRODUCTION OFFICE',
    searchAliases: ['rdepo', 'research', 'development', 'extension', 'production office'],
    category: 'Research & Extension Office',
    descriptionNote:
      'Identified on the GABAY campus reference map. Floor count and interior layout details have not yet been confirmed.',
    confirmedFloors: null,
    floorPlanStatus: 'pending-confirmation',
    color: '#004AAD',
    availableFunctions: [
      'Campus map location & highlight',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'salceda-building',
    name: 'Salceda Building',
    legendLabel: 'SALCEDA BUILDING',
    searchAliases: ['salceda', 'salceda building', 'salceda bldg'],
    category: 'Academic / Institutional Building',
    descriptionNote:
      'Identified on the GABAY campus reference map with two floors represented in the prototype. Interior room labels and schedules will be added once verified.',
    confirmedFloors: 2,
    floorPlanStatus: 'available-framework',
    color: '#38B6FF',
    availableFunctions: [
      'Campus map location & highlight',
      'First Floor & Second Floor plan switcher',
      'Illustrative Pedestrian walking directions',
    ],
  },
  {
    id: 'technology-building',
    name: 'Technology Building',
    legendLabel: 'TECHNOLOGY BLDG',
    searchAliases: ['tech', 'technology', 'technology bldg', 'technology building'],
    category: 'Academic / Technical Building',
    descriptionNote:
      'Identified on the GABAY campus reference map with two floors represented in the prototype. Interior room labels and schedules will be added once verified.',
    confirmedFloors: 2,
    floorPlanStatus: 'available-framework',
    color: '#FFDE59',
    availableFunctions: [
      'Campus map location & highlight',
      'First Floor & Second Floor plan switcher',
      'Illustrative Pedestrian walking directions',
    ],
  },
];

export const BUILDING_BY_ID: Record<BuildingId, Building> = CAMPUS_BUILDINGS.reduce(
  (acc, bldg) => {
    acc[bldg.id] = bldg;
    return acc;
  },
  {} as Record<BuildingId, Building>,
);

export const CONFIRMED_TWO_FLOOR_BUILDING_IDS: BuildingId[] = [
  'administration-building',
  'computer-studies-department',
  'salceda-building',
  'technology-building',
];
