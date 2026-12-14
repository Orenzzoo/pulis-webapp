// Pure row mappers for PCR daily activity reports and activities.

export function pcrCode(pcrNo) {
  return `PCR-${String(pcrNo ?? 0).padStart(4, '0')}`
}

export function mapPcrActivityRow(row) {
  return {
    time: row.activity_time ?? '',
    type: row.type ?? '',
    topic: row.topic ?? '',
    venue: row.venue ?? '',
    participants: row.participants ?? '',
    personnel: Array.isArray(row.personnel) ? row.personnel : [],
    details: row.details ?? '',
  }
}

export function mapPcrReportRow(row) {
  const activities = [...(row.activities ?? [])]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map(mapPcrActivityRow)

  return {
    id: row.pcr_no != null ? pcrCode(row.pcr_no) : row.id,
    dbId: row.id,
    date: row.report_date ?? '',
    preparedBy: row.prepared_by ?? '',
    notedBy: row.noted_by ?? '',
    submittedAt: row.submitted_at ?? '',
    activities,
  }
}

export function mapPcrReports(rows) {
  return (rows ?? [])
    .map(mapPcrReportRow)
    .sort((a, b) => b.date.localeCompare(a.date) || b.submittedAt.localeCompare(a.submittedAt))
}
