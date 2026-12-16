import { supabase } from '../../../lib/supabase.js'
import { friendlyError } from '../../../records/mapRows.js'
import { mapProfileRoster } from '../../operations/store/mapOperations.js'
import { mapPcrReports } from './mapPcr.js'

// Reads and writes for PCR daily activity reports on Supabase.
// Submissions go through submit_pcr_report() (supabase/migrations/012_ops_pcr_live.sql),
// which inserts the report and all its activities in one transaction.

const REPORT_SELECT = `
  id, pcr_no, report_date, prepared_by, noted_by, submitted_at,
  activities:pcr_report_activities(
    position, activity_time, type, topic, venue, participants, personnel, details
  )`

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error.message))
  return data
}

export async function loadPcrData() {
  const [reportsRes, profilesRes] = await Promise.all([
    supabase
      .from('pcr_reports')
      .select(REPORT_SELECT)
      .order('report_date', { ascending: false })
      .order('submitted_at', { ascending: false }),
    supabase.from('profiles').select('rank, first_name, last_name, is_active').eq('is_active', true),
  ])
  const reports = mapPcrReports(check(reportsRes))
  const roster = mapProfileRoster(check(profilesRes))
  return { reports, roster }
}

export async function submitPcrReport(fields) {
  return check(
    await supabase.rpc('submit_pcr_report', {
      p_report_date: fields.date,
      p_prepared_by: fields.preparedBy,
      p_noted_by: fields.notedBy ?? '',
      p_activities: fields.activities ?? [],
    }),
  )
}

// Debounce reloads so a multi-activity report submission triggers one fetch, not N+1.
export function watchPcr(onChange) {
  let timer = null
  const trigger = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      onChange()
    }, 150)
  }

  const channel = supabase
    .channel('pcr')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pcr_reports' }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pcr_report_activities' }, trigger)
    .subscribe()
  return () => {
    if (timer) clearTimeout(timer)
    supabase.removeChannel(channel)
  }
}
