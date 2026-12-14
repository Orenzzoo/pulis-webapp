import { ChevronRight } from 'lucide-react'
import '../WorkspaceForms.css'

// The template's first section titles stand in for its layout on the paper thumbnail. Catalog
// entries carry them as `sections`, so the full form loads only when someone opens it.
const headingsOf = (template) => template.sections ?? (template.fields ?? []).filter((f) => f.type === 'section').slice(0, 3).map((f) => f.label)

export default function WorkspaceTemplates({ templates, onChoose, typeLabel }) {
  return (
    <section className="workspace-templates" aria-labelledby="template-chooser-title">
      <header className="template-heading">
        <h2 id="template-chooser-title">Choose a sample template</h2>
        <p>Use fictional information to create a PDF. Download it or save it to the document library for review.</p>
      </header>
      <ul className="template-grid">
        {templates.map((template) => {
          return (
            <li key={template.id}>
              <button
                type="button"
                className="template-choice"
                onClick={() => onChoose(template.id)}
                aria-label={`Use ${template.name} template`}
                aria-describedby={`template-purpose-${template.id}`}
              >
                <span className="template-mat" aria-hidden="true">
                  <span className="template-paper">
                    <span className="template-paper__mark">PULIS</span>
                    <strong>{template.name}</strong>
                    {headingsOf(template).map((label) => (
                      <span className="template-paper__section" key={label}>{label}<i /></span>
                    ))}
                  </span>
                </span>
                <span className="template-choice__body">
                  <span className="template-choice__type">{typeLabel(template.docType)}</span>
                  <strong>{template.name}</strong>
                  <span id={`template-purpose-${template.id}`}>{template.description}</span>
                  <span className="template-choice__action">Use template <ChevronRight size={15} aria-hidden="true" /></span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="template-sample-note">These templates demonstrate the workflow. Use approved station forms for official documents.</p>
    </section>
  )
}
