import { supabase } from '../../../lib/supabase.js'
import { friendlyError } from '../../../records/mapRows.js'
import { mapInterventions, mapProfileRoster, sortSectors } from './mapOperations.js'

// Reads and writes for Operations on Supabase.
// All writes go through RPCs in supabase/migrations/012_ops_pcr_live.sql.

const INTERVENTION_SELECT = `
  id, int_no, start_at, end_at, sub_sector, activity, location,
  commander, team_leader, duty_group, patrollers, mobile, remarks, information,
  logged_by_name,
  sector:ops_sectors(name),
  logger:profiles!ops_interventions_logged_by_fkey(rank, first_name, last_name)`

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error.message))
  return data
}

export async function loadOperationsData() {
  const [sectorsRes, interventionsRes, profilesRes] = await Promise.all([
    supabase.from('ops_sectors').select('name'),
    supabase.from('ops_interventions').select(INTERVENTION_SELECT).order('start_at', { ascending: false }),
    supabase.from('profiles').select('rank, first_name, last_name, is_active').eq('is_active', true),
  ])
  const sectors = sortSectors(check(sectorsRes).map((s) => s.name))
  const interventions = mapInterventions(check(interventionsRes))
  const roster = mapProfileRoster(check(profilesRes))
  return { sectors, interventions, roster }
}

export async function addOpsSector(name) {
  return check(await supabase.rpc('add_ops_sector', { p_name: name }))
}

export async function logIntervention(fields) {
  return check(
    await supabase.rpc('log_intervention', {
      p_start_at: fields.startAt,
      p_sector: fields.sector,
      p_sub_sector: fields.subSector ?? '',
      p_activity: fields.activity,
      p_location: fields.location,
      p_commander: fields.commander,
      p_team_leader: fields.teamLeader,
      p_duty_group: fields.dutyGroup ?? '',
      p_patrollers: fields.patrollers ?? [],
      p_mobile: fields.mobile ?? '',
      p_information: fields.information ?? '',
    }),
  )
}

export async function logoutIntervention(interventionDbId, endAt, remarks) {
  check(
    await supabase.rpc('logout_intervention', {
      p_intervention_id: interventionDbId,
      p_end_at: endAt,
      p_remarks: remarks ?? '',
    }),
  )
}

export function watchOperations(onChange) {
  const channel = supabase
    .channel('operations')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ops_sectors' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ops_interventions' }, onChange)
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}
