import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Megaphone } from 'lucide-react'
import { useAnnouncements } from '../../announcements/useAnnouncements.js'
import { forDept, PRIORITY } from '../../utils/announcements.js'
import { fmtWhen } from '../../utils/date.js'
import '../../styles/announcements.css'

// Announcements from the Chief of Police for this department, newest first. "Mark as read"
// is per department: once anyone here reads it, the Chief sees the department as read.
export default function AnnouncementsPage() {
  const { announcements, mine, markRead } = useAnnouncements()
  const [params] = useSearchParams()
  const [markingId, setMarkingId] = useState(null)
  const list = forDept(announcements, mine)
  const focus = params.get('id')
  const unread = list.filter((a) => !a.readBy[mine]).length

  async function handleMarkRead(id) {
    setMarkingId(id)
    try {
      await markRead(id)
    } finally {
      setMarkingId((cur) => (cur === id ? null : cur))
    }
  }

  return (
    <main className="announce announce--narrow">
      <header className="page-head">
        <div>
          <h1>Announcements</h1>
          <p>
            From the Chief of Police to {mine}.{' '}
            {unread > 0 ? `${unread} new.` : 'You are all caught up.'}
          </p>
        </div>
      </header>

      {list.length === 0 ? (
        <div className="card announce__empty">
          <Megaphone size={28} />
          <p>No announcements yet.</p>
        </div>
      ) : (
        <section className="announce__list" aria-label="Announcements">
          {list.map((a) => {
            const read = a.readBy[mine]
            return (
              <article key={a.id} className={`card anncard ${read ? '' : 'is-unread'} ${a.id === focus ? 'is-focus' : ''}`}>
                <header className="anncard__head">
                  <div>
                    <p className="anncard__meta">
                      {!read && <span className="tag tag--info">New</span>}
                      {a.priority === 'urgent' && <span className="tag tag--danger">{PRIORITY.urgent}</span>}
                      {a.postedBy} · {fmtWhen(a.postedAt)}
                      {a.audience === 'all' ? ' · All departments' : ''}
                    </p>
                    <h3>{a.title}</h3>
                  </div>
                </header>
                <p className="anncard__body">{a.body}</p>
                <footer className="anncard__foot">
                  {read ? (
                    <span className="anncard__read"><Check size={15} /> Read by {read.by} · {fmtWhen(read.at)}</span>
                  ) : (
                    <button
                      className="btn btn--primary btn--sm"
                      disabled={markingId === a.id}
                      onClick={() => handleMarkRead(a.id)}
                    >
                      <Check size={15} /> {markingId === a.id ? 'Marking…' : 'Mark as read'}
                    </button>
                  )}
                </footer>
              </article>
            )
          })}
        </section>
      )}
    </main>
  )
}
