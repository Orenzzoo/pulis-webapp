import { useEffect, useRef, useState } from 'react'
import { Download, FileUp, Loader2, X } from 'lucide-react'
import FormField from './FormField.jsx'
import DocumentPreviewSurface from '../../../components/DocumentPreviewSurface.jsx'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import { todayInput } from '../../../utils/date.js'
import { blankValues, trimValues } from '../utils/forms.js'
import { usePdfPreview } from '../utils/usePdfPreview.js'
import '../../../components/WorkspaceDocumentDialogs.css'

// Workspace view: each `section` field in the template starts a fieldset.
function FormGroups({ template, renderField }) {
  const groups = []
  for (const field of template.fields) {
    if (field.type === 'section') groups.push({ title: field.label, fields: [] })
    else {
      if (!groups.length) groups.push({ title: 'Form details', fields: [] })
      groups.at(-1).fields.push(field)
    }
  }

  return groups.map(({ title, fields }) => fields.length > 0 && (
    <fieldset className="document-form-group" key={title}>
      <legend>{title}</legend>
      <div className="document-form-fields">{fields.map(renderField)}</div>
    </fieldset>
  ))
}

// Fill a template with the PDF beside it, updating as you type; then download it or file it
// under Documents. On a phone the form and the preview take turns (Form / Preview).
export default function FormFillModal({ template, onSave, onClose, workspace = false }) {
  const [values, setValues] = useState(() => blankValues(template, todayInput()))
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const [pane, setPane] = useState('form') // phone only: which half is showing
  const preview = usePdfPreview(template, values)
  const mounted = useRef(false)
  const heading = useRef(null)
  const formRef = useRef(null)

  useEffect(() => {
    mounted.current = true
    if (workspace) heading.current?.focus()
    return () => { mounted.current = false }
  }, [workspace])

  const errors = {
    ...Object.fromEntries(
      template.fields.filter((f) => f.key).map((f) => [f.key, f.required && !String(values[f.key]).trim() && 'Required']),
    ),
    ...(template.validate?.(values) ?? {}),
  }
  const valid = !Object.values(errors).some(Boolean)

  // Download and Save build the PDF fresh from the final values, so a preview that is a beat
  // behind the typing never ends up in the file.
  async function finalPdf() {
    setTried(true)
    if (!valid) {
      setPane('form')
      // Wait a frame so the form pane is visible on a phone before it takes focus.
      const first = Object.keys(errors).find((key) => errors[key])
      requestAnimationFrame(() => formRef.current?.elements.namedItem(first)?.focus())
      return null
    }
    setBusy(true)
    setFailed('')
    try {
      const v = trimValues(values)
      const { pdfFileName, renderFormPdf } = await import('../utils/pdf.js')
      const blob = await renderFormPdf(template, v)
      return { blob, name: pdfFileName(template.title(v)), values: v }
    } catch (err) {
      console.error(err)
      if (mounted.current) setFailed("Couldn't build the PDF. Check the fields and try again.")
      return null
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  async function download() {
    const pdf = await finalPdf()
    if (!pdf) return
    const url = URL.createObjectURL(pdf.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = pdf.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function save(e) {
    e.preventDefault()
    const pdf = await finalPdf()
    if (!pdf || !mounted.current) return
    const v = pdf.values
    onSave(
      {
        title: template.title(v),
        type: template.docType,
        refNo: template.refNo?.(v) ?? '',
        notes: `Generated from the ${template.name} form.`,
      },
      new File([pdf.blob], pdf.name, { type: 'application/pdf' }),
    )
  }

  function renderField(field) {
    return (
      <FormField
        key={field.key ?? field.label}
        field={field}
        value={values[field.key]}
        error={tried && errors[field.key]}
        onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
      />
    )
  }

  const status = preview.failed ? (
    "Preview couldn't update. Keep typing or check the fields."
  ) : preview.building ? (
    <><Loader2 size={13} className="spin" aria-hidden="true" /> Updating preview…</>
  ) : (
    'Live preview · updates as you type'
  )

  const card = (
    <form
      ref={formRef}
      className={`modal__card modal__card--split${workspace ? ' document-preview-window' : ''}`}
      onMouseDown={(e) => e.stopPropagation()}
      onSubmit={save}
      noValidate
      role={workspace ? undefined : 'dialog'}
      aria-modal={workspace ? undefined : 'true'}
      aria-labelledby={workspace ? undefined : 'form-fill-title'}
    >
      <header className="modal__head">
        <div>
          <h2 id="form-fill-title" ref={heading} tabIndex={workspace ? -1 : undefined}>{template.name}</h2>
          <p>{template.description}</p>
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
      </header>

      <div className="segmented formsplit__switch" role="group" aria-label="Show">
        <button type="button" className={pane === 'form' ? 'is-active' : ''} aria-pressed={pane === 'form'} onClick={() => setPane('form')}>Form</button>
        <button type="button" className={pane === 'preview' ? 'is-active' : ''} aria-pressed={pane === 'preview'} onClick={() => setPane('preview')}>Preview</button>
      </div>

      <div className={`formsplit is-${pane}`}>
        <div className="formsplit__form">
          <div className={`form ${workspace ? 'document-form' : 'form--grid'}`}>
            {workspace ? (
              <>
                <p className="document-form__hint">Sample template. Use fictional information. Fields are required unless marked optional.</p>
                <FormGroups template={template} renderField={renderField} />
              </>
            ) : template.fields.map(renderField)}
            {failed && <p className="form__error form__wide" role="alert">{failed}</p>}
          </div>
        </div>

        <section className="formsplit__preview" aria-label="Live preview">
          <p className="formsplit__status" aria-live="polite">{status}</p>
          {preview.url ? (
            workspace ? (
              <DocumentPreviewSurface file={{ url: preview.url, type: 'application/pdf' }} title={`${template.name} PDF preview`} />
            ) : (
              // Fit the page width and hide the thumbnail sidebar; the viewer's toolbar stays for
              // zoom and print.
              <iframe className="pdfpreview" src={`${preview.url}#navpanes=0&view=FitH`} title={`${template.name} preview`} />
            )
          ) : (
            <div className="formsplit__placeholder">Building the preview…</div>
          )}
        </section>
      </div>

      <footer className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <span className="modal__spacer" />
        <button type="button" className="btn btn--ghost" onClick={download} disabled={busy}>
          <Download size={15} aria-hidden="true" /> Download PDF
        </button>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          <FileUp size={15} aria-hidden="true" /> {busy ? 'Building PDF…' : 'Save to documents'}
        </button>
      </footer>
    </form>
  )

  return workspace ? (
    <WorkspaceDialog labelledBy="form-fill-title" onClose={onClose}>{card}</WorkspaceDialog>
  ) : <div className="modal" onMouseDown={onClose}>{card}</div>
}
