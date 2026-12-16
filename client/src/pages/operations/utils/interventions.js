// Helpers for police intervention reports, including the text posted to the group chat.
import { MANILA_TZ, manilaDayKey, manilaInputToIso, manilaTimeInput, manilaWeekStartKey } from './manilaTime.js'

export function isOngoing(item) {
  return !item.endAt
}

export function sectorLabel(item) {
  return `Sector ${item.sector}${item.subSector ?? ''}`
}

const longDate = (iso) =>
  new Date(iso).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric', timeZone: MANILA_TZ })

// "01:10 PM", the way the group chat writes it, in station time
const clock = (iso) =>
  new Date(iso).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: MANILA_TZ })

// "2 hr 15 min" / "35 min"
export function fmtDuration(fromIso, toIso = new Date().toISOString()) {
  const mins = Math.max(0, Math.round((new Date(toIso) - new Date(fromIso)) / 60000))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (!h) return `${m} min`
  return m ? `${h} hr ${m} min` : `${h} hr`
}

// The standard paragraph the stations write; used until someone edits it.
export function defaultInformation(item) {
  return (
    `Please be informed that at about ${clock(item.startAt)} of ${longDate(item.startAt)}, ` +
    `personnel of this station led by ${item.teamLeader || '…'}, under the supervision of ` +
    `${item.commander || '…'}, conducted the above-mentioned activity within AOR, this city. ` +
    'This activity aims to intensify police intervention and to preempt any incidents within AOR.'
  )
}

function header(item, station) {
  return [(item.commander || '').toUpperCase(), station.unit, '', sectorLabel(item).toUpperCase(), '', item.activity, item.location]
}

function team(item) {
  return [item.dutyGroup, ...item.patrollers].filter(Boolean)
}

function footer(station) {
  return ['For info and reference.', '', ...station.hashtags]
}

// Log-in post: sent when the team heads out.
export function loginMessage(item, station) {
  return [
    ...header(item, station),
    '',
    item.information || defaultInformation(item),
    '',
    ...team(item),
    ...(item.mobile ? ['', 'Onboard', item.mobile] : []),
    '',
    ...footer(station),
  ].join('\n')
}

// Log-out post: sent when the team is back.
export function logoutMessage(item, station) {
  return [
    ...header(item, station),
    '',
    `Please be informed that at about ${clock(item.endAt)} of ${longDate(item.endAt)}, the above-mentioned ` +
      `personnel concluded the activity (${fmtDuration(item.startAt, item.endAt)}).`,
    ...(item.remarks ? ['', `Remarks: ${item.remarks}`] : []),
    '',
    ...team(item),
    '',
    ...footer(station),
  ].join('\n')
}

export function matchesInterventionSearch(item, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [item.id, item.activity, item.location, item.teamLeader, item.dutyGroup, item.mobile, ...item.patrollers]
    .some((field) => field?.toLowerCase().includes(q))
}

// "2026-11-23" + "13:10", typed in station time -> ISO
export function toIso(date, time) {
  return manilaInputToIso(date, time)
}

export function nowTimeInput() {
  return manilaTimeInput()
}

// ---------- Report form ----------

export function blankForm(commander) {
  return {
    date: manilaDayKey(),
    time: nowTimeInput(),
    sector: '',
    subSector: '',
    activity: '',
    otherActivity: '',
    location: '',
    commander,
    teamLeader: '',
    dutyGroup: '',
    patrollers: [],
    mobile: '',
    information: '',
  }
}

// Form state -> report fields, as they will be saved and printed.
export function formToReport(f) {
  return {
    startAt: f.date && f.time ? toIso(f.date, f.time) : new Date().toISOString(),
    sector: f.sector,
    subSector: f.subSector.trim().toUpperCase(),
    activity: f.activity === 'Other' ? f.otherActivity.trim() : f.activity,
    location: f.location.trim(),
    commander: f.commander.trim(),
    teamLeader: f.teamLeader.trim(),
    dutyGroup: f.dutyGroup.trim(),
    patrollers: f.patrollers,
    mobile: f.mobile.trim(),
    information: f.information.trim(),
  }
}

export function validateForm(f) {
  return {
    date: !f.date && 'Required',
    time: !f.time && 'Required',
    sector: !f.sector && 'Pick a sector',
    activity: (!f.activity && 'Pick an activity') || (f.activity === 'Other' && !f.otherActivity.trim() && 'Describe the activity'),
    location: !f.location.trim() && 'Required',
    commander: !f.commander.trim() && 'Required',
    teamLeader: !f.teamLeader.trim() && 'Required',
    patrollers: !f.patrollers.length && 'Add at least one patroller',
  }
}

// range: 'out' (still out), 'today', 'week' (Monday to today) or 'all'. Days are station days,
// so the lists roll over at midnight in Manila. 'today' also keeps a team that went out
// yesterday and came back today.
export function inRange(item, range, now = new Date()) {
  if (range === 'all' || isOngoing(item)) return true
  if (range === 'out') return false
  const start = manilaDayKey(item.startAt)
  const end = manilaDayKey(item.endAt)
  if (range === 'today') {
    const today = manilaDayKey(now)
    return start === today || end === today
  }
  const monday = manilaWeekStartKey(now)
  return start >= monday || end >= monday
}
