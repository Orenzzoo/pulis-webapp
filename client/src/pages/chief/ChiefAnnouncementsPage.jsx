import { useState } from 'react'
import { CheckCircle2, Megaphone } from 'lucide-react'
import AnnouncementForm from './components/AnnouncementForm.jsx'
import { useAnnouncements } from '../../announcements/useAnnouncements.js'
import { useRecords } from '../../records/useRecords.js'
import { audienceLabel, PRIORITY, readStatus } from '../../utils/announcements.js'
import { fmtWhen } from '../../utils/date.js'
import '../../styles/announcements.css'

// Chief of Police: write announcements for all or chosen departments, and see who has read them.
export default function ChiefAnnouncementsPage() {
  const { announcements, post } = useAnnouncements()
  const { departments } = useRecords()
  const [justSent, setJustSent] = useState(null)

  const sent = [...announcements].sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt))

  async function send(fields) {
    const a = await post(fields)
    if (a?.id) setJustSent(a.id)
  }

  return (
    <main className="announce">
      <header className="page-head">
        <div>
          <h1>Announcements</h1>
          <p>Send a notice to every department or only the ones that need it. You'll see who has read it.</p>
        </div>
      </header>

      <div className="announce__grid">
        <AnnouncementForm departments={departments} onPost={send} />

        <section className="announce__list" aria-label="Sent announcements">
          <h2 className="announce__heading">Sent <span>{sent.length}</span></h2>
          {sent.length === 0 ? (
            <div className="card announce__empty">
              <Megaphone size={28} />
              <p>No announcements sent yet.</p>
            </div>
          ) : sent.map((a) => {
            const { read, unread } = readStatus(a, departments)
            const total = read.length + unread.length
            return (
              <article key={a.id} className={`card anncard ${a.id === justSent ? 'is-new' : ''}`}>
                <header className="anncard__head">
                  <div>
                    <p className="anncard__meta">
                      {a.priority === 'urgent' && <span className="tag tag--danger">{PRIORITY.urgent}</span>}
                      To {audienceLabel(a, departments)} · {fmtWhen(a.postedAt)}
                    </p>
                    <h3>{a.title}</h3>
                  </div>
                  {a.id === justSent && (
                    <span className="anncard__sent"><CheckCircle2 size={15} /> Sent</span>
                  )}
                </header>
                <p className="anncard__body">{a.body}</p>
                <div className="anncard__receipts">
                  <div className="anncard__meter" role="img" aria-label={`Read by ${read.length} of ${total}`}>
                    <span style={{ width: `${(read.length / Math.max(total, 1)) * 100}%` }} />
                  </div>
                  <p>
                    <strong>Read by {read.length} of {total}</strong>
                    {unread.length > 0 && <> · Not yet: {unread.map((d) => d.replace(/ Dept$/, '')).join(', ')}</>}
                  </p>
                </div>
              </article>
            )
          })}
        </section>
      </div>
    </main>
  )
}
