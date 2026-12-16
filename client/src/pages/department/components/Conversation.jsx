import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, ChevronDown, ChevronUp, Download, FileText, Paperclip, Search, X } from 'lucide-react'
import Composer from './Composer.jsx'
import DeptAvatar from '../../../components/DeptAvatar.jsx'
import ImageViewer from './ImageViewer.jsx'
import { fmtDay, fmtTime } from '../../../utils/date.js'
import { DOC_STATUS, fmtSize } from '../../../utils/documents.js'
import { formatTypingLabel, groupByDay, isImage, isSeen, searchMessages, splitHighlight } from '../../../utils/messages.js'

function HighlightedText({ text, query }) {
  if (!query) return text
  return splitHighlight(text, query).map((part, i) =>
    part.match ? <mark key={i} className="msg__mark">{part.text}</mark> : part.text,
  )
}

// A photo inside the bubble; tapping it opens the full-size viewer.
function Photo({ image, onView }) {
  return (
    <button type="button" className="photo" onClick={() => onView(image)} aria-label={`Open photo ${image.name}`}>
      <img src={image.url} alt={image.name} />
    </button>
  )
}

function Attachment({ item, documents, typeLabel, onView }) {
  if (item.kind === 'file' && !item.url) {
    return (
      <span className="attachment is-missing">
        <span className="attachment__icon"><Paperclip size={18} /></span>
        <span className="attachment__text">
          <strong>{item.name || 'Attachment'}</strong>
          <small>File link unavailable</small>
        </span>
      </span>
    )
  }
  if (item.kind === 'file' && isImage(item)) return <Photo image={item} onView={onView} />
  if (item.kind === 'file') {
    return (
      <a className="attachment" href={item.url} download={item.name}>
        <span className="attachment__icon"><Paperclip size={18} /></span>
        <span className="attachment__text">
          <strong>{item.name}</strong>
          <small>{fmtSize(item.size)}</small>
        </span>
        <Download size={16} className="attachment__action" />
      </a>
    )
  }
  const doc = documents.find((d) => d.id === item.documentId)
  if (!doc) return <span className="attachment is-missing">{item.documentId ?? 'This document'} is no longer available</span>
  // A PULIS document that is a photo shows the picture with its title underneath.
  if (doc.file?.url && isImage(doc.file)) {
    return (
      <span className="photo-doc">
        <Photo image={{ ...doc.file, name: doc.title }} onView={onView} />
        <small>{doc.refNo || doc.id} · {typeLabel(doc.type)} · {DOC_STATUS[doc.status]}</small>
      </span>
    )
  }
  const body = (
    <>
      <span className="attachment__icon"><FileText size={18} /></span>
      <span className="attachment__text">
        <strong>{doc.title}</strong>
        <small>{doc.refNo || doc.id} · {typeLabel(doc.type)} · {DOC_STATUS[doc.status]}</small>
      </span>
    </>
  )
  // Mock documents have no file yet; live files with a missing signed URL stay non-clickable.
  return doc.file?.url
    ? <a className="attachment" href={doc.file.url} target="_blank" rel="noreferrer">{body}</a>
    : <span className="attachment">{body}</span>
}

