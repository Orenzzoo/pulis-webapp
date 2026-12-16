import { supabase } from '../lib/supabase.js'
import { friendlyError } from '../records/mapRows.js'
import { mapAnnouncements } from './mapAnnouncements.js'

// Reads and writes for station announcements on Supabase.
// Posting and read receipts go through RPCs in supabase/migrations/011_announcements_live.sql.

const ANNOUNCEMENT_SELECT = `
  id, ann_no, title, body, priority, audience_all, posted_by_name, posted_at,
  poster:profiles!announcements_posted_by_fkey(rank, first_name, last_name),
  audiences:announcement_audiences(department:departments(name)),
  reads:announcement_reads(
    read_at, read_by_name,
    department:departments(name),
    reader:profiles!announcement_reads_read_by_fkey(rank, first_name, last_name)
  )`

function check({ data, error }) {
  if (error) throw new Error(friendlyError(error.message))
  return data
}

export async function loadAnnouncements() {
  const rows = check(
    await supabase
      .from('announcements')
      .select(ANNOUNCEMENT_SELECT)
      .order('posted_at', { ascending: false }),
  )
  return mapAnnouncements(rows)
}

export async function postAnnouncement({ title, body, priority, audience }) {
  const audienceAll = audience === 'all'
  return check(
    await supabase.rpc('post_announcement', {
      p_title: title,
      p_body: body,
      p_priority: priority,
      p_audience_all: audienceAll,
      p_departments: audienceAll ? [] : audience,
    }),
  )
}

export async function markAnnouncementRead(announcementDbId) {
  check(await supabase.rpc('mark_announcement_read', { p_announcement_id: announcementDbId }))
}

// Debounce reloads so a multi-department announcement triggers one fetch, not one per audience row.
export function watchAnnouncements(onChange) {
  let timer = null
  const trigger = () => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      onChange()
    }, 150)
  }

  const channel = supabase
    .channel('announcements')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements' }, trigger)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcement_audiences' }, trigger)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcement_reads' }, trigger)
    .subscribe()
  return () => {
    if (timer) clearTimeout(timer)
    supabase.removeChannel(channel)
  }
}
