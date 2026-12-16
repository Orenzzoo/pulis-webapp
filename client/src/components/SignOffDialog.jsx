import { useState } from 'react'
import { createPortal } from 'react-dom'
import { PenLine, X } from 'lucide-react'
import SignaturePad from './SignaturePad.jsx'
import { useSession } from '../session/useSession.js'
import { displayName } from '../utils/account.js'
import { isPdf, signedName, stampSignature } from '../utils/signPdf.js'
import { usePendingAction } from '../utils/usePendingAction.js'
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
  const [error, setError] = useState('')
  // Locked per document (utils/actionLocks.js): closing this dialog mid-sign and opening it again,
  // or reopening the inspector, still shows it signing and can't start a second sign-off.
  const { busy: locked, error: failed, run, clearError } = usePendingAction(`document:${doc.id}`)
  const busy = Boolean(locked)
  // Closing mid-sign is safe (the lock keeps running and shows on reopen), so Escape, the backdrop
  // and Close stay available. The focus trap and its return to the trigger come from useModalFocus.
  useEscapeKey(onClose)
  const dialogRef = useModalFocus()

  const signature = redraw ? drawn : account.signature
  const pdf = isPdf(doc.file)
  // A live PDF whose signed link failed to load can't be stamped; say so instead of failing later.
  const missingPdfUrl = pdf && !doc.file?.url

  function sign() {
    if (busy) return
    if (!signature) return setError('Draw your signature first.')
    if (missingPdfUrl) return
    setError('')
    // Success closes the dialog (the document moves on). A failure the store reports in its own
    // notice leaves it open: the Chief can try again without drawing the signature again.
    return run('sign', async () => {
      let file = null
      if (pdf) {
        const date = new Date().toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })
        try {
          const blob = await stampSignature(doc.file.url, { signature, name: displayName(account), title: 'Chief of Police', date })
          file = new File([blob], signedName(doc.file.name), { type: 'application/pdf' })
        } catch (err) {
          console.error(err)
          throw new Error("Couldn't stamp the PDF. Try again, or check that the file opens.", { cause: err })
        }
      }
      // Saving the signature comes before the sign-off; if it fails, nothing is signed and the
      // lock's error says why (the drawing stays, so the Chief can retry or untick saving it).
      if (redraw && remember) {
        try {
          await saveSignature(signature)
        } catch (saveErr) {
          console.error(saveErr)
          const why = saveErr instanceof Error && saveErr.message ? ` (${saveErr.message})` : ''
          throw new Error(`Couldn't save your signature${why}. Try again, or uncheck saving it.`, { cause: saveErr })
        }
      }
      await onSign(file)
    })
  }

  return createPortal(
    <div className="modal" onMouseDown={onClose}>
      <div ref={dialogRef} className="modal__card signoff" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="signoff-title">
        <header className="modal__head">
          <div>
            <h2 id="signoff-title">Sign off</h2>
            <p>{doc.title}</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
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
          {(error || failed) && <p className="form__error" role="alert">{error || failed}</p>}
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={() => { clearError(); onClose() }}>Cancel</button>
          <button type="button" className="btn btn--primary" onClick={sign} disabled={busy || !signature || missingPdfUrl}>
            <PenLine size={15} /> {locked === 'sign' ? 'Signing…' : 'Sign off'}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
