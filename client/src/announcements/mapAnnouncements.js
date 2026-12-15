// Turns rows from Supabase into the announcement objects the Chief and department pages render.

export function annCode(annNo) {
  return `ANN-${String(annNo ?? 0).padStart(4, '0')}`
}

function profileName(profile) {
  const row = Array.isArray(profile) ? profile[0] : profile
  if (!row) return ''
  return [row.rank, row.first_name, row.last_name].filter(Boolean).join(' ').trim()
}

export function mapAnnouncementRow(row) {
  const audiences = (row.audiences ?? [])
    .map((entry) => entry.department?.name)
    .filter(Boolean)

  const readBy = {}
  for (const r of row.reads ?? []) {
    const dept = r.department?.name
    if (!dept) continue
    readBy[dept] = {
      at: r.read_at,
      by: r.read_by_name || profileName(r.reader) || 'Staff',
    }
  }

  return {
    id: row.ann_no != null ? annCode(row.ann_no) : row.id,
    dbId: row.id,
    title: row.title ?? '',
    body: row.body ?? '',
    priority: row.priority === 'urgent' ? 'urgent' : 'normal',
    audience: row.audience_all ? 'all' : audiences,
    postedBy: row.posted_by_name || profileName(row.poster) || 'Chief of Police',
    postedAt: row.posted_at,
    readBy,
  }
}

export function mapAnnouncements(rows) {
  return (rows ?? [])
    .map(mapAnnouncementRow)
    .sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt))
}
