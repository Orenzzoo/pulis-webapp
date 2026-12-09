import { useState } from 'react'
import { FilePen, Search } from 'lucide-react'

// Forms tab: every fillable form grouped by category, with a search box that matches
// the form's name, description and category. Every word typed must match.
export default function FormsView({ templates, categories, typeLabel, onOpen }) {
  const [query, setQuery] = useState('')
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = templates.filter((t) => {
    const text = `${t.name} ${t.description} ${t.category} ${typeLabel(t.docType)}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })

  return (
    <section className="requests__main formgroups" aria-label="Forms">
      <div className="formsearch">
        <label className="search">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search forms by name or category"
            aria-label="Search forms"
          />
        </label>
        {words.length > 0 && <small>{shown.length} of {templates.length} forms</small>}
      </div>

      {shown.length === 0 && (
        <div className="card empty">
          <p>No forms match "{query.trim()}".</p>
        </div>
      )}

      {categories.map((category) => {
        const forms = shown.filter((t) => t.category === category)
        if (forms.length === 0) return null
        return (
          <div key={category} className="formgroup">
            <h2 className="formgroup__title">{category}</h2>
            <div className="formgrid">
              {forms.map((t) => (
                <article key={t.id} className="card formcard">
                  <span className="formcard__icon">
                    <FilePen size={20} />
                  </span>
                  <div>
                    <h3>{t.name}</h3>
                    <p>{t.description}</p>
                    <small>{typeLabel(t.docType)} · {t.fieldCount ?? t.fields.filter((f) => f.type !== 'section').length} fields</small>
                  </div>
                  <button className="btn btn--primary btn--sm" onClick={() => onOpen(t.id)}>
                    Fill out
                  </button>
                </article>
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}
