import type { BuildingId, BuildingShapeGeometry, CampusMapBaseGeometry } from '../types/campus';

/**
 * SVG geometry translated directly from the GABAY reference campus map
 * (original coordinates shifted by -570px X, -45px Y into a 400x640 viewBox)
 * to preserve actual building positions, shapes, orientations, and roads.
 */
export const CAMPUS_BASE_GEOMETRY: CampusMapBaseGeometry = {
  viewBox: { width: 400, height: 640 },

  // Gray paved road polygons (campus perimeter, cross roads, inner courtyards, south entry)
  roadPolygons: [
    // Main campus road footprint covering perimeter and internal streets
    'M 32 21 L 360 23 L 357 88 L 352 255 L 343 485 L 285 483 L 265 615 L 247 613 L 264 481 L 31 470 Z',
    // Southern campus entrance roundabout flare
    'M 258 474 C 258 463 288 463 288 476 C 288 489 258 489 258 474 Z',
  ],

  // Dark green campus lawn blocks (matching GRASS in the legend)
  grassZones: [
    // Top-left lawn block (north of Upper Cross Road, west of Main Spine)
    'M 32 21 L 199 22 L 198 70 L 32 69 Z',
    // Top-right lawn block (north of Upper Cross Road, east of Main Spine)
    'M 219 22 L 360 23 L 359 88 L 219 81 Z',
    // Upper-center lawn block (Gymnasium block)
    'M 78 82 L 197 83 L 194 245 L 75 243 Z',
    // Upper-right lawn block (Lounge #1, Food Tech, Canteen, Nursing Dept)
    'M 214 91 L 345 97 L 340 247 L 210 245 Z',
    // Lower-center lawn block (Computer Studies Dept & Admin Building)
    'M 71 255 L 191 257 L 186 466 L 67 462 Z',
    // Lower-middle narrow block (CSS, Lounge #2, Lounge #3, Audio Visual Room)
    'M 209 257 L 254 259 L 252 405 L 236 405 L 234 471 L 204 470 Z',
    // Salceda upper courtyard lawn (between Salceda West and East wings)
    'M 277 260 L 306 261 L 304 358 L 275 357 Z',
    // Semicircular green lawn south of Salceda Building
    'M 266 437 L 321 438 C 320 478 265 478 266 437 Z',
  ],

  // Unlabeled white rectangular structure in top-left lawn (rendered faithfully without inventing a name)
  unlabeledStructures: [
    {
      id: 'unlabeled-north-west-court',
      path: 'M 52 41 L 163 42 L 163 68 L 52 67 Z',
      note: 'Unidentified structure shown on reference map (not listed in the 16 legend facilities).',
    },
  ],

  entrancePoint: {
    x: 258,
    y: 595,
    label: 'Campus Entrance (South Access Road)',
  },
};

