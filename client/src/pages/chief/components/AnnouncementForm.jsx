import { useState } from 'react'
import { Megaphone } from 'lucide-react'

const EMPTY = { title: '', body: '', priority: 'normal', to: 'all', depts: [] }

// Chief's compose box: title, message, normal/urgent, and all departments or chosen ones.
export default function AnnouncementForm({ departments, onPost }) {
  const [form, setForm] = useState(EMPTY)
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const set = (key) => (e) => {
    setSubmitError('')
    setForm((f) => ({ ...f, [key]: e.target.value }))
  }
  const toggle = (dept) => {
    setSubmitError('')
    setForm((f) => ({ ...f, depts: f.depts.includes(dept) ? f.depts.filter((d) => d !== dept) : [...f.depts, dept] }))
  }

  const errors = {
    title: !form.title.trim() && 'Give it a short title',
    body: !form.body.trim() && 'Write the announcement',
    depts: form.to === 'some' && form.depts.length === 0 && 'Pick at least one department',
  }
  const err = (key) => tried && errors[key]

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setTried(true)
    setSubmitError('')
    if (Object.values(errors).some(Boolean)) return
    // Keep the station's department order, whatever order they were ticked in.
    const audience = form.to === 'all' ? 'all' : departments.filter((d) => form.depts.includes(d))
    setSaving(true)
    try {
      await onPost({ title: form.title, body: form.body, priority: form.priority, audience })
      setForm(EMPTY)
      setTried(false)
    } catch (err) {
      setSubmitError(err?.message || 'Could not send announcement.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card annform form" onSubmit={submit} noValidate>
      <h2 className="card__title">New announcement</h2>

      <label className={err('title') ? 'is-invalid' : ''}>
        Title
        <input value={form.title} onChange={set('title')} placeholder="e.g. Holiday security deployment" maxLength={120} />
        {err('title') && <em>{errors.title}</em>}
      </label>

      <label className={err('body') ? 'is-invalid' : ''}>
        Message
        <textarea rows={5} value={form.body} onChange={set('body')} placeholder="What should the departments know or do?" />
        {err('body') && <em>{errors.body}</em>}
      </label>

      <fieldset className="annform__group">
        <legend>Priority</legend>
        <div className="annform__choices">
          <label className={`annform__choice ${form.priority === 'normal' ? 'is-on' : ''}`}>
            <input type="radio" name="priority" value="normal" checked={form.priority === 'normal'} onChange={set('priority')} />
            Normal
          </label>
          <label className={`annform__choice annform__choice--urgent ${form.priority === 'urgent' ? 'is-on' : ''}`}>
            <input type="radio" name="priority" value="urgent" checked={form.priority === 'urgent'} onChange={set('priority')} />
            Urgent
          </label>
        </div>
      </fieldset>

      <fieldset className="annform__group">
        <legend>Send to</legend>
        <div className="annform__choices">
          <label className={`annform__choice ${form.to === 'all' ? 'is-on' : ''}`}>
            <input type="radio" name="to" value="all" checked={form.to === 'all'} onChange={set('to')} />
            All departments
          </label>
          <label className={`annform__choice ${form.to === 'some' ? 'is-on' : ''}`}>
            <input type="radio" name="to" value="some" checked={form.to === 'some'} onChange={set('to')} />
            Specific departments
          </label>
        </div>
        {form.to === 'some' && (
          <div className="annform__depts" role="group" aria-label="Departments">
            {departments.map((d) => (
              <label key={d} className={`annform__dept ${form.depts.includes(d) ? 'is-on' : ''}`}>
                <input type="checkbox" checked={form.depts.includes(d)} onChange={() => toggle(d)} />
                {d.replace(/ Dept$/, '')}
              </label>
            ))}
          </div>
        )}
        {err('depts') && <p className="form__error">{errors.depts}</p>}
      </fieldset>

      {submitError && <p className="form__error" role="alert">{submitError}</p>}

      <button type="submit" className="btn btn--primary annform__send" disabled={saving}>
        <Megaphone size={16} /> {saving ? 'Sending…' : 'Send announcement'}
      </button>
    </form>
  )
}
