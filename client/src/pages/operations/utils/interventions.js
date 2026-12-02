// Helpers for police intervention reports, including the text posted to the group chat.
import { todayInput } from '../../../utils/date.js'

export function isOngoing(item) {
  return !item.endAt
}

export function sectorLabel(item) {
  return `Sector ${item.sector}${item.subSector ?? ''}`
}

const longDate = (iso) =>
  new Date(iso).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })

// "01:10 PM", the way the group chat writes it
const clock = (iso) =>
  new Date(iso).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', hour12: true })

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

// "2026-11-23" + "13:10" -> ISO
export function toIso(date, time) {
  return new Date(`${date}T${time}`).toISOString()
}

export function nowTimeInput() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// ---------- Report form ----------

export function blankForm(commander) {
  return {
    date: todayInput(),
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

// range: 'out' (still out), 'today', 'week' (Monday to today) or 'all'
export function inRange(item, range) {
  if (range === 'all') return true
  if (range === 'out') return isOngoing(item)
  const start = new Date(item.startAt)
  const now = new Date()
  if (range === 'today') return isOngoing(item) || start.toDateString() === now.toDateString()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  return isOngoing(item) || start >= monday
}
