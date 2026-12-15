import { supabase } from '../lib/supabase.js'
import { friendlyError } from '../records/mapRows.js'
import { mapDefaultShifts, mapPersonnelRows, mapSchedules, serializeDaysForRpc } from './mapSchedule.js'

// Reads and writes for Duty Schedules on Supabase.
// All writes go through Operations-only RPCs in supabase/migrations/013_schedules_live.sql.

const PERSONNEL_SELECT = `
  id, badge_no, rank, first_name, last_name, unit, is_active,
  department:departments(name),
  batch:batches(code)`

const SCHEDULE_SELECT = `
  id, sched_no, title, start_date, end_date, updated_by_name, created_at, updated_at,
  updater:profiles!duty_schedules_updated_by_fkey(rank, first_name, last_name),
  shifts:duty_schedule_shifts(code, name, start_hour, end_hour, color, position),
  assignments:duty_schedule_assignments(duty_date, shift_code, personnel_id)`

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error.message))
  return data
}

export async function loadScheduleData() {
  const [personnelRes, batchesRes, schedulesRes] = await Promise.all([
    supabase.from('personnel').select(PERSONNEL_SELECT).eq('is_active', true),
    supabase.from('batches').select('code, name, start_hour, end_hour, color'),
    supabase.from('duty_schedules').select(SCHEDULE_SELECT).order('start_date', { ascending: true }),
  ])
  const personnel = mapPersonnelRows(check(personnelRes))
  const defaultShifts = mapDefaultShifts(check(batchesRes))
  const schedules = mapSchedules(check(schedulesRes), personnel)
  return { personnel, defaultShifts, schedules }
}

export async function saveDutySchedule(schedule, personnel) {
  return check(
    await supabase.rpc('save_duty_schedule', {
      p_id: schedule.dbId ?? null,
      p_title: schedule.title ?? '',
      p_start_date: schedule.start,
      p_end_date: schedule.end,
      p_shifts: (schedule.shifts ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        start: s.start,
        end: s.end,
        color: s.color,
      })),
      p_days: serializeDaysForRpc(schedule.days, personnel),
    }),
  )
}

export async function deleteDutySchedule(scheduleDbId) {
  check(
    await supabase.rpc('delete_duty_schedule', {
      p_id: scheduleDbId,
    }),
  )
}

// Debounce reloads so replacing a whole schedule's daily rows triggers one refresh, not dozens.
export function watchSchedules(onChange) {
  let timer = null
  const trigger = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      onChange()
    }, 150)
  }

  const channel = supabase
    .channel('duty-schedules')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'duty_schedules' }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'duty_schedule_shifts' }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'duty_schedule_assignments' }, trigger)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'personnel' }, trigger)
    .subscribe()

  return () => {
    if (timer) clearTimeout(timer)
    supabase.removeChannel(channel)
  }
}
