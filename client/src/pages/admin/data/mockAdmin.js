// Placeholder data until the backend is ready.

export const SHIFTS = [
  { id: 'alpha', name: 'Batch Alpha', start: 6, end: 14, color: '#1d4ed8' },
  { id: 'bravo', name: 'Batch Bravo', start: 14, end: 22, color: '#d97706' },
  { id: 'charlie', name: 'Batch Charlie', start: 22, end: 6, color: '#4338ca' },
  { id: 'desk', name: 'Desk Duty', start: 8, end: 17, color: '#0f766e' },
]

const RANKS = ['PCpl', 'PSSg', 'PMSg', 'Pat', 'PSMS', 'PEMS', 'PLt', 'PCpt']
const LAST = [
  'Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Mendoza', 'Bautista', 'Villanueva', 'Ramos',
  'Aquino', 'Castillo', 'Flores', 'Navarro', 'Torres', 'Domingo', 'Gonzales', 'Lopez',
  'Mercado', 'Pascual', 'Salazar', 'Valdez', 'Aguilar', 'Cruz', 'Del Rosario', 'Manalo',
  'Soriano', 'Tolentino', 'Lim', 'Rivera',
]
const FIRST = [
  'Juan', 'Maria', 'Jose', 'Ana', 'Mark', 'Kristine', 'Paolo', 'Liza', 'Ramon', 'Grace',
  'Carlo', 'Joy', 'Miguel', 'Rhea', 'Andres', 'Camille',
]
const UNITS = ['Operations Dept', 'Inves Dept', 'TOC Dept', 'PCR Dept', 'Admin Dept', 'Logistics Dept']

// 56 personnel: 4 absent, 2 AWOL, the rest on duty (matches the mockup counts).
const SHIFT_SPLIT = [
  ['alpha', 16],
  ['bravo', 16],
  ['charlie', 14],
  ['desk', 10],
]

export const PERSONNEL = (() => {
  const list = []
  let i = 0
  for (const [shiftId, count] of SHIFT_SPLIT) {
    for (let n = 0; n < count; n++, i++) {
      let status = 'on-duty'
      if ([3, 19, 33, 47].includes(i)) status = 'absent'
      if ([11, 40].includes(i)) status = 'awol'
      list.push({
        id: `P-${String(1001 + i)}`,
        rank: RANKS[(i * 3) % RANKS.length],
        name: `${FIRST[(i * 5) % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
        unit: UNITS[i % UNITS.length],
        status,
        shiftId,
      })
    }
  }
  return list
})()

export const PERSONNEL_ISSUES = [
  { id: 'ISS-071', title: 'AWOL notice – PCpl Santos', type: 'AWOL', filed: 'Today' },
  { id: 'ISS-070', title: 'Sick leave – Pat Garcia', type: 'Leave', filed: 'Yesterday' },
  { id: 'ISS-069', title: 'Incident report – late reporting', type: 'Incident', filed: 'Nov 21' },
  { id: 'ISS-068', title: 'Uniform violation – PSSg Lopez', type: 'Admin', filed: 'Nov 20' },
]
