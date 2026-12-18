import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import './MessageBox.css'

// A hashtag joined with a colon (#BagongPNPparaSaBagongPilipinas:SerbisyongMabilis...) is longer
// than a line, and the box would break it at whatever letter hits the edge. Offer a break right
// after the colon instead. On screen only: Copy still sends `text` untouched.
function withHashtagBreaks(text) {
  const parts = text.split(/(?<=#\S*:)(?=\S)/)
  return parts.flatMap((part, i) => (i === 0 ? [part] : [<wbr key={i} />, part]))
}

// Report text styled like a chat bubble, with a button to copy it for Viber.
// `placeholder` replaces the text (and the Copy button) while there is nothing worth copying yet.
// `hint` is the line under a draft's title. `copyable={false}` leaves Copy out (PCR's unsubmitted draft).
export default function MessageBox({
  title, text, workspace, headingRef, draft = false, placeholder, hint = 'Log the departure to save this report.', copyable = true,
}) {
  const [feedback, setFeedback] = useState(null)
  const reset = useRef(null)
  const result = feedback?.text === text ? feedback.result : null
  const copied = result === 'copied'
  const Heading = headingRef && workspace ? 'h2' : 'h3'

  useEffect(() => () => clearTimeout(reset.current), [])

  async function copy() {
    clearTimeout(reset.current)
    try {
      await navigator.clipboard.writeText(text)
      setFeedback({ text, result: 'copied' })
      reset.current = setTimeout(() => setFeedback(null), 2000)
    } catch {
      setFeedback({ text, result: 'failed' })
    }
  }

  return (
    <section className={draft ? 'msgbox msgbox--draft' : 'msgbox'}>
      <header>
        {draft ? (
          <div>
            <Heading ref={headingRef} tabIndex={-1}>{title}</Heading>
            <p>{hint}</p>
          </div>
        ) : <Heading ref={headingRef} tabIndex={headingRef && workspace ? -1 : undefined}>{title}</Heading>}
        {!placeholder && copyable && (
          <button type="button" className={`btn btn--sm ${copied ? 'btn--ok' : 'btn--ghost'}`} onClick={copy}
            aria-label={workspace ? `Copy ${title.toLowerCase()}` : undefined}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </header>
      <span className="ops-visually-hidden" role="status">{copied && 'Report copied.'}</span>
      {result === 'failed' && <p className="msgbox__error" role="alert">Couldn’t copy. Select the report text and copy it manually.</p>}
      {placeholder ? <p className="msgbox__placeholder">{placeholder}</p> : <pre>{withHashtagBreaks(text)}</pre>}
    </section>
  )
}
