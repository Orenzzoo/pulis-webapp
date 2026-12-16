import { useState } from 'react'
import { createPortal } from 'react-dom'
import { PenLine, X } from 'lucide-react'
import SignaturePad from './SignaturePad.jsx'
import { useSession } from '../session/useSession.js'
import { displayName } from '../utils/account.js'
import { isPdf, signedName, stampSignature } from '../utils/signPdf.js'
import { useEscapeKey } from '../utils/useEscapeKey.js'
import { useModalFocus } from '../utils/useModalFocus.js'
import '../styles/routes.css'

// The Chief signs off a document: uses the saved signature (or draws one, optionally saving it),
// stamps "APPROVED" with signature, name, title and date onto the PDF, and hands back the signed
// file. Documents without a PDF are signed off in PULIS only.
export default function SignOffDialog({ doc, onSign, onClose }) {
  const { account, saveSignature } = useSession()
  const [redraw, setRedraw] = useState(!account.signature)
  const [drawn, setDrawn] = useState(null)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEscapeKey(busy ? null : onClose)
  const dialogRef = useModalFocus()

  const signature = redraw ? drawn : account.signature
  const pdf = isPdf(doc.file)
  const missingPdfUrl = pdf && !doc.file?.url

  async function sign() {
    if (busy) return
    if (!signature) return setError('Draw your signature first.')
    if (missingPdfUrl) return setError("The PDF file link isn't available right now. Reload the page and try again.")
    setBusy(true)
    setError('')
    let file = null
    if (pdf) {
      try {
        const date = new Date().toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })
        const blob = await stampSignature(doc.file.url, { signature, name: displayName(account), title: 'Chief of Police', date })
        file = new File([blob], signedName(doc.file.name), { type: 'application/pdf' })
      } catch (err) {
        console.error(err)
        setError("Couldn't stamp the PDF. Try again, or check that the file opens.")
        setBusy(false)
        return
      }
    }
    if (redraw && remember) {
      try {
        await saveSignature(signature)
      } catch (saveErr) {
        console.error(saveErr)
        setError(
          saveErr instanceof Error && saveErr.message
            ? `Couldn't save your signature (${saveErr.message}). Try again, or uncheck saving it.`
            : "Couldn't save your signature. Try again, or uncheck saving it.",
        )
        setBusy(false)
        return
      }
    }
    try {
      await onSign(file)
    } catch (err) {
      console.error(err)
      setError(err instanceof Error && err.message ? err.message : "Couldn't complete sign-off. Try again.")
      setBusy(false)
    }
  }

  return createPortal(
    <div className="modal" onMouseDown={() => !busy && onClose()}>
      <div ref={dialogRef} className="modal__card signoff" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="signoff-title">
        <header className="modal__head">
          <div>
            <h2 id="signoff-title">Sign off</h2>
            <p>{doc.title}</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} disabled={busy} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="signoff__body">
          {redraw ? (
            <>
              <SignaturePad onChange={setDrawn} />
              {account.signature && (
                <button type="button" className="signoff__link" onClick={() => setRedraw(false)}>Use my saved signature</button>
              )}
              <label className="signoff__check">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Save this as my signature for next time
              </label>
            </>
          ) : (
            <div className="signoff__saved">
              <img src={account.signature} alt="Your saved signature" />
              <button type="button" className="signoff__link" onClick={() => setRedraw(true)}>Sign with a different signature</button>
            </div>
          )}

          <p className="signoff__note">
            {pdf
              ? `"APPROVED", your signature, ${displayName(account)}, Chief of Police and today's date go on the last page of ${doc.file.name}. Then it goes back to ${doc.department} to print.`
              : `This record has no PDF attached, so PULIS records your sign-off without stamping a file. Then it goes back to ${doc.department}.`}
          </p>
          {missingPdfUrl && (
            <p className="form__error" role="alert">
              The PDF file link isn't available right now. Reload the page and try again.
            </p>
          )}
          {error && <p className="form__error" role="alert">{error}</p>}
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn--primary" onClick={sign} disabled={busy || !signature || missingPdfUrl}>
            <PenLine size={15} /> {busy ? 'Signing…' : 'Sign off'}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