export const BUILDING_GEOMETRIES: Record<BuildingId, BuildingShapeGeometry> = {
  'machine-welding-shop': {
    buildingId: 'machine-welding-shop',
    shortCode: 'MW',
    paths: ['M 31 72 L 61 73 L 59 144 L 30 144 Z'],
    labelPoint: { x: 45, y: 108 },
    bounds: { minX: 30, minY: 72, maxX: 61, maxY: 144 },
  },
  'technology-building': {
    buildingId: 'technology-building',
    shortCode: 'TECH',
    paths: ['M 29 157 L 63 158 L 61 243 L 28 242 Z'],
    labelPoint: { x: 46, y: 200 },
    bounds: { minX: 28, minY: 157, maxX: 63, maxY: 243 },
  },
  rdepo: {
    buildingId: 'rdepo',
    shortCode: 'RDEPO',
    paths: ['M 30 244 L 55 245 L 54 309 L 29 308 Z'],
    labelPoint: { x: 42, y: 277 },
    bounds: { minX: 29, minY: 244, maxX: 55, maxY: 309 },
  },
  'automotive-building': {
    buildingId: 'automotive-building',
    shortCode: 'AUTO',
    paths: ['M 29 316 L 59 317 L 57 386 L 34 385 L 34 378 L 28 378 Z'],
    labelPoint: { x: 44, y: 351 },
    bounds: { minX: 28, minY: 316, maxX: 59, maxY: 386 },
  },
  registrar: {
    buildingId: 'registrar',
    shortCode: 'REG',
    paths: ['M 31 387 L 57 388 L 55 470 L 30 469 Z'],
    labelPoint: { x: 44, y: 429 },
    bounds: { minX: 30, minY: 387, maxX: 57, maxY: 470 },
  },
  gymnasium: {
    buildingId: 'gymnasium',
    shortCode: 'GYM',
    paths: [
      'M 122 111 L 169 112 L 169 117 L 182 118 L 181 155 L 192 155 L 191 181 L 180 181 L 179 224 L 165 224 L 165 229 L 118 228 L 118 223 L 108 222 L 110 116 L 122 116 Z',
    ],
    labelPoint: { x: 145, y: 170 },
    bounds: { minX: 108, minY: 111, maxX: 192, maxY: 229 },
  },
  'computer-studies-department': {
    buildingId: 'computer-studies-department',
    shortCode: 'CSD',
    // Inverted U-shape facing south with stepped northern entrance and inner grass courtyard
    paths: [
      'M 115 273 L 155 273 L 155 278 L 164 278 L 164 282 L 189 283 L 188 364 L 158 364 L 158 330 L 111 330 L 111 363 L 81 362 L 82 281 L 106 281 L 106 277 L 115 277 Z',
    ],
    labelPoint: { x: 135, y: 306 },
    bounds: { minX: 81, minY: 273, maxX: 189, maxY: 364 },
  },
  'administration-building': {
    buildingId: 'administration-building',
    shortCode: 'ADMIN',
    paths: ['M 78 366 L 187 368 L 186 392 L 77 390 Z'],
    labelPoint: { x: 132, y: 379 },
    bounds: { minX: 77, minY: 366, maxX: 187, maxY: 392 },
  },
  dormstel: {
    buildingId: 'dormstel',
    shortCode: 'DORM',
    paths: [
      // Main stepped pavilion
      'M 240 31 L 257 31 L 257 29 L 315 30 L 315 39 L 334 39 L 334 65 L 315 65 L 315 61 L 284 61 L 284 72 L 267 72 L 267 60 L 240 59 Z',
      // East annex wing
      'M 336 31 L 356 32 L 355 65 L 336 64 Z',
    ],
    labelPoint: { x: 288, y: 46 },
    bounds: { minX: 240, minY: 29, maxX: 356, maxY: 72 },
  },
  'food-tech-laboratories': {
    buildingId: 'food-tech-laboratories',
    shortCode: 'FTL',
    paths: ['M 240 120 L 265 121 L 262 189 L 238 188 Z'],
    labelPoint: { x: 251, y: 155 },
    bounds: { minX: 238, minY: 120, maxX: 265, maxY: 189 },
  },
  canteen: {
    buildingId: 'canteen',
    shortCode: 'CNT',
    paths: ['M 236 191 L 262 192 L 260 248 L 234 247 Z'],
    labelPoint: { x: 248, y: 220 },
    bounds: { minX: 234, minY: 191, maxX: 262, maxY: 248 },
  },
  'nursing-department': {
    buildingId: 'nursing-department',
    shortCode: 'NURS',
    // Compound even-odd ring preserving the central gray courtyard
    paths: [
      'M 264 103 L 343 106 L 338 238 L 261 235 Z M 289 129 L 286 211 L 316 212 L 319 130 Z',
    ],
    innerCourtyardPaths: ['M 289 129 L 319 130 L 316 212 L 286 211 Z'],
    labelPoint: { x: 276, y: 171 },
    bounds: { minX: 261, minY: 103, maxX: 343, maxY: 238 },
  },
  'center-for-student-services': {
    buildingId: 'center-for-student-services',
    shortCode: 'CSS',
    paths: ['M 230 269 L 245 270 L 243 317 L 228 316 Z'],
    labelPoint: { x: 236, y: 293 },
    bounds: { minX: 228, minY: 269, maxX: 245, maxY: 317 },
  },
  lounge: {
    buildingId: 'lounge',
    shortCode: 'LNG',
    // Three matching pink lounge structures mapped on the reference campus layout
    paths: [
      // North Lounge (upper-right block, north of Food Tech)
      'M 219 97 L 237 98 L 236 114 L 218 113 Z',
      // Central Lounge (south of Center for Student Services)
      'M 231 328 L 247 329 L 246 350 L 230 349 Z',
      // Lower-Center Lounge (north of Audio Visual Room)
      'M 212 374 L 229 375 L 228 392 L 211 391 Z',
    ],
    labelPoint: { x: 228, y: 105 },
    bounds: { minX: 211, minY: 97, maxX: 247, maxY: 392 },
  },
  'audio-visual-room': {
    buildingId: 'audio-visual-room',
    shortCode: 'AVR',
    paths: ['M 209 422 L 229 423 L 227 468 L 207 467 Z'],
    labelPoint: { x: 218, y: 445 },
    bounds: { minX: 207, minY: 422, maxX: 229, maxY: 468 },
  },
  'salceda-building': {
    buildingId: 'salceda-building',
    shortCode: 'SAL',
    // U-shaped Salceda Building with west wing, east wing, south connecting base, and breezeway gaps
    paths: [
      // West upper wing
      'M 251 285 L 278 286 L 276 359 L 248 358 Z',
      // East upper wing
      'M 306 287 L 334 288 L 331 361 L 304 360 Z',
      // Lower U-shape connecting west, south, and east wings around inner plaza
      'M 248 362 L 276 363 L 275 399 L 303 400 L 304 364 L 331 365 L 328 431 L 244 428 Z',
    ],
    labelPoint: { x: 287, y: 415 },
    bounds: { minX: 244, minY: 285, maxX: 334, maxY: 431 },
  },
};

export const BUILDING_GEOMETRY_LIST: BuildingShapeGeometry[] = Object.values(BUILDING_GEOMETRIES);
