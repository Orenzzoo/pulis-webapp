import { useEffect, useState } from 'react'
import { fmtHour24, shiftSegments } from '../utils/time.js'
import '../OverviewSchedule.css'

const position = (hour) => `${(hour / 24) * 100}%`

export default function OverviewSchedule({ shifts, personnel, expanded, onToggle, onSelect }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const step = expanded ? 2 : 4
  const ticks = Array.from({ length: 24 / step + 1 }, (_, index) => index * step)
  const current = now.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  const currentPosition = position(now.getHours() + now.getMinutes() / 60)

  return (
    <section className="overview-section overview-schedule" aria-labelledby="overview-schedule-title">
      <header className="overview-section__head">
        <div>
          <h2 id="overview-schedule-title">Personnel schedule</h2>
          <p>Operations sets the schedule. Select a batch to see its crew.</p>
        </div>
        <button className="btn btn--ghost" onClick={onToggle} aria-expanded={expanded} aria-controls="overview-schedule-board">
          {expanded ? 'Less detail' : 'More detail'}
        </button>
      </header>

      <div className="overview-calendar" id="overview-schedule-board" style={{ '--schedule-now': currentPosition }}>
        <div className="overview-calendar__axis" aria-hidden="true">
          <span>Batch</span>
          <span className="overview-calendar__hours">
            {ticks.map((hour) => (
              <span key={hour} data-minor={hour % 4 !== 0 || undefined} style={{ left: position(hour) }}>
                {fmtHour24(hour)}
              </span>
            ))}
            <span className="overview-calendar__now-dot" />
          </span>
          <span>Assigned</span>
        </div>
        <ul>
          {shifts.map((shift) => {
            const crew = personnel.filter((person) => person.shiftId === shift.id)
            const onDuty = crew.filter((person) => person.status === 'on-duty').length
            const overnight = shift.end <= shift.start
            const hours = `${fmtHour24(shift.start)}–${fmtHour24(shift.end)}`
            return (
              <li key={shift.id}>
                <button className="overview-calendar__row" onClick={() => onSelect(shift.id)}>
                  <span className="overview-calendar__batch">
                    <strong>{shift.name}</strong>
                    <small>{hours}{overnight && ' · Next day'}</small>
                  </span>
                  <span className="overview-calendar__track" aria-hidden="true" style={{ '--shift': shift.color }}>
                    {ticks.map((hour) => (
                      <span className="overview-calendar__gridline" key={hour} data-minor={hour % 4 !== 0 || undefined}
                        style={{ left: position(hour) }} />
                    ))}
                    {shiftSegments(shift.start, shift.end).filter(([start, end]) => end > start).map(([start, end]) => (
                      <span
                        className="overview-calendar__bar"
                        key={start}
                        style={{ left: position(start), width: position(end - start) }}
                      />
                    ))}
                    <span className="overview-calendar__now" />
                  </span>
                  <span className="overview-calendar__crew">
                    <span>{crew.length}<span className="overview-calendar__assigned-label"> assigned</span></span>
                    {expanded && <small>{onDuty} on duty</small>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <p className="overview-calendar__legend"><span aria-hidden="true" /> Now <time dateTime={current}>{current}</time></p>
    </section>
  )
}
