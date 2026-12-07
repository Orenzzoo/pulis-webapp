import { Link, useLocation } from 'react-router-dom'
import { Megaphone, X } from 'lucide-react'
import { useAnnouncements } from '../announcements/useAnnouncements.js'
import { unreadFor } from '../utils/announcements.js'
import { useSession } from '../session/useSession.js'
import '../styles/announcements.css'

// A thin strip under the top bar with the newest unread announcement from the Chief, on every
// page of a department role, until someone in the department marks it read.
export default function AnnouncementBanner() {
  const { account } = useSession()
  const { announcements, mine, markRead } = useAnnouncements()
  const { pathname } = useLocation()
  const page = `${account.home}/announcements`

  const unread = unreadFor(announcements, mine)
  // The Announcements page already lists them; no strip there.
  if (unread.length === 0 || pathname === page) return null
  const latest = unread[0]
  const more = unread.length - 1

  return (
    <div className={`annbanner ${latest.priority === 'urgent' ? 'is-urgent' : ''}`} role="status">
      <div className="annbanner__inner">
        <Megaphone size={16} aria-hidden="true" />
        <span className="annbanner__text">
          {latest.priority === 'urgent' && <strong className="annbanner__tag">Urgent</strong>}
          <strong>{latest.title}</strong>
          <span className="annbanner__from"> · from the Chief{more > 0 ? ` · ${more} more` : ''}</span>
        </span>
        <Link className="annbanner__link" to={`${page}?id=${latest.id}`}>Read</Link>
        <button className="annbanner__close" onClick={() => markRead(latest.id)} aria-label="Mark as read">
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
