import { useEffect, useState } from 'react'
import { Download, FileUp, Loader2, X } from 'lucide-react'
import FormField from './FormField.jsx'
import { todayInput } from '../../../utils/date.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import { loadFormTemplate } from '../data/formCatalog.js'
import { blankValues, trimValues } from '../utils/forms.js'
import { usePdfPreview } from '../utils/usePdfPreview.js'

// Loads the full form definition on demand when passed a lightweight catalog entry, then mounts
// the live form + PDF preview editor.
// `saveLabel` names the save button for where the PDF goes next (the Chief's memo uses it as the file to issue).
export default function FormFillModal({ template, onSave, onClose, saveLabel = 'Save to documents' }) {
  const [loaded, setLoaded] = useState(() => (template.fields ? template : null))
  const [loadError, setLoadError] = useState('')
  useEscapeKey(!loaded ? onClose : null)
  const loadingRef = useModalFocus(!loaded)

  useEffect(() => {
    if (template.fields) return undefined
    let active = true
    loadFormTemplate(template.id)
      .then((full) => {
        if (active) setLoaded(full)
      })
      .catch((err) => {
        console.error(err)
        if (active) setLoadError("Couldn't load this form. Close and try again.")
      })
    return () => {
      active = false
    }
  }, [template])

  if (!loaded) {
    return (
      <div className="modal" onMouseDown={onClose}>
        <div
          ref={loadingRef}
          className="modal__card modal__card--split"
          onMouseDown={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="form-fill-title"
        >
          <header className="modal__head">
            <div>
              <h2 id="form-fill-title">{template.name}</h2>
              <p>{template.description}</p>
            </div>
            <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
          </header>
          <div className="formsplit__placeholder">
            {loadError ? <p className="form__error">{loadError}</p> : <><Loader2 size={16} className="spin" /> Loading form…</>}
          </div>
        </div>
      </div>
    )
  }

  return <FormFillEditor template={loaded} onSave={onSave} onClose={onClose} saveLabel={saveLabel} />
}

// Fill a template with the PDF beside it, updating as you type; then download it or file it
// under Documents. On a phone the form and the preview take turns (Form / Preview).
function FormFillEditor({ template, onSave, onClose, saveLabel }) {
  const [values, setValues] = useState(() => blankValues(template, todayInput()))
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const [pane, setPane] = useState('form') // phone only: which half is showing
  const preview = usePdfPreview(template, values)
  useEscapeKey(busy ? null : onClose)
  const dialogRef = useModalFocus()

  const errors = {
    ...Object.fromEntries(
      template.fields.filter((f) => f.key).map((f) => [f.key, f.required && !String(values[f.key]).trim() && 'Required']),
    ),
    ...(template.validate?.(values) ?? {}),
  }
  const valid = !Object.values(errors).some(Boolean)

  // Download and Save build the PDF fresh from the final values, so a preview that is a beat
  // behind the typing never ends up in the file.
  async function buildPdf() {
    setTried(true)
    if (!valid) {
      setPane('form')
      return null
    }
    const v = trimValues(values)
    const { pdfFileName, renderFormPdf } = await import('../utils/pdf.js')
    const blob = await renderFormPdf(template, v)
    return { blob, name: pdfFileName(template.title(v)), values: v }
  }

  async function download() {
    if (busy) return
    setBusy(true)
    setFailed('')
    try {
      const pdf = await buildPdf()
      if (!pdf) return
      const url = URL.createObjectURL(pdf.blob)
      const a = document.createElement('a')
      a.href = url
      a.download = pdf.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      console.error(err)
      setFailed(
        preview.failed === 'load'
          ? "Couldn't load the PDF tools. Reload the page and try again."
          : "Couldn't build the PDF. Check the fields and try again.",
      )
    } finally {
      setBusy(false)
    }
  }

  async function save(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setFailed('')
    try {
      const pdf = await buildPdf()
      if (!pdf) return
      const v = pdf.values
      await onSave(
        {
          title: template.title(v),
          type: template.docType,
          refNo: template.refNo?.(v) ?? '',
          notes: `Generated from the ${template.name} form.`,
        },
        new File([pdf.blob], pdf.name, { type: 'application/pdf' }),
      )
    } catch (err) {
      console.error(err)
      setFailed(err instanceof Error && err.message ? err.message : "Couldn't save the document. Try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal" onMouseDown={() => !busy && onClose()}>
      <form
        ref={dialogRef}
        className="modal__card modal__card--split"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={save}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-fill-title"
      >
        <header className="modal__head">
          <div>
            <h2 id="form-fill-title">{template.name}</h2>
            <p>{template.description}</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} disabled={busy} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <nav className="segmented formsplit__switch" aria-label="Show">
          <button type="button" className={pane === 'form' ? 'is-active' : ''} onClick={() => setPane('form')}>Form</button>
          <button type="button" className={pane === 'preview' ? 'is-active' : ''} onClick={() => setPane('preview')}>Preview</button>
        </nav>

        <div className={`formsplit is-${pane}`}>
          <div className="formsplit__form">
            <div className="form form--grid">
              {template.fields.map((f) => (
                <FormField
                  key={f.key ?? f.label}
                  field={f}
                  value={values[f.key]}
                  values={values}
                  error={tried && errors[f.key]}
                  onChange={(v) => setValues((cur) => ({ ...cur, [f.key]: v }))}
                />
              ))}
              {failed && <p className="form__error form__wide">{failed}</p>}
            </div>
          </div>

          <section className="formsplit__preview" aria-label="Live preview">
            <p className="formsplit__status" aria-live="polite">
              {preview.failed === 'load' ? (
                <>
                  Couldn't load the preview. Check your connection, then
                  <button type="button" className="linkbtn" onClick={() => window.location.reload()}>reload the page</button>
                  (what you typed here will be lost).
                </>
              ) : preview.failed ? (
                "Preview couldn't update. Keep typing or check the fields."
              ) : preview.building ? (
                <><Loader2 size={13} className="spin" /> Updating preview…</>
              ) : (
                'Live preview · updates as you type'
              )}
            </p>
            {preview.url ? (
              // Fit the page width and hide the thumbnail sidebar; the viewer's toolbar stays for
              // zoom and print.
              <iframe className="pdfpreview" src={`${preview.url}#navpanes=0&view=FitH`} title={`${template.name} preview`} />
            ) : (
              <div className="formsplit__placeholder">{preview.failed ? 'No preview yet.' : 'Building the preview…'}</div>
            )}
          </section>
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <span className="modal__spacer" />
          <button type="button" className="btn btn--ghost" onClick={download} disabled={busy}>
            <Download size={15} /> Download PDF
          </button>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            <FileUp size={15} /> {busy ? 'Building PDF…' : saveLabel}
          </button>
        </footer>
      </form>
    </div>
  )
}
