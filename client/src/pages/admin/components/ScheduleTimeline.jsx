// 24h Gantt: one row per batch, hours across. Overnight batches (e.g. 10PM–6AM)
// are drawn as two segments. A vertical line marks the current time.
// The chart scrolls sideways; batch labels stay pinned on the left.
import { useEffect, useRef } from 'react'
import { fmtHour } from '../utils/time.js'
import { fmtStationTime, stationHour } from '../utils/stationTime.js'

function segments(start, end) {
  return start < end ? [[start, end]] : [[start, 24], [0, end]]
}

const pct = (h) => `${(h / 24) * 100}%`

const TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24]

// `now` comes from the page (useNow) so the red line moves while the page stays open.
// Without `onSelect` the chart is read-only (the Chief's overview).
export default function ScheduleTimeline({ shifts, personnel, now = new Date(), onSelect, selectedId }) {
  // Station (Manila) time, so the line sits right in a browser set to another time zone.
  const nowHour = stationHour(now)
  const scrollRef = useRef(null)

  // Bring the current time into view when the chart opens.
  useEffect(() => {
    const el = scrollRef.current
    const line = el?.querySelector('.gantt__now')
    if (!el || !line) return
    // centre it in the visible track, i.e. the part not covered by the pinned labels
    const labels = el.querySelector('.gantt__label')?.offsetWidth ?? 0
    el.scrollLeft = line.offsetLeft - labels - (el.clientWidth - labels) / 2
  }, [])

  return (
    <div className="gantt-scroll" ref={scrollRef}>
    <div className="gantt">
      <div className="gantt__row gantt__row--axis" aria-hidden="true">
        <span />
        <div className="gantt__track">
          {TICKS.map((h) => (
            <span key={h} className="gantt__tick" style={{ left: pct(h) }}>
              {fmtHour(h)}
            </span>
          ))}
        </div>
      </div>

      {shifts.map((shift) => {
        const crew = personnel.filter((p) => p.shiftId === shift.id)
        const segs = segments(shift.start, shift.end)
        // label the longest piece of an overnight shift
        const main = segs.reduce((best, seg, i) => (seg[1] - seg[0] > segs[best][1] - segs[best][0] ? i : best), 0)
        const label = `${shift.name} · ${fmtHour(shift.start)}–${fmtHour(shift.end)} · ${crew.length} personnel`

        return (
          <div key={shift.id} className="gantt__row" style={{ '--shift': shift.color }}>
            <button className="gantt__label" onClick={() => onSelect?.(shift.id)} disabled={!onSelect} title={label}
              aria-pressed={selectedId === undefined ? undefined : selectedId === shift.id}>
              <i />
              <span>
                <strong>{shift.name}</strong>
                <small>{fmtHour(shift.start)} – {fmtHour(shift.end)} · {crew.length}</small>
              </span>
            </button>
            <div className="gantt__track">
              {TICKS.map((h) => (
                <span key={h} className="gantt__grid" style={{ left: pct(h) }} />
              ))}
              {segs.map(([s, e], i) => (
                <button
                  key={i}
                  className="gantt__bar"
                  style={{ left: pct(s), width: pct(e - s) }}
                  onClick={() => onSelect?.(shift.id)}
                  disabled={!onSelect}
                  title={label}
                  aria-label={label}
                  aria-pressed={selectedId === undefined ? undefined : selectedId === shift.id}
                >
                  {i === main && (
                    <span>
                      <strong>{crew.length}</strong>
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )
      })}

      <span className="gantt__now" style={{ '--now': nowHour / 24 }} title={`Now · ${fmtStationTime(now)}`} />
    </div>
    </div>
  )
}
