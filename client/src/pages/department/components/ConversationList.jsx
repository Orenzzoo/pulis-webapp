import { useState } from 'react'
import { Bell, BellOff, BellRing, Search } from 'lucide-react'
import DeptAvatar from '../../../components/DeptAvatar.jsx'
import { fmtAgo } from '../../../utils/date.js'
import { matchesDept, preview } from '../../../utils/messages.js'

// Chat list in the style staff know from Viber: round avatar, name, last message, time, unread badge.
export default function ConversationList({
  items, selected, mine, typingByDept = {}, onPick, alertsEnabled = true, notificationPermission = 'unsupported', onToggleAlerts,
}) {
  const [query, setQuery] = useState('')
  const shown = items.filter((c) => matchesDept(c.dept, query))

  const needsDesktopPrompt = alertsEnabled && notificationPermission === 'default'
  const bellTitle = !alertsEnabled
    ? 'Message alerts muted — click to turn on'
    : needsDesktopPrompt
      ? 'Allow desktop notifications'
      : notificationPermission === 'granted'
        ? 'Desktop & sound alerts on — click to mute'
        : 'Sound & in-app alerts on — click to mute'

  return (
    <nav className="convlist" aria-label="Conversations">
      <div className="convlist__top">
        <div className="convlist__head">
          <h2>Chats</h2>
          {onToggleAlerts && (
            <button
              type="button"
              className={`convlist__bell ${alertsEnabled ? 'is-on' : ''} ${needsDesktopPrompt ? 'is-prompt' : ''}`}
              onClick={onToggleAlerts}
              aria-label={bellTitle}
              aria-pressed={alertsEnabled}
              title={bellTitle}
            >
              {!alertsEnabled ? <BellOff size={18} /> : needsDesktopPrompt ? <BellRing size={18} /> : <Bell size={18} />}
            </button>
          )}
        </div>
        <label className="convlist__search">
          <Search size={16} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search departments" />
        </label>
      </div>

      <ul>
        {shown.map(({ dept, last, unread }) => (
          <li key={dept}>
            <button
              type="button"
              className={`convlist__item ${dept === selected ? 'is-selected' : ''} ${unread ? 'is-unread' : ''}`}
              onClick={() => onPick(dept)}
              aria-current={dept === selected ? 'true' : undefined}
            >
              <DeptAvatar dept={dept} size={48} />
              <span className="convlist__text">
                <span className="convlist__line">
                  <strong>{dept}</strong>
                  {last && <small>{fmtAgo(last.at)}</small>}
                </span>
                <span className="convlist__line">
                  {typingByDept[dept] ? (
                    <span className="convlist__preview is-typing">Typing…</span>
                  ) : (
                    <span className="convlist__preview">{last ? preview(last, mine) : 'Tap to start a chat'}</span>
                  )}
                  {unread > 0 && <span className="convlist__badge" aria-label={`${unread} unread`}>{unread}</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="convlist__none">No department matches.</li>}
      </ul>
    </nav>
  )
}
