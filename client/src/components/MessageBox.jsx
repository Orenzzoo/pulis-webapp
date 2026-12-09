import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import './MessageBox.css'

// Report text styled like a chat bubble, with a button to copy it for Viber.
export default function MessageBox({ title, text }) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="msgbox">
      <header>
        <h3>{title}</h3>
        <button type="button" className={`btn btn--sm ${copied ? 'btn--ok' : 'btn--ghost'}`} onClick={copy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </header>
      <pre>{text}</pre>
    </section>
  )
}