// One chat thread: incoming bubbles on the left with the department's avatar and the sender's
// name, ours on the right with ✓ (sent) or ✓✓ in blue (seen by the other department).
export default function Conversation({
  dept, mine, thread, documents, attachable, typeLabel, typingSender = '', onTyping, onSend, onBack,
}) {
  const endRef = useRef(null)
  const searchInputRef = useRef(null)
  const msgRefs = useRef(new Map())
  const [viewing, setViewing] = useState(null)
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const messages = thread?.messages
  const days = useMemo(() => groupByDay(messages ?? []), [messages])

  const trimmedQuery = searching ? query.trim() : ''
  const matches = useMemo(
    () => (trimmedQuery ? searchMessages(messages ?? [], trimmedQuery, documents) : []),
    [messages, trimmedQuery, documents],
  )
  const matchSet = useMemo(() => new Set(matches), [matches])
  // Cursor 0 starts at the newest match; stepping up moves older, stepping down moves newer.
  const activeIndex = matches.length ? ((matches.length - 1 - (cursor % matches.length)) + matches.length) % matches.length : -1
  const activeId = activeIndex >= 0 ? matches[activeIndex] : null

  // Keep the newest message in view when the thread opens and after each send, unless searching.
  useEffect(() => {
    if (!trimmedQuery) endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages?.length, trimmedQuery])

  // Focus the search field when opened.
  useEffect(() => {
    if (searching) searchInputRef.current?.focus()
  }, [searching])

  // Scroll the active search match into view.
  useEffect(() => {
    if (activeId) msgRefs.current.get(activeId)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [activeId])

  function openSearch() {
    setSearching(true)
    setTimeout(() => searchInputRef.current?.focus(), 0)
  }

  function closeSearch() {
    setSearching(false)
    setQuery('')
    setCursor(0)
  }

  function stepOlder() {
    if (matches.length > 1) setCursor((c) => (c + 1) % matches.length)
  }

  function stepNewer() {
    if (matches.length > 1) setCursor((c) => (c - 1 + matches.length) % matches.length)
  }

  function onSearchKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      closeSearch()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (e.shiftKey) stepNewer()
      else stepOlder()
    }
  }

  return (
    <section className="thread" aria-label={`Chat with ${dept}`}>
      <header className="thread__head">
        <button className="thread__back" onClick={onBack} aria-label="Back to chats">
          <ArrowLeft size={20} />
        </button>
        <DeptAvatar dept={dept} size={40} />
        <div className="thread__title">
          <h2>{dept}</h2>
          <small>Everyone in {dept} and {mine}</small>
        </div>
        <div className="thread__actions">
          <button
            type="button"
            className={`thread__iconbtn ${searching ? 'is-active' : ''}`}
            onClick={searching ? closeSearch : openSearch}
            aria-label={searching ? 'Close chat search' : 'Search in chat'}
            aria-pressed={searching}
            title="Search in chat"
          >
            <Search size={18} />
          </button>
        </div>
      </header>

      {searching && (
        <div className="thread__search" role="search" aria-label={`Search messages with ${dept}`}>
          <Search size={15} className="thread__search-icon" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setCursor(0) }}
            onKeyDown={onSearchKeyDown}
            placeholder="Search in chat…"
            aria-label="Search in chat"
          />
          {trimmedQuery && (
            <span className="thread__search-count" aria-live="polite">
              {matches.length ? `${activeIndex + 1} of ${matches.length}` : 'No matches'}
            </span>
          )}
          <button type="button" className="thread__search-btn" onClick={stepOlder} disabled={matches.length < 2} aria-label="Older match" title="Older match">
            <ChevronUp size={16} />
          </button>
          <button type="button" className="thread__search-btn" onClick={stepNewer} disabled={matches.length < 2} aria-label="Newer match" title="Newer match">
            <ChevronDown size={16} />
          </button>
          <button type="button" className="thread__search-btn" onClick={closeSearch} aria-label="Close search" title="Close">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="thread__body">
        {days.length === 0 && (
          <div className="thread__empty">
            <DeptAvatar dept={dept} size={64} />
            <strong>Start a chat with {dept}</strong>
            <p>Send a note, or tap + to attach a document they need.</p>
          </div>
        )}
        {days.map(({ day, at, items }) => (
          <div key={day} className="thread__day">
            <p className="thread__date"><span>{fmtDay(at)}</span></p>
            {items.map((m) => {
              const own = m.from === mine
              const seen = own && isSeen(m, thread, dept)
              const isMatch = matchSet.has(m.id)
              const isActive = m.id === activeId
              return (
                <div
                  key={m.id}
                  ref={(el) => {
                    if (el) msgRefs.current.set(m.id, el)
                    else msgRefs.current.delete(m.id)
                  }}
                  className={`msg ${own ? 'msg--out' : 'msg--in'} ${m.showMeta ? 'is-first' : ''} ${isMatch ? 'is-search-match' : ''} ${isActive ? 'is-search-active' : ''}`}
                >
                  {!own && (m.showMeta ? <DeptAvatar dept={m.from} size={32} /> : <span className="msg__spacer" />)}
                  <div className="msg__bubble">
                    {!own && m.showMeta && (
                      <p className="msg__sender"><HighlightedText text={m.sender} query={trimmedQuery} /></p>
                    )}
                    {m.attachments.map((a, i) => (
                      <Attachment key={i} item={a} documents={documents} typeLabel={typeLabel} onView={setViewing} />
                    ))}
                    {m.body && <p className="msg__text"><HighlightedText text={m.body} query={trimmedQuery} /></p>}
                    <span className="msg__meta">
                      <time dateTime={m.at}>{fmtTime(m.at)}</time>
                      {own && (seen
                        ? <CheckCheck size={15} className="msg__tick is-seen" aria-label="Seen" />
                        : <Check size={15} className="msg__tick" aria-label="Sent" />)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {typingSender && (
        <div className="thread__typing" role="status" aria-live="polite">
          <span className="thread__dots" aria-hidden="true"><i /><i /><i /></span>
          <span>{formatTypingLabel(typingSender)}</span>
        </div>
      )}

      <Composer dept={dept} attachable={attachable} typeLabel={typeLabel} onTyping={onTyping} onSend={onSend} />
      {viewing && <ImageViewer image={viewing} onClose={() => setViewing(null)} />}
    </section>
  )
}
