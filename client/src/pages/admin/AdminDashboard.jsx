import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronUp } from 'lucide-react'
import DocList from './components/DocList.jsx'
import ScheduleTimeline from './components/ScheduleTimeline.jsx'
import ShiftModal from './components/ShiftModal.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { fmtHour } from './utils/time.js'
import { fmtAgo, fmtDue, isOverdue } from './utils/date.js'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { shifts, personnel, requests, documents, issues, saveShift: storeShift } = useAdminStore()
  const [expanded, setExpanded] = useState(false)
  const [openShiftId, setOpenShiftId] = useState(null)

  const count = (status) => personnel.filter((p) => p.status === status).length
  const stats = [
    { label: 'Active Personnel', value: personnel.length, tone: 'blue' },
    { label: 'On Duty', value: count('on-duty'), tone: 'ok' },
    { label: 'Absent', value: count('absent'), tone: 'info' },
    { label: 'AWOL', value: count('awol'), tone: 'danger' },
  ]

  const openShift = shifts.find((s) => s.id === openShiftId)

  // Open requests, soonest due first; urgent wins a tie.
  const upcoming = requests
    .filter((r) => r.status === 'pending' || r.status === 'in_progress')
    .sort((a, b) => new Date(a.due) - new Date(b.due) || b.urgent - a.urgent)
  const recentUploads = [...documents].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  function saveShift(change) {
    storeShift(change)
    setOpenShiftId(null)
  }

  return (
    <>
      <main className={`admin__grid ${expanded ? 'is-expanded' : ''}`}>
        <DocList
          className="area-requests"
          title="Upcoming Request"
          items={upcoming}
          limit={6}
          moreTo="/admin/requests"
          empty="No open requests."
          onSelect={(r) => navigate(`/admin/requests?id=${r.id}`)}
          renderMeta={(r) => `${r.department} · ${fmtDue(r.due)}`}
          renderTag={(r) =>
            isOverdue(r) ? (
              <span className="tag tag--urgent">Overdue</span>
            ) : (
              r.urgent && <span className="tag tag--incident">Urgent</span>
            )
          }
        />

        <section className="panel panel--light area-monitor">
          <div className="monitor">
            <div className="monitor__stats">
              <button className="panel__title panel__title--btn" onClick={() => setExpanded((v) => !v)}>
                Daily Admin Monitoring
                {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {stats.map((s) => (
                <div key={s.label} className={`stat stat--${s.tone}`}>
                  <span className="stat__value">{s.value}</span>
                  <span className="stat__label">{s.label}</span>
                </div>
              ))}

              {expanded && (
                <ul className="legend">
                  {shifts.map((s) => {
                    const crew = personnel.filter((p) => p.shiftId === s.id)
                    return (
                      <li key={s.id}>
                        <button onClick={() => setOpenShiftId(s.id)}>
                          <i style={{ background: s.color }} />
                          <span>
                            <strong>{s.name}</strong>
                            <small>{fmtHour(s.start)}–{fmtHour(s.end)}</small>
                          </span>
                          <em>{crew.length}</em>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div className="monitor__schedule">
              <h3 className="panel__title">Personnel Schedule</h3>
              <ScheduleTimeline
                shifts={shifts}
                personnel={personnel}
                expanded={expanded}
                onSelect={setOpenShiftId}
              />
              <button className="btn btn--primary monitor__edit" onClick={() => setExpanded((v) => !v)}>
                {expanded ? 'DONE' : 'EDIT SCHEDULE'}
              </button>
            </div>
          </div>
        </section>

        {!expanded && (
          <>
            <DocList
              className="area-issues"
              title="Personnel Issues"
              items={issues}
              limit={3}
              renderMeta={(i) => `Filed ${i.filed}`}
              renderTag={(i) => <span className={`tag tag--${i.type.toLowerCase()}`}>{i.type}</span>}
            />
            <DocList
              className="area-uploads"
              title="Recent Uploads"
              items={recentUploads}
              limit={4}
              renderMeta={(d) => `${d.department} · ${fmtAgo(d.createdAt)}`}
            />
          </>
        )}
      </main>

      {openShift && (
        <ShiftModal
          key={openShift.id}
          shift={openShift}
          shifts={shifts}
          personnel={personnel}
          onSave={saveShift}
          onClose={() => setOpenShiftId(null)}
        />
      )}
    </>
  )
}
