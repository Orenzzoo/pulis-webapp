import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ChevronRight, X } from 'lucide-react'
import InterventionModal from './components/InterventionModal.jsx'
import InterventionForm from './components/InterventionForm.jsx'
import MessageBox from '../../components/MessageBox.jsx'
import { useOpsStore } from './store/useOpsStore.js'
import { blankForm, fmtDuration, formToReport, isOngoing, loginMessage, sectorLabel } from './utils/interventions.js'
import './Interventions.css'

const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString()
const clock = (iso) => new Date(iso).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })

function TeamList({ title, items, empty, onOpen, moreTo }) {
  return (
    <section className="card teamlist">
      <header className="card__head teamlist__head">
        <h2 className="card__title">
          {title}
          <span className="card__count">{items.length}</span>
        </h2>
        {moreTo && (
          <Link className="card__link" to={moreTo}>
            View all <ArrowRight size={14} />
          </Link>
        )}
      </header>
      {items.length === 0 ? (
        <p className="teamlist__empty">{empty}</p>
      ) : (
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <button onClick={() => onOpen(i.id)}>
                <span className={`teamlist__dot ${isOngoing(i) ? 'is-out' : ''}`} />
                <span className="teamlist__main">
                  <strong>{sectorLabel(i)} · {i.activity}</strong>
                  <small>{i.location}</small>
                  <small>
                    {isOngoing(i)
                      ? `Out since ${clock(i.startAt)} · ${fmtDuration(i.startAt)}`
                      : `${clock(i.startAt)}–${clock(i.endAt)} · ${i.teamLeader}`}
                  </small>
                </span>
                <ChevronRight size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function InterventionsPage() {
  const store = useOpsStore()
  const { interventions, sectors, activities, roster, station } = store
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState(() => blankForm(interventions[0]?.commander ?? ''))
  const [logged, setLogged] = useState(null) // the report just saved, for the success banner

  const selected = interventions.find((i) => i.id === params.get('id'))
  const out = interventions.filter(isOngoing).sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
  const backToday = interventions.filter((i) => !isOngoing(i) && isToday(i.endAt))

  async function save(report) {
    const item = await store.logIntervention(report)
    setLogged(item)
    setForm(blankForm(report.commander))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="ops">
      <header className="page-head">
        <div>
          <h1>Police intervention report</h1>
          <p>Fill this in when a team heads out. PULIS writes the group-chat report; copy it into Viber.</p>
        </div>
      </header>

      <div className="ops__grid">
        <div className="ops__main">
          {logged && (
            <section className="card ops__done" role="status">
              <header>
                <CheckCircle2 size={20} />
                <div>
                  <strong>{logged.id} logged: {sectorLabel(logged)}, {logged.activity}</strong>
                  <small>Copy the report below into the group chat. Log the team out from "Out now" when they're back.</small>
                </div>
                <button className="modal__close" onClick={() => setLogged(null)} aria-label="Dismiss">
                  <X size={18} />
                </button>
              </header>
              <MessageBox title="Log-in report" text={loginMessage(logged, station)} />
            </section>
          )}

          <InterventionForm
            value={form}
            onChange={setForm}
            sectors={sectors}
            activities={activities}
            roster={roster}
            onAddSector={store.addSector}
            onSave={save}
          />
        </div>

        <aside className="ops__side">
          <MessageBox title="Group-chat preview" text={loginMessage(formToReport(form), station)} />
          <TeamList title="Out now" items={out} empty="No team is out right now." onOpen={(id) => setParams({ id })} />
          <TeamList
            title="Back today"
            items={backToday}
            empty="No team has logged out yet today."
            onOpen={(id) => setParams({ id })}
            moreTo="/operations/reports"
          />
        </aside>
      </div>

      {selected && (
        <InterventionModal
          item={selected}
          station={station}
          onLogOut={(endAt, remarks) => store.logOutIntervention(selected.id, endAt, remarks)}
          onClose={() => setParams({})}
        />
      )}
    </main>
  )
}
