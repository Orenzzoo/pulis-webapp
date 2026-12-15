import { test } from 'node:test'
import assert from 'node:assert/strict'
import { intCode, mapInterventions, mapProfileRoster, sortSectors } from '../src/pages/operations/store/mapOperations.js'

test('sortSectors orders numeric sector codes numerically and deduplicates', () => {
  assert.deepEqual(sortSectors(['10', '2', '1', '2', 'A1']), ['1', '2', '10', 'A1'])
})

test('mapProfileRoster formats active profiles and skips inactive ones', () => {
  const names = mapProfileRoster([
    { rank: 'PMSg', first_name: 'Ops', last_name: 'Staff', is_active: true },
    { rank: 'PSSg', first_name: 'Admin', last_name: 'Staff', is_active: true },
    { rank: 'Pat', first_name: 'Old', last_name: 'User', is_active: false },
  ])
  assert.deepEqual(names, ['PMSg Ops Staff', 'PSSg Admin Staff'])
})

test('mapInterventions builds INT codes, links sector names, and sorts newest first', () => {
  assert.equal(intCode(7), 'INT-0007')
  const mapped = mapInterventions([
    {
      id: 'i-1',
      int_no: 1,
      start_at: '2026-12-13T08:00:00Z',
      end_at: '2026-12-13T10:00:00Z',
      sub_sector: 'A',
      activity: 'Checkpoint',
      location: 'Quirino Hi-way',
      commander: 'PLtCol Cmdr',
      team_leader: 'PCpt Leader',
      duty_group: 'Duty 1A',
      patrollers: ['Pat One'],
      mobile: 'MPU 101',
      remarks: 'Clear',
      information: '',
      logged_by_name: 'PMSg Ops Staff',
      sector: { name: '1' },
    },
    {
      id: 'i-2',
      int_no: 2,
      start_at: '2026-12-14T08:00:00Z',
      end_at: null,
      sub_sector: '',
      activity: 'Mobile patrolling',
      location: 'Brgy. Muzon',
      commander: 'PLtCol Cmdr',
      team_leader: 'PLt Two',
      duty_group: '',
      patrollers: ['Pat Two'],
      mobile: '',
      remarks: '',
      information: '',
      logged_by_name: '',
      logger: { rank: 'PMSg', first_name: 'Ops', last_name: 'Staff' },
      sector: [{ name: '3' }],
    },
  ])
  assert.deepEqual(mapped.map((i) => i.id), ['INT-0002', 'INT-0001'])
  assert.equal(mapped[0].sector, '3')
  assert.equal(mapped[0].endAt, null)
  assert.equal(mapped[0].loggedBy, 'PMSg Ops Staff')
  assert.equal(mapped[1].sector, '1')
  assert.equal(mapped[1].remarks, 'Clear')
})
