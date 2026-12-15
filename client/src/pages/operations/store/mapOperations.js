// Pure row mappers for Operations sectors, interventions, and profile name suggestions.

export function intCode(intNo) {
  return `INT-${String(intNo ?? 0).padStart(4, '0')}`
}

function profileName(profile) {
  const row = Array.isArray(profile) ? profile[0] : profile
  if (!row) return ''
  return [row.rank, row.first_name, row.last_name].filter(Boolean).join(' ').trim()
}

export function sortSectors(names) {
  return [...new Set((names ?? []).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }),
  )
}

export function mapProfileRoster(rows) {
  const names = (rows ?? [])
    .filter((p) => p && p.is_active !== false)
    .map(profileName)
    .filter(Boolean)
  return [...new Set(names)].sort((a, b) => a.localeCompare(b))
}

export function mapInterventionRow(row) {
  const sectorObj = Array.isArray(row.sector) ? row.sector[0] : row.sector
  return {
    id: row.int_no != null ? intCode(row.int_no) : row.id,
    dbId: row.id,
    startAt: row.start_at,
    endAt: row.end_at ?? null,
    sector: sectorObj?.name ?? '',
    subSector: row.sub_sector ?? '',
    activity: row.activity ?? '',
    location: row.location ?? '',
    commander: row.commander ?? '',
    teamLeader: row.team_leader ?? '',
    dutyGroup: row.duty_group ?? '',
    patrollers: Array.isArray(row.patrollers) ? row.patrollers : [],
    mobile: row.mobile ?? '',
    remarks: row.remarks ?? '',
    information: row.information ?? '',
    loggedBy: row.logged_by_name || profileName(row.logger) || 'Ops Staff',
  }
}

export function mapInterventions(rows) {
  return (rows ?? [])
    .map(mapInterventionRow)
    .sort((a, b) => new Date(b.startAt) - new Date(a.startAt))
}
