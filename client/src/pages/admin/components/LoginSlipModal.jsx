import { useEffect, useRef, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import { loginSlipText } from '../utils/accounts.js'

// Shown right after creating an account or resetting a password so Admin can hand over the login.
export default function LoginSlipModal({ slip, onClose }) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const timerRef = useRef(null)

  useEscapeKey(onClose)
  const dialogRef = useModalFocus()
  useEffect(() => () => clearTimeout(timerRef.current), [])

  async function copySlip() {
    setCopyError('')
    try {
      await navigator.clipboard.writeText(loginSlipText(slip))
      setCopied(true)
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
      setCopyError("Couldn't copy automatically in this browser. Select and copy the credentials above.")
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-slip-title"
      >
        <header className="modal__head slip__head">
          <div>
            <h2 id="login-slip-title">{slip.title}</h2>
            <p>
              Share these login details directly with <strong>{slip.name}</strong> ({slip.department}).
            </p>
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close">
            <X size={15} /> Close
          </button>
        </header>

        <div className="slip__body">
          <div className="slip__card">
            <div className="slip__row">
              <span>Username</span>
              <code>{slip.username}</code>
            </div>
            <div className="slip__row">
              <span>Temporary Password</span>
              <code>{slip.password}</code>
            </div>
            <p className="slip__note">
              They can sign in to PULIS right away — on first login they will set a personal password, and can also update it anytime under their profile menu.
            </p>
            {copyError && <p className="form__error" role="alert">{copyError}</p>}
          </div>
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={copySlip}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied to clipboard!' : 'Copy for Viber / Chat'}
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>
  )
}
