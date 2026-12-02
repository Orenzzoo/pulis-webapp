import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, FileUp, X } from 'lucide-react'
import FormField from './FormField.jsx'
import DocumentPreviewSurface from '../../../components/DocumentPreviewSurface.jsx'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import { todayInput } from '../../../utils/date.js'
import { blankValues, trimValues } from '../utils/forms.js'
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

// Fill a template, preview the generated PDF, then download it or file it under Documents.
export default function FormFillModal({ template, onSave, onClose, workspace = false }) {
  const [values, setValues] = useState(() => blankValues(template, todayInput()))
  const [tried, setTried] = useState(false)
  const [preview, setPreview] = useState(null) // { blob, url, name }
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')
  const mounted = useRef(false)
  const heading = useRef(null)

  // Free the preview blob when it's replaced or the modal closes.
  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview])
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  useEffect(() => {
    if (workspace) heading.current?.focus()
  }, [workspace, preview])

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
    if (!valid) {
      const first = Object.keys(errors).find((key) => errors[key])
      e.currentTarget.elements.namedItem(first)?.focus()
      return
    }
    setBusy(true)
    setFailed('')
    try {
      const trimmed = trimValues(values)
      // pdf-lib is big, so it only loads when someone actually builds a PDF.
      const { pdfFileName, renderFormPdf } = await import('../utils/pdf.js')
      const blob = await renderFormPdf(template, trimmed)
      if (!mounted.current) return
      const name = pdfFileName(template.title(trimmed))
      setPreview({ blob, url: URL.createObjectURL(blob), name, values: trimmed })
    } catch (err) {
      console.error(err)
      if (mounted.current) setFailed("Couldn't build the PDF. Check the fields and try again.")
    } finally {
      if (mounted.current) setBusy(false)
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

  const size = preview ? ' modal__card--wide' : template.fields.length > 16 ? ' modal__card--roomy' : ''
  const card = (
    <div
      className={`modal__card${size}${workspace ? (preview ? ' document-preview-window' : ' document-form-window') : ''}`}
      onMouseDown={(e) => e.stopPropagation()}
      role={workspace ? undefined : 'dialog'}
      aria-modal={workspace ? undefined : 'true'}
      aria-labelledby={workspace ? undefined : 'form-fill-title'}
    >
      <header className="modal__head">
        <div>
          <h2 id="form-fill-title" ref={heading} tabIndex={workspace ? -1 : undefined}>
            {workspace && preview ? 'PDF preview' : template.name}
          </h2>
          <p>{preview ? (workspace ? preview.name : 'Check the PDF, then download it or save it to Documents.') : template.description}</p>
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
      </header>

      {preview ? (
        <>
          {workspace ? (
            <DocumentPreviewSurface file={{ url: preview.url, type: 'application/pdf' }} title={`${template.name} PDF preview`} />
          ) : <iframe className="pdfpreview" src={preview.url} title={`${template.name} preview`} />}
          <footer className="modal__foot">
            <button type="button" className="btn btn--ghost" onClick={() => setPreview(null)}>
              <ArrowLeft size={15} aria-hidden="true" /> {workspace ? 'Edit form' : 'Edit'}
            </button>
            <span className="modal__spacer" />
            <a className="btn btn--ghost" href={preview.url} download={preview.name}>
              <Download size={15} aria-hidden="true" /> Download PDF
            </a>
            <button type="button" className="btn btn--primary" onClick={save}>
              <FileUp size={15} aria-hidden="true" /> Save to documents
            </button>
          </footer>
        </>
      ) : (
        <form onSubmit={generate} noValidate>
          <div className={`form ${workspace ? 'document-form' : 'form--grid'}`}>
            {workspace ? (
              <>
                <p className="document-form__hint">Sample template. Use fictional information. Fields are required unless marked optional.</p>
                <FormGroups template={template} renderField={renderField} />
              </>
            ) : template.fields.map(renderField)}
            {failed && <p className="form__error form__wide" role="alert">{failed}</p>}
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
  )

  return workspace ? (
    <WorkspaceDialog labelledBy="form-fill-title" onClose={onClose}>{card}</WorkspaceDialog>
  ) : <div className="modal" onMouseDown={onClose}>{card}</div>
}
