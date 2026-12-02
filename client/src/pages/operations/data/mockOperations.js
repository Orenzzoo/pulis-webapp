// Placeholder data for the Operations role. Names are made up: never copy real ones from the group chat.

// Suggestions for the name fields. Replaced by the personnel API later.
export const ROSTER = [
  'PLtCol Juan Dela Cruz', 'PCpt Ramon Soriano', 'PCpt Ana Tolentino', 'PLt Mark Villanueva',
  'PLt Liza Aguilar', 'PLt Jose Mercado', 'PSSg Paolo Castillo', 'PCpl Grace Torres',
  'PCpl Camille Cruz', 'Pat Carlo Mendoza', 'Pat Andres Pascual', 'Pat Paolo Lim', 'Pat Joy Rivera',
  'Pat Miguel Salazar', 'Pat Rhea Gonzales', 'Pat Kristine Flores', 'Pat Mark Del Rosario',
]

// Starting list; more can be added from the report form.
// Still to confirm with the station: the real sector list and activity types.
export const SECTORS = ['1', '2', '3', '4', '5', '6']

export const ACTIVITIES = [
  'Mobile patrolling',
  'Foot patrolling',
  'Checkpoint',
  'Police visibility',
  'Response to incident',
  'Other',
]

// ISO timestamp `days` from today at hh:mm (for older reports).
function at(days, hour, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

// ISO timestamp `minutes` before now, so "ongoing" reports always started in the past.
function ago(minutes) {
  return new Date(Date.now() - minutes * 60000).toISOString()
}

const COMMANDER = 'PLtCol Juan Dela Cruz'

export const INTERVENTIONS = [
  {
    id: 'INT-0148', startAt: ago(35), endAt: null, sector: '3', subSector: 'B',
    activity: 'Mobile patrolling', location: 'Brgy. Muzon East to Muzon West',
    commander: COMMANDER, teamLeader: 'PLt Mark Villanueva', dutyGroup: 'Duty M3 B',
    patrollers: ['Pat Carlo Mendoza', 'Pat Andres Pascual'], mobile: 'MPU 111',
  },
  {
    id: 'INT-0147', startAt: ago(110), endAt: null, sector: '1', subSector: '',
    activity: 'Checkpoint', location: 'Brgy. Tungkong Mangga, along Quirino Hi-way',
    commander: COMMANDER, teamLeader: 'PCpt Ramon Soriano', dutyGroup: 'Duty M1 A',
    patrollers: ['PCpl Grace Torres', 'Pat Paolo Lim', 'Pat Joy Rivera'], mobile: 'MPU 104',
  },
  {
    id: 'INT-0146', startAt: ago(300), endAt: ago(135), sector: '5', subSector: 'A',
    activity: 'Foot patrolling', location: 'Brgy. Gaya-Gaya public market area',
    commander: COMMANDER, teamLeader: 'PLt Liza Aguilar', dutyGroup: 'Duty F5 A',
    patrollers: ['Pat Miguel Salazar', 'Pat Rhea Gonzales'], mobile: '',
    remarks: 'No untoward incident. Area peaceful and orderly.',
  },
  {
    id: 'INT-0145', startAt: ago(420), endAt: ago(300), sector: '2', subSector: '',
    activity: 'Police visibility', location: 'Brgy. Sapang Palay Proper, school zone',
    commander: COMMANDER, teamLeader: 'PLt Jose Mercado', dutyGroup: 'Duty V2',
    patrollers: ['PCpl Camille Cruz', 'Pat Kristine Flores'], mobile: 'MPU 102',
    remarks: 'Assisted students crossing during school entry. No incident.',
  },
  {
    id: 'INT-0144', startAt: at(-1, 20, 0), endAt: at(-1, 23, 15), sector: '4', subSector: 'B',
    activity: 'Response to incident', location: 'Brgy. Kaypian, Phase 2',
    commander: COMMANDER, teamLeader: 'PCpt Ana Tolentino', dutyGroup: 'Duty R4 B',
    patrollers: ['PSSg Paolo Castillo', 'Pat Mark Del Rosario'], mobile: 'MPU 109',
    remarks: 'Responded to a noise complaint. Parties advised; settled at barangay level.',
  },
  {
    id: 'INT-0143', startAt: at(-1, 14, 0), endAt: at(-1, 17, 30), sector: '6', subSector: '',
    activity: 'Mobile patrolling', location: 'Brgy. Citrus to Brgy. San Manuel',
    commander: COMMANDER, teamLeader: 'PLt Mark Villanueva', dutyGroup: 'Duty M6',
    patrollers: ['Pat Carlo Mendoza', 'Pat Joy Rivera'], mobile: 'MPU 111',
    remarks: 'No untoward incident.',
  },
  {
    id: 'INT-0142', startAt: at(-2, 21, 0), endAt: at(-2, 23, 30), sector: '3', subSector: 'A',
    activity: 'Checkpoint', location: 'Brgy. Muzon, Quirino Hi-way corner Muzon Road',
    commander: COMMANDER, teamLeader: 'PCpt Ramon Soriano', dutyGroup: 'Duty C3 A',
    patrollers: ['PCpl Grace Torres', 'Pat Andres Pascual'], mobile: 'MPU 104',
    remarks: '12 motorists checked; 2 cited for no helmet.',
  },
  {
    id: 'INT-0141', startAt: at(-3, 8, 0), endAt: at(-3, 11, 0), sector: '2', subSector: '',
    activity: 'Foot patrolling', location: 'Brgy. Sapang Palay public market',
    commander: COMMANDER, teamLeader: 'PLt Liza Aguilar', dutyGroup: 'Duty F2',
    patrollers: ['Pat Miguel Salazar', 'Pat Kristine Flores'], mobile: '',
    remarks: 'No untoward incident.',
  },
  {
    id: 'INT-0140', startAt: at(-5, 16, 30), endAt: at(-5, 19, 0), sector: '5', subSector: 'B',
    activity: 'Police visibility', location: 'Brgy. Gaya-Gaya church grounds',
    commander: COMMANDER, teamLeader: 'PLt Jose Mercado', dutyGroup: 'Duty V5 B',
    patrollers: ['PCpl Camille Cruz', 'Pat Rhea Gonzales'], mobile: 'MPU 102',
    remarks: 'Crowd control during evening mass. No incident.',
  },
  {
    id: 'INT-0139', startAt: at(-8, 22, 0), endAt: at(-7, 2, 0), sector: '1', subSector: '',
    activity: 'Mobile patrolling', location: 'Brgy. Tungkong Mangga to Brgy. Graceville',
    commander: COMMANDER, teamLeader: 'PCpt Ana Tolentino', dutyGroup: 'Duty M1 B',
    patrollers: ['PSSg Paolo Castillo', 'Pat Mark Del Rosario'], mobile: 'MPU 109',
    remarks: 'No untoward incident.',
  },
].map((i) => ({
  remarks: '',
  information: '',
  loggedBy: 'Ops Staff',
  ...i,
}))
