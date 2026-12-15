import { supabase } from '../../../lib/supabase.js'
import { friendlyError } from '../../../records/mapRows.js'
import { toDbStatus } from './mapAttendance.js'

// Reads and writes for Admin Attendance and Personnel Issues on Supabase.
// All writes go through Admin-only RPCs in supabase/migrations/014_attendance_issues_live.sql.

const DAILY_STATUS_SELECT = `
  personnel_id, date, status, note, marked_by_name, marked_at,
  marker:profiles!daily_status_updated_by_fkey(rank, first_name, last_name)`

const ISSUES_SELECT = 'id, issue_no, type, title, status, filed_at'

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error.message))
  return data
}

export async function loadLiveAttendanceAndIssues() {
  const [statusRes, issuesRes] = await Promise.all([
    supabase.from('daily_status').select(DAILY_STATUS_SELECT),
    supabase.from('personnel_issues').select(ISSUES_SELECT).eq('status', 'open'),
  ])
  return {
    statusRows: check(statusRes) ?? [],
    issueRows: check(issuesRes) ?? [],
  }
}

export async function markLiveAttendance({ date, personnelDbId, status, note }) {
  check(
    await supabase.rpc('mark_attendance', {
      p_date: date,
      p_personnel_id: personnelDbId,
      p_status: status != null ? toDbStatus(status) : null,
      p_note: note !== undefined ? note : null,
    }),
  )
}

export async function markAllLiveOnDuty({ date, personnelDbIds }) {
  return check(
    await supabase.rpc('mark_all_on_duty', {
      p_date: date,
      p_personnel_ids: personnelDbIds,
    }),
  )
}

// Debounce reloads so bulk roll-call updates trigger a single refresh.
export function watchAttendanceAndIssues(onChange) {
  let timer = null
  const trigger = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      onChange()
    }, 150)
  }

  const channel = supabase
    .channel('admin-attendance-issues')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_status' }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'personnel_issues' }, trigger)
    .subscribe()

  return () => {
    if (timer) clearTimeout(timer)
    supabase.removeChannel(channel)
  }
}
