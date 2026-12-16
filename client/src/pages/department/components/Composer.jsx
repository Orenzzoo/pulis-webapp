import { useEffect, useRef, useState } from 'react'
import { FileText, Paperclip, Plus, SendHorizontal, X } from 'lucide-react'
import AttachDocumentModal from './AttachDocumentModal.jsx'
import { fmtSize, UPLOAD_ACCEPT, UPLOAD_MAX_BYTES } from '../../../utils/documents.js'
import { isImage } from '../../../utils/messages.js'

const ALLOWED = UPLOAD_ACCEPT.split(',')

// Chat-app message box: "+" opens the attach menu, a rounded text field, a round send button.
export default function Composer({ dept, attachable, typeLabel, onTyping, onSend }) {
  const [text, setText] = useState('')
  const [attachments, setAttachments] = useState([])
  const [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [picking, setPicking] = useState(false)
  const [sending, setSending] = useState(false)
  const fileRef = useRef(null)
  const menuRef = useRef(null)
  const attachmentsRef = useRef(attachments)
  const typingRef = useRef(onTyping)

  useEffect(() => {
    typingRef.current = onTyping
  }, [onTyping])

  useEffect(() => () => typingRef.current?.(false), [])

  useEffect(() => {
    attachmentsRef.current = attachments
  }, [attachments])

  // Revoke any remaining photo preview URLs when leaving or switching conversations.
  useEffect(
    () => () => {
      attachmentsRef.current.forEach((a) => a.preview && URL.revokeObjectURL(a.preview))
    },
    [],
  )

  const canSend = (text.trim() || attachments.length) && !sending

  // Close the attach menu on a click outside it or on Escape.
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e) => !menuRef.current?.contains(e.target) && setMenuOpen(false)
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  function addFiles(e) {
    const files = [...e.target.files]
    e.target.value = '' // let the same file be picked again after removing it
    const bad = files.find((f) => !ALLOWED.some((ext) => f.name.toLowerCase().endsWith(ext)))
    const empty = files.find((f) => f.size === 0)
    const big = files.find((f) => f.size > UPLOAD_MAX_BYTES)
    if (bad) return setError(`${bad.name} is not a PDF, JPG, PNG or Word file.`)
    if (empty) return setError(`${empty.name} is empty.`)
    if (big) return setError(`${big.name} is larger than 25 MB.`)
    setError('')
    // Photos get a thumbnail URL for the chip; it's released when removed or sent.
    setAttachments((list) => [
      ...list,
      ...files.map((file) => ({ kind: 'file', file, preview: isImage(file) ? URL.createObjectURL(file) : null })),
    ])
  }

  function removeAt(i) {
    if (attachments[i]?.preview) URL.revokeObjectURL(attachments[i].preview)
    setAttachments((list) => list.filter((_, j) => j !== i))
  }

  function addDocument(doc) {
    setPicking(false)
    setError('')
    setAttachments((list) =>
      list.some((a) => a.documentId === doc.id) ? list : [...list, { kind: 'document', documentId: doc.id, doc }],
    )
  }

  // Waits for the server: if sending fails, the text and attachments stay so nothing is lost.
  async function submit(e) {
    e.preventDefault()
    if (!canSend) return
    setSending(true)
    setMenuOpen(false)
    setError('')
    onTyping?.(false)
    try {
      // `doc` is only here to label the chip; the message stores the ID.
      await onSend(text, attachments.map((a) => (a.kind === 'file' ? { kind: 'file', file: a.file } : { kind: 'document', documentId: a.documentId })))
      attachments.forEach((a) => a.preview && URL.revokeObjectURL(a.preview))
      setText('')
      setAttachments([])
    } catch (err) {
      setError(err?.message || "Couldn't send the message. Try again.")
    } finally {
      setSending(false)
    }
  }

  // Enter sends, Shift+Enter adds a line, like Viber on a computer.
  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
  }

  return (
    <>
      <form className="composer" onSubmit={submit}>
        {attachments.length > 0 && (
          <ul className="composer__pending" aria-label="Attachments to send">
            {attachments.map((a, i) => (
              <li key={i}>
                {a.preview ? (
                  <img className="composer__thumb" src={a.preview} alt="" />
                ) : a.kind === 'file' ? <Paperclip size={14} /> : <FileText size={14} />}
                <span>{a.kind === 'file' ? `${a.file.name} · ${fmtSize(a.file.size)}` : a.doc.title}</span>
                <button type="button" disabled={sending} onClick={() => removeAt(i)} aria-label="Remove attachment">
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="composer__error" role="alert">{error}</p>}

        <div className="composer__bar">
          <div className="composer__attach" ref={menuRef}>
            <button
              type="button"
              className={`composer__plus ${menuOpen ? 'is-open' : ''}`}
              disabled={sending}
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Attach"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <Plus size={22} />
            </button>
            {menuOpen && (
              <div className="composer__menu" role="menu">
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setPicking(true) }}>
                  <span className="composer__menuicon"><FileText size={18} /></span>
                  <span><strong>PULIS document</strong><small>Share a file already in Documents</small></span>
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); fileRef.current.click() }}>
                  <span className="composer__menuicon"><Paperclip size={18} /></span>
                  <span><strong>Upload a file</strong><small>PDF, JPG, PNG or Word, up to 25 MB</small></span>
                </button>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept={UPLOAD_ACCEPT} multiple hidden onChange={addFiles} />

          <textarea
            rows={1}
            value={text}
            disabled={sending}
            onChange={(e) => {
              const next = e.target.value
              setText(next)
              onTyping?.(next.trim().length > 0)
            }}
            onBlur={() => onTyping?.(false)}
            onKeyDown={onKeyDown}
            placeholder="Type a message…"
            aria-label={`Message ${dept}`}
          />
          <button type="submit" className="composer__send" disabled={!canSend} aria-label="Send">
            <SendHorizontal size={20} />
          </button>
        </div>
      </form>

      {/* Outside the form so Enter in the modal's search box doesn't send the message. */}
      {picking && (
        <AttachDocumentModal documents={attachable} typeLabel={typeLabel} onPick={addDocument} onClose={() => setPicking(false)} />
      )}
    </>
  )
}
