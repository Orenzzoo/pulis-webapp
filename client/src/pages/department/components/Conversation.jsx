import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, Download, FileText, Paperclip } from 'lucide-react'
import Composer from './Composer.jsx'
import DeptAvatar from '../../../components/DeptAvatar.jsx'
import ImageViewer from './ImageViewer.jsx'
import { fmtDay, fmtTime } from '../../../utils/date.js'
import { DOC_STATUS, fmtSize } from '../../../utils/documents.js'
import { groupByDay, isImage, isSeen } from '../../../utils/messages.js'

// A photo inside the bubble; tapping it opens the full-size viewer.
function Photo({ image, onView }) {
  return (
    <button type="button" className="photo" onClick={() => onView(image)} aria-label={`Open photo ${image.name}`}>
      <img src={image.url} alt={image.name} />
    </button>
  )
}

function Attachment({ item, documents, typeLabel, onView }) {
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
  if (doc.file && isImage(doc.file)) {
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
  // Mock documents have no file yet; real ones open through the secure download route later.
  return doc.file
    ? <a className="attachment" href={doc.file.url} target="_blank" rel="noreferrer">{body}</a>
    : <span className="attachment">{body}</span>
}

// One chat thread: incoming bubbles on the left with the department's avatar and the sender's
// name, ours on the right with ✓ (sent) or ✓✓ in blue (seen by the other department).
export default function Conversation({ dept, mine, thread, documents, attachable, typeLabel, onSend, onBack }) {
  const endRef = useRef(null)
  const [viewing, setViewing] = useState(null)
  const messages = thread?.messages
  const days = useMemo(() => groupByDay(messages ?? []), [messages])

  // Keep the newest message in view when the thread opens and after each send.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages?.length])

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
      </header>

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
              return (
                <div key={m.id} className={`msg ${own ? 'msg--out' : 'msg--in'} ${m.showMeta ? 'is-first' : ''}`}>
                  {!own && (m.showMeta ? <DeptAvatar dept={m.from} size={32} /> : <span className="msg__spacer" />)}
                  <div className="msg__bubble">
                    {!own && m.showMeta && <p className="msg__sender">{m.sender}</p>}
                    {m.attachments.map((a, i) => (
                      <Attachment key={i} item={a} documents={documents} typeLabel={typeLabel} onView={setViewing} />
                    ))}
                    {m.body && <p className="msg__text">{m.body}</p>}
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

      <Composer dept={dept} attachable={attachable} typeLabel={typeLabel} onSend={onSend} />
      {viewing && <ImageViewer image={viewing} onClose={() => setViewing(null)} />}
    </section>
  )
}
