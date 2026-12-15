import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ScheduleTimeline from './ScheduleTimeline.jsx'
import { countStatuses, dayKey, NOT_MARKED } from '../utils/attendance.js'
import { activeShifts, dutyRows, fmtDutyDate, fmtStationTime } from '../utils/stationTime.js'

// Today's batches. Every row carries its duty date (last night's for an overnight batch that has
// not ended yet), and the timeline counts, crew summary and links all use that same date.
export default function HomeDutySchedule({ schedules, attendance, now }) {
  const [selectedId, setSelectedId] = useState('')
  const today = dayKey(now)
  const rows = dutyRows(schedules, now)
  const running = activeShifts(schedules, now)
  const selected = rows.find((row) => row.shift.id === selectedId)
    ?? rows.find((row) => running.some((entry) => entry.shift.id === row.shift.id && entry.date === row.date))
    ?? rows[0]
  // ScheduleTimeline counts crew from { id, shiftId } entries; give it each row's own roster.
  const crewEntries = rows.flatMap((row) => row.crew.map((id) => ({ id, shiftId: row.shift.id })))
  const counts = selected ? countStatuses(attendance, selected.date, selected.crew.map((id) => ({ id }))) : null
  const sinceYesterday = (row) => row.date !== today

  return (
    <section className="card home-panel" aria-labelledby="home-schedule">
      <header className="home-panel__head">
        <h2 id="home-schedule">Today's shifts</h2>
        <span className="home-note">
          Now {fmtStationTime(now)}
          {running.length > 0 && ' · ' + running.map(({ shift, date }) => shift.name + (date !== today ? ' (from last night)' : '')).join(' and ') + ' on shift'}
        </span>
        <Link className="home-link" to="/admin/schedule">Full schedule <ArrowRight size={14} aria-hidden="true" /></Link>
      </header>
      {selected ? (
        <>
          <ScheduleTimeline shifts={rows.map((row) => row.shift)} personnel={crewEntries} now={now} onSelect={setSelectedId} selectedId={selected.shift.id} />
          <div className="home-crew">
            <div aria-live="polite">
              <strong>{selected.shift.name}</strong>
              {sinceYesterday(selected) && <span>{fmtDutyDate(selected.date)} duty</span>}
              <span><b>{selected.crew.length}</b> personnel</span>
              <span><b>{counts['on-duty']}</b> on duty</span>
              <span><b>{counts[NOT_MARKED]}</b> not marked</span>
              <span><b>{counts.absent}</b> absent</span>
              <span><b>{counts.awol}</b> AWOL</span>
            </div>
            <Link className="btn btn--ghost" to={'/admin/attendance?date=' + selected.date + '&batch=' + encodeURIComponent(selected.shift.id)}>Take roll call</Link>
            <Link className="home-link" to={'/admin/schedule?date=' + selected.date + '&shift=' + encodeURIComponent(selected.shift.id)}>View shift <ArrowRight size={13} aria-hidden="true" /></Link>
          </div>
        </>
      ) : <p className="home-empty">No duty schedule for today.</p>}
    </section>
  )
}
