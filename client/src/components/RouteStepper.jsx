import { Check, CornerUpLeft, Printer, Send } from 'lucide-react'
import '../styles/routes.css'

// Horizontal progress tracker for a document's path: round markers on a thick line that fills
// in as stops approve, like a delivery tracker. `steps`: [{ label, sub, state, kind }] where
//   state: 'done' | 'current' | 'returned' | 'todo'
//   kind:  'start' (sent) | 'stop' | 'end' (back to the sender)
export default function RouteStepper({ steps }) {
  // Fill the line up to the stop it's at now (or the last approved one).
  const lastDone = steps.reduce((n, s, i) => (s.state === 'done' ? i : n), 0)
  const current = steps.findIndex((s) => s.state === 'current' || s.state === 'returned')
  const reach = current > lastDone ? current : lastDone
  const fill = steps.length > 1 ? reach / (steps.length - 1) : 0

  return (
    <ol className="stepper" style={{ '--steps': steps.length, '--fill': fill }} aria-label="Path progress">
      {steps.map((s, i) => (
        <li key={i} className={`stepper__step is-${s.state}`} aria-current={s.state === 'current' ? 'step' : undefined}>
          <span className="stepper__marker">
            <Marker step={s} index={i} />
          </span>
          <strong className="stepper__label">{s.label}</strong>
          {s.sub && <small className="stepper__sub">{s.sub}</small>}
        </li>
      ))}
    </ol>
  )
}

function Marker({ step, index }) {
  if (step.state === 'returned') return <CornerUpLeft size={16} strokeWidth={2.5} />
  if (step.state === 'done') return <Check size={16} strokeWidth={3} />
  if (step.kind === 'start') return <Send size={14} />
  if (step.kind === 'end') return <Printer size={15} />
  return <span className="stepper__num">{index}</span>
}
