import type { BuildingFloorPlan, BuildingId } from '../types/campus';

/**
 * Switchable First Floor & Second Floor structural frameworks for the
 * 4 confirmed two-floor buildings:
 *  - Administration Building
 *  - Computer Studies Department
 *  - Salceda Building
 *  - Technology Building
 *
 * IMPORTANT: Room region slots are independent clickable geometric regions
 * prepared for future room labels, schedules, and faculty locations.
 * No room names, room numbers, or schedules are fabricated here.
 */
export const FLOOR_PLANS: Partial<Record<BuildingId, BuildingFloorPlan>> = {
  'administration-building': {
    buildingId: 'administration-building',
    buildingName: 'Administration Building',
    viewBox: '0 0 460 190',
    footprintOutlinePath: 'M 20 25 L 440 25 L 440 165 L 20 165 Z',
    floors: {
      1: {
        floor: 1,
        label: 'First Floor',
        circulationNote:
          'First Floor schematic frame aligned with Administration Building rectangular footprint. Prepared for verified room layout.',
        roomSlots: [
          {
            id: 'admin-1f-slot-a',
            buildingId: 'administration-building',
            floor: 1,
            slotCode: '1F Region A',
            svgPath: 'M 28 33 L 158 33 L 158 100 L 28 100 Z',
            labelPoint: { x: 93, y: 67 },
            status: 'awaiting-room-data',
          },
          {
            id: 'admin-1f-slot-b',
            buildingId: 'administration-building',
            floor: 1,
            slotCode: '1F Region B',
            svgPath: 'M 166 33 L 294 33 L 294 100 L 166 100 Z',
            labelPoint: { x: 230, y: 67 },
            status: 'awaiting-room-data',
          },
          {
            id: 'admin-1f-slot-c',
            buildingId: 'administration-building',
            floor: 1,
            slotCode: '1F Region C',
            svgPath: 'M 302 33 L 432 33 L 432 100 L 302 100 Z',
            labelPoint: { x: 367, y: 67 },
            status: 'awaiting-room-data',
          },
          {
            id: 'admin-1f-slot-d',
            buildingId: 'administration-building',
            floor: 1,
            slotCode: '1F Region D',
            svgPath: 'M 28 118 L 224 118 L 224 157 L 28 157 Z',
            labelPoint: { x: 126, y: 138 },
            status: 'awaiting-room-data',
          },
          {
            id: 'admin-1f-slot-e',
            buildingId: 'administration-building',
            floor: 1,
            slotCode: '1F Region E',
            svgPath: 'M 236 118 L 432 118 L 432 157 L 236 157 Z',
            labelPoint: { x: 334, y: 138 },
            status: 'awaiting-room-data',
          },
        ],
      },
      2: {
        floor: 2,
        label: 'Second Floor',
        circulationNote:
          'Second Floor schematic frame aligned with Administration Building rectangular footprint. Prepared for verified room layout.',
        roomSlots: [
          {
            id: 'admin-2f-slot-a',
            buildingId: 'administration-building',
            floor: 2,
            slotCode: '2F Region A',
            svgPath: 'M 28 33 L 162 33 L 162 157 L 28 157 Z',
            labelPoint: { x: 95, y: 95 },
            status: 'awaiting-room-data',
          },
          {
            id: 'admin-2f-slot-b',
            buildingId: 'administration-building',
            floor: 2,
            slotCode: '2F Region B',
            svgPath: 'M 172 33 L 288 33 L 288 102 L 172 102 Z',
            labelPoint: { x: 230, y: 68 },
            status: 'awaiting-room-data',
          },
          {
            id: 'admin-2f-slot-c',
            buildingId: 'administration-building',
            floor: 2,
            slotCode: '2F Region C',
            svgPath: 'M 298 33 L 432 33 L 432 157 L 298 157 Z',
            labelPoint: { x: 365, y: 95 },
            status: 'awaiting-room-data',
          },
        ],
      },
    },
  },

  'computer-studies-department': {
    buildingId: 'computer-studies-department',
    buildingName: 'Computer Studies Department',
    viewBox: '0 0 440 340',
    footprintOutlinePath:
      'M 140 20 L 300 20 L 300 45 L 410 45 L 410 315 L 305 315 L 305 190 L 135 190 L 135 315 L 30 315 L 30 45 L 140 45 Z',
    courtyardPath: 'M 145 200 L 295 200 L 295 315 L 145 315 Z',
    floors: {
      1: {
        floor: 1,
        label: 'First Floor',
        circulationNote:
          'First Floor schematic frame matching the Computer Studies Department U-wing footprint and central courtyard.',
        roomSlots: [
          {
            id: 'csd-1f-west-1',
            buildingId: 'computer-studies-department',
            floor: 1,
            slotCode: '1F West Wing A',
            svgPath: 'M 38 54 L 127 54 L 127 175 L 38 175 Z',
            labelPoint: { x: 82, y: 115 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-1f-west-2',
            buildingId: 'computer-studies-department',
            floor: 1,
            slotCode: '1F West Wing B',
            svgPath: 'M 38 184 L 127 184 L 127 306 L 38 306 Z',
            labelPoint: { x: 82, y: 245 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-1f-north',
            buildingId: 'computer-studies-department',
            floor: 1,
            slotCode: '1F North Wing',
            svgPath: 'M 136 54 L 304 54 L 304 175 L 136 175 Z',
            labelPoint: { x: 220, y: 115 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-1f-east-1',
            buildingId: 'computer-studies-department',
            floor: 1,
            slotCode: '1F East Wing A',
            svgPath: 'M 313 54 L 402 54 L 402 175 L 313 175 Z',
            labelPoint: { x: 357, y: 115 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-1f-east-2',
            buildingId: 'computer-studies-department',
            floor: 1,
            slotCode: '1F East Wing B',
            svgPath: 'M 313 184 L 402 184 L 402 306 L 313 306 Z',
            labelPoint: { x: 357, y: 245 },
            status: 'awaiting-room-data',
          },
        ],
      },
      2: {
        floor: 2,
        label: 'Second Floor',
        circulationNote:
          'Second Floor schematic frame matching the Computer Studies Department U-wing footprint and central courtyard.',
        roomSlots: [
          {
            id: 'csd-2f-west-1',
            buildingId: 'computer-studies-department',
            floor: 2,
            slotCode: '2F West Wing A',
            svgPath: 'M 38 54 L 127 54 L 127 175 L 38 175 Z',
            labelPoint: { x: 82, y: 115 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-2f-west-2',
            buildingId: 'computer-studies-department',
            floor: 2,
            slotCode: '2F West Wing B',
            svgPath: 'M 38 184 L 127 184 L 127 306 L 38 306 Z',
            labelPoint: { x: 82, y: 245 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-2f-north',
            buildingId: 'computer-studies-department',
            floor: 2,
            slotCode: '2F North Wing',
            svgPath: 'M 136 54 L 304 54 L 304 175 L 136 175 Z',
            labelPoint: { x: 220, y: 115 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-2f-east-1',
            buildingId: 'computer-studies-department',
            floor: 2,
            slotCode: '2F East Wing A',
            svgPath: 'M 313 54 L 402 54 L 402 175 L 313 175 Z',
            labelPoint: { x: 357, y: 115 },
            status: 'awaiting-room-data',
          },
          {
            id: 'csd-2f-east-2',
            buildingId: 'computer-studies-department',
            floor: 2,
            slotCode: '2F East Wing B',
            svgPath: 'M 313 184 L 402 184 L 402 306 L 313 306 Z',
            labelPoint: { x: 357, y: 245 },
            status: 'awaiting-room-data',
          },
        ],
      },
    },
  },

  'salceda-building': {
    buildingId: 'salceda-building',
    buildingName: 'Salceda Building',
    viewBox: '0 0 380 420',
    footprintOutlinePath:
      'M 35 20 L 130 20 L 130 300 L 250 300 L 250 20 L 345 20 L 345 395 L 35 395 Z',
    courtyardPath: 'M 140 20 L 240 20 L 240 290 L 140 290 Z',
    floors: {
      1: {
        floor: 1,
        label: 'First Floor',
        circulationNote:
          'First Floor schematic frame matching Salceda Building U-shaped West, East, and South wings.',
        roomSlots: [
          {
            id: 'sal-1f-west-north',
            buildingId: 'salceda-building',
            floor: 1,
            slotCode: '1F West Wing (North)',
            svgPath: 'M 43 28 L 122 28 L 122 155 L 43 155 Z',
            labelPoint: { x: 82, y: 91 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-1f-west-south',
            buildingId: 'salceda-building',
            floor: 1,
            slotCode: '1F West Wing (South)',
            svgPath: 'M 43 165 L 122 165 L 122 300 L 43 300 Z',
            labelPoint: { x: 82, y: 232 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-1f-south',
            buildingId: 'salceda-building',
            floor: 1,
            slotCode: '1F South Wing',
            svgPath: 'M 43 310 L 337 310 L 337 386 L 43 386 Z',
            labelPoint: { x: 190, y: 348 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-1f-east-north',
            buildingId: 'salceda-building',
            floor: 1,
            slotCode: '1F East Wing (North)',
            svgPath: 'M 258 28 L 337 28 L 337 155 L 258 155 Z',
            labelPoint: { x: 297, y: 91 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-1f-east-south',
            buildingId: 'salceda-building',
            floor: 1,
            slotCode: '1F East Wing (South)',
            svgPath: 'M 258 165 L 337 165 L 337 300 L 258 300 Z',
            labelPoint: { x: 297, y: 232 },
            status: 'awaiting-room-data',
          },
        ],
      },
      2: {
        floor: 2,
        label: 'Second Floor',
        circulationNote:
          'Second Floor schematic frame matching Salceda Building U-shaped West, East, and South wings.',
        roomSlots: [
          {
            id: 'sal-2f-west-north',
            buildingId: 'salceda-building',
            floor: 2,
            slotCode: '2F West Wing (North)',
            svgPath: 'M 43 28 L 122 28 L 122 155 L 43 155 Z',
            labelPoint: { x: 82, y: 91 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-2f-west-south',
            buildingId: 'salceda-building',
            floor: 2,
            slotCode: '2F West Wing (South)',
            svgPath: 'M 43 165 L 122 165 L 122 300 L 43 300 Z',
            labelPoint: { x: 82, y: 232 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-2f-south',
            buildingId: 'salceda-building',
            floor: 2,
            slotCode: '2F South Wing',
            svgPath: 'M 43 310 L 337 310 L 337 386 L 43 386 Z',
            labelPoint: { x: 190, y: 348 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-2f-east-north',
            buildingId: 'salceda-building',
            floor: 2,
            slotCode: '2F East Wing (North)',
            svgPath: 'M 258 28 L 337 28 L 337 155 L 258 155 Z',
            labelPoint: { x: 297, y: 91 },
            status: 'awaiting-room-data',
          },
          {
            id: 'sal-2f-east-south',
            buildingId: 'salceda-building',
            floor: 2,
            slotCode: '2F East Wing (South)',
            svgPath: 'M 258 165 L 337 165 L 337 300 L 258 300 Z',
            labelPoint: { x: 297, y: 232 },
            status: 'awaiting-room-data',
          },
        ],
      },
    },
  },

  'technology-building': {
    buildingId: 'technology-building',
    buildingName: 'Technology Building',
    viewBox: '0 0 240 420',
    footprintOutlinePath: 'M 40 20 L 200 20 L 200 400 L 40 400 Z',
    floors: {
      1: {
        floor: 1,
        label: 'First Floor',
        circulationNote:
          'First Floor schematic frame aligned with Technology Building elongated footprint.',
        roomSlots: [
          {
            id: 'tech-1f-north',
            buildingId: 'technology-building',
            floor: 1,
            slotCode: '1F North Zone',
            svgPath: 'M 48 28 L 192 28 L 192 145 L 48 145 Z',
            labelPoint: { x: 120, y: 86 },
            status: 'awaiting-room-data',
          },
          {
            id: 'tech-1f-center',
            buildingId: 'technology-building',
            floor: 1,
            slotCode: '1F Central Zone',
            svgPath: 'M 48 155 L 192 155 L 192 265 L 48 265 Z',
            labelPoint: { x: 120, y: 210 },
            status: 'awaiting-room-data',
          },
          {
            id: 'tech-1f-south',
            buildingId: 'technology-building',
            floor: 1,
            slotCode: '1F South Zone',
            svgPath: 'M 48 275 L 192 275 L 192 392 L 48 392 Z',
            labelPoint: { x: 120, y: 334 },
            status: 'awaiting-room-data',
          },
        ],
      },
      2: {
        floor: 2,
        label: 'Second Floor',
        circulationNote:
          'Second Floor schematic frame aligned with Technology Building elongated footprint.',
        roomSlots: [
          {
            id: 'tech-2f-north',
            buildingId: 'technology-building',
            floor: 2,
            slotCode: '2F North Zone',
            svgPath: 'M 48 28 L 192 28 L 192 145 L 48 145 Z',
            labelPoint: { x: 120, y: 86 },
            status: 'awaiting-room-data',
          },
          {
            id: 'tech-2f-center',
            buildingId: 'technology-building',
            floor: 2,
            slotCode: '2F Central Zone',
            svgPath: 'M 48 155 L 192 155 L 192 265 L 48 265 Z',
            labelPoint: { x: 120, y: 210 },
            status: 'awaiting-room-data',
          },
          {
            id: 'tech-2f-south',
            buildingId: 'technology-building',
            floor: 2,
            slotCode: '2F South Zone',
            svgPath: 'M 48 275 L 192 275 L 192 392 L 48 392 Z',
            labelPoint: { x: 120, y: 334 },
            status: 'awaiting-room-data',
          },
        ],
      },
    },
  },
};
