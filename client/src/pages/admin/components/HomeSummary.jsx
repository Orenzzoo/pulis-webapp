import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { NOT_MARKED } from '../utils/attendance.js'

const attendancePath = '/admin/attendance'

// Two different numbers live here and are never mixed: "On duty now" is people marked on duty for a
// shift that is running now; Not marked, Absent and AWOL are today's roll-call totals.
export default function HomeSummary({ rosterSize, shiftCount, onDutyNow, rollCall }) {
  const share = (count) => Math.round(100 * count / Math.max(1, rosterSize))

  return (
    <section className="card home-summary" aria-label="Personnel summary">
      <dl>
        <div><dt>Active personnel</dt><dd className="home-value">{rosterSize}</dd><dd className="home-note">Across {shiftCount} {shiftCount === 1 ? 'batch' : 'batches'}</dd></div>
        <div><dt>On duty now</dt><dd className="home-value">{onDutyNow}</dd><dd className="home-note">On shifts running now</dd></div>
        <div><dt>Not marked</dt><dd className="home-value">{rollCall[NOT_MARKED]}</dd><dd><Link className="home-link" to={attendancePath}>Mark attendance <ArrowRight size={13} aria-hidden="true" /></Link></dd></div>
        <div><dt>Absent</dt><dd className="home-value">{rollCall.absent}</dd><dd className="home-note">{share(rollCall.absent)}% of roster</dd></div>
        <div><dt>AWOL</dt><dd className={'home-value' + (rollCall.awol ? ' home-critical' : '')}>{rollCall.awol}</dd><dd className="home-note">{rollCall.awol ? <a className="home-link" href="#personnel-issues">Needs follow-up <ArrowRight size={13} aria-hidden="true" /></a> : 'None today'}</dd></div>
      </dl>
    </section>
  )
}
