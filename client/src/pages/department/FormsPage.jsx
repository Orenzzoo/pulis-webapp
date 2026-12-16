import { useNavigate, useSearchParams } from 'react-router-dom'
import FormFillModal from '../admin/components/FormFillModal.jsx'
import FormsView from '../admin/components/FormsView.jsx'
import { useRecords } from '../../records/useRecords.js'
import { useSession } from '../../session/useSession.js'
import '../admin/Requests.css' // shared toolbar and card styles
import '../admin/Documents.css' // form cards and the fill-in modal

// Forms tab for a department with its own forms (data/departmentForms.js): the same cards and
// fill-in modal Admin uses. Saving files the PDF under this department's Documents and opens it
// there; Download PDF and the preview's print button work as they do for Admin.
export default function FormsPage({ forms, base }) {
  const { docTypes, addDocument } = useRecords()
  const { account } = useSession()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const template = forms.templates.find((t) => t.id === params.get('form'))
  const typeLabel = (id) => docTypes.find((t) => t.id === id)?.label ?? id

  async function save(fields, file) {
    const doc = await addDocument(fields, file)
    navigate(doc?.id ? `${base}?id=${doc.id}` : base)
  }

  return (
    <main className="requests documents">
      <header className="page-head requests__head">
        <div>
          <h1>Forms</h1>
          <p>Fill out {account.department}'s forms, then print, download or save them to Documents.</p>
        </div>
      </header>

      <FormsView
        templates={forms.templates}
        categories={forms.categories}
        typeLabel={typeLabel}
        onOpen={(id) => setParams({ form: id })}
      />

      {template && (
        <FormFillModal key={template.id} template={template} onSave={save} onClose={() => setParams({})} />
      )}
    </main>
  )
}
