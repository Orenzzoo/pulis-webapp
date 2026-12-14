import { useEffect, useRef, useState } from 'react'
import { Download, FileUp, Loader2, X } from 'lucide-react'
import FormField from './FormField.jsx'
import DocumentPreviewSurface from '../../../components/DocumentPreviewSurface.jsx'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import { todayInput } from '../../../utils/date.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { loadFormTemplate } from '../data/formCatalog.js'
import { blankValues, trimValues } from '../utils/forms.js'
import { usePdfPreview } from '../utils/usePdfPreview.js'
import '../../../components/WorkspaceDocumentDialogs.css'

// Classic draws its own overlay; the workspace puts the same card in a native modal dialog.
function Frame({ workspace, onClose, children }) {
  return workspace ? (
    <WorkspaceDialog labelledBy="form-fill-title" onClose={onClose}>{children}</WorkspaceDialog>
  ) : <div className="modal" onMouseDown={onClose}>{children}</div>
}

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

// Loads the full form definition on demand when passed a lightweight catalog entry, then mounts
// the live form + PDF preview editor.
// `saveLabel` names the save button for where the PDF goes next (the Chief's memo uses it as the file to issue).
export default function FormFillModal({ template, onSave, onClose, saveLabel = 'Save to documents', workspace = false }) {
  const [loaded, setLoaded] = useState(() => (template.fields ? template : null))
  const [loadError, setLoadError] = useState('')
  // The workspace dialog handles Escape itself (its cancel event).
  useEscapeKey(onClose, !workspace)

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
      <Frame workspace={workspace} onClose={onClose}>
        <div
          className={`modal__card modal__card--split${workspace ? ' document-preview-window' : ''}`}
          onMouseDown={(e) => e.stopPropagation()}
          role={workspace ? undefined : 'dialog'}
          aria-modal={workspace ? undefined : 'true'}
          aria-labelledby={workspace ? undefined : 'form-fill-title'}
          aria-busy={!loadError}
        >
          <header className="modal__head">
            <div>
              <h2 id="form-fill-title">{template.name}</h2>
              <p>{template.description}</p>
            </div>
            <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div className="formsplit__placeholder" role="status">
            {loadError ? <p className="form__error">{loadError}</p> : <><Loader2 size={16} className="spin" aria-hidden="true" /> Loading form…</>}
          </div>
        </div>
      </Frame>
    )
  }

  return <FormFillEditor template={loaded} onSave={onSave} onClose={onClose} saveLabel={saveLabel} workspace={workspace} />
}

// Fill a template with the PDF beside it, updating as you type; then download it or file it
// under Documents. On a phone the form and the preview take turns (Form / Preview).
function FormFillEditor({ template, onSave, onClose, saveLabel, workspace }) {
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
  async function buildPdf() {
    setTried(true)
    if (!valid) {
      setPane('form')
      // Wait a frame so the form pane is visible on a phone before it takes focus.
      const first = Object.keys(errors).find((key) => errors[key])
      requestAnimationFrame(() => formRef.current?.elements.namedItem(first)?.focus?.())
      return null
    }
    const v = trimValues(values)
    const { pdfFileName, renderFormPdf } = await import('../utils/pdf.js')
    const blob = await renderFormPdf(template, v)
    return { blob, name: pdfFileName(template.title(v)), values: v }
  }

  async function download() {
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
      if (mounted.current) {
        setFailed(
          preview.failed === 'load'
            ? "Couldn't load the PDF tools. Reload the page and try again."
            : "Couldn't build the PDF. Check the fields and try again.",
        )
      }
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    setFailed('')
    try {
      const pdf = await buildPdf()
      if (!pdf || !mounted.current) return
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
      if (mounted.current) setFailed(err instanceof Error && err.message ? err.message : "Couldn't save the document. Try again.")
    } finally {
      if (mounted.current) setBusy(false)
    }
  }

  function renderField(field) {
    return (
      <FormField
        key={field.key ?? field.label}
        field={field}
        value={values[field.key]}
        values={values}
        error={tried && errors[field.key]}
        onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
      />
    )
  }

  const status = preview.failed === 'load' ? (
    <>
      Couldn't load the preview. Check your connection, then
      <button type="button" className="linkbtn" onClick={() => window.location.reload()}>reload the page</button>
      (what you typed here will be lost).
    </>
  ) : preview.failed ? (
    "Preview couldn't update. Keep typing or check the fields."
  ) : preview.building ? (
    <><Loader2 size={13} className="spin" aria-hidden="true" /> Updating preview…</>
  ) : (
    'Live preview · updates as you type'
  )

  return (
    <Frame workspace={workspace} onClose={onClose}>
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
            <X size={20} aria-hidden="true" />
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
              <div className="formsplit__placeholder">{preview.failed ? 'No preview yet.' : 'Building the preview…'}</div>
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
            <FileUp size={15} aria-hidden="true" /> {busy ? 'Building PDF…' : saveLabel}
          </button>
        </footer>
      </form>
    </Frame>
  )
}
