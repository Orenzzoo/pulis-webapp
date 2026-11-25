import { useEffect, useState } from 'react'
import { ArrowLeft, Download, FileUp, X } from 'lucide-react'
import FormField from './FormField.jsx'
import { todayInput } from '../../../utils/date.js'
import { blankValues, trimValues } from '../utils/forms.js'

// Fill a template, preview the generated PDF, then download it or file it under Documents.
export default function FormFillModal({ template, onSave, onClose }) {
  const [values, setValues] = useState(() => blankValues(template, todayInput()))
  const [tried, setTried] = useState(false)
  const [preview, setPreview] = useState(null) // { blob, url, name }
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')

  // Free the preview blob when it's replaced or the modal closes.
  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview])

  const errors = {
    ...Object.fromEntries(
      template.fields.filter((f) => f.key).map((f) => [f.key, f.required && !String(values[f.key]).trim() && 'Required']),
    ),
    ...(template.validate?.(values) ?? {}),
  }
  const valid = !Object.values(errors).some(Boolean)

  async function generate(e) {
    e.preventDefault()
    setTried(true)
    if (!valid) return
    setBusy(true)
    setFailed('')
    try {
      const trimmed = trimValues(values)
      // pdf-lib is big, so it only loads when someone actually builds a PDF.
      const { pdfFileName, renderFormPdf } = await import('../utils/pdf.js')
      const blob = await renderFormPdf(template, trimmed)
      const name = pdfFileName(template.title(trimmed))
      setPreview({ blob, url: URL.createObjectURL(blob), name, values: trimmed })
    } catch (err) {
      console.error(err)
      setFailed("Couldn't build the PDF. Check the fields and try again.")
    } finally {
      setBusy(false)
    }
  }

  function save() {
    const v = preview.values
    onSave(
      {
        title: template.title(v),
        type: template.docType,
        refNo: template.refNo?.(v) ?? '',
        notes: `Generated from the ${template.name} form.`,
      },
      new File([preview.blob], preview.name, { type: 'application/pdf' }),
    )
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        className={`modal__card ${preview ? 'modal__card--wide' : template.fields.length > 16 ? 'modal__card--roomy' : ''}`}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-fill-title"
      >
        <header className="modal__head">
          <div>
            <h2 id="form-fill-title">{template.name}</h2>
            <p>{preview ? 'Check the PDF, then download it or save it to Documents.' : template.description}</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        {preview ? (
          <>
            <iframe className="pdfpreview" src={preview.url} title={`${template.name} preview`} />
            <footer className="modal__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setPreview(null)}>
                <ArrowLeft size={15} /> Edit
              </button>
              <span className="modal__spacer" />
              <a className="btn btn--ghost" href={preview.url} download={preview.name}>
                <Download size={15} /> Download PDF
              </a>
              <button type="button" className="btn btn--primary" onClick={save}>
                <FileUp size={15} /> Save to documents
              </button>
            </footer>
          </>
        ) : (
          <form onSubmit={generate} noValidate>
            <div className="form form--grid">
              {template.fields.map((f) => (
                <FormField
                  key={f.key ?? f.label}
                  field={f}
                  value={values[f.key]}
                  error={tried && errors[f.key]}
                  onChange={(v) => setValues((cur) => ({ ...cur, [f.key]: v }))}
                />
              ))}
              {failed && <p className="form__error form__wide">{failed}</p>}
            </div>
            <footer className="modal__foot">
              <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={busy}>
                {busy ? 'Building PDF…' : 'Generate PDF'}
              </button>
            </footer>
          </form>
        )}
      </div>
    </div>
  )
}
