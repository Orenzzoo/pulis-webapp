// Pure row mappers between Supabase duty schedule tables and the ScheduleProvider UI shape.
import { daysBetween } from '../utils/schedule.js'

const one = (v) => (Array.isArray(v) ? v[0] ?? null : v ?? null)

export function schedCode(schedNo) {
  return `SCH-${String(schedNo ?? 0).padStart(3, '0')}`
}

function profileName(profile) {
  const row = one(profile)
  if (!row) return ''
  return [row.rank, row.first_name, row.last_name].filter(Boolean).join(' ').trim()
}

export function mapPersonnelRows(rows) {
  return (rows ?? [])
    .filter((row) => row && row.is_active !== false)
    .map((row) => ({
      id: row.badge_no || row.id,
      dbId: row.id,
      rank: row.rank ?? '',
      name: [row.first_name, row.last_name].filter(Boolean).join(' ').trim(),
      unit: one(row.department)?.name || row.unit || '',
      shiftId: one(row.batch)?.code ?? null,
    }))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true, sensitivity: 'base' }))
}

export function mapDefaultShifts(rows) {
  return (rows ?? [])
    .map((row) => ({
      id: row.code,
      name: row.name,
      start: row.start_hour,
      end: row.end_hour,
      color: row.color || '#1d4ed8',
    }))
    .sort((a, b) => a.start - b.start || a.name.localeCompare(b.name))
}

export function mapScheduleRow(row, uuidToDisplayId) {
  const shifts = [...(row.shifts ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((s) => ({
      id: s.code,
      name: s.name,
      start: s.start_hour,
      end: s.end_hour,
      color: s.color || '#1d4ed8',
    }))

  const shiftSet = new Set(shifts.map((s) => s.id))
  const days = {}
  if (row.start_date && row.end_date) {
    for (const date of daysBetween(row.start_date, row.end_date)) {
      days[date] = Object.fromEntries(shifts.map((s) => [s.id, []]))
    }
  }

  for (const a of row.assignments ?? []) {
    const day = days[a.duty_date]
    if (!day || !shiftSet.has(a.shift_code)) continue
    const personId = uuidToDisplayId.get(a.personnel_id)
    if (!personId) continue
    if (!day[a.shift_code].includes(personId)) {
      day[a.shift_code].push(personId)
    }
  }

  for (const day of Object.values(days)) {
    for (const crew of Object.values(day)) {
      crew.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    }
  }

  return {
    id: row.sched_no != null ? schedCode(row.sched_no) : row.id,
    dbId: row.id,
    title: row.title ?? '',
    start: row.start_date,
    end: row.end_date,
    shifts,
    days,
    updatedBy: row.updated_by_name || profileName(row.updater) || 'Ops Staff',
    updatedAt: row.updated_at ?? row.created_at,
  }
}

export function mapSchedules(rows, personnel) {
  const uuidToDisplayId = new Map((personnel ?? []).map((p) => [p.dbId, p.id]))
  return (rows ?? [])
    .map((row) => mapScheduleRow(row, uuidToDisplayId))
    .sort((a, b) => a.start.localeCompare(b.start))
}

export function serializeDaysForRpc(days, personnel) {
  const displayToUuid = new Map()
  const knownUuids = new Set()
  for (const p of personnel ?? []) {
    if (p.dbId) {
      displayToUuid.set(p.id, p.dbId)
      knownUuids.add(p.dbId)
    }
  }

  const out = {}
  for (const [date, day] of Object.entries(days ?? {})) {
    const mappedDay = {}
    for (const [shiftCode, ids] of Object.entries(day ?? {})) {
      const uuids = []
      for (const id of ids ?? []) {
        const uuid = displayToUuid.get(id) ?? (knownUuids.has(id) ? id : null)
        if (uuid && !uuids.includes(uuid)) uuids.push(uuid)
      }
      if (uuids.length > 0) mappedDay[shiftCode] = uuids
    }
    if (Object.keys(mappedDay).length > 0) out[date] = mappedDay
  }
  return out
}
