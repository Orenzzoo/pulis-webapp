import { deptColor, deptInitials } from '../utils/messages.js'
import '../styles/activity.css'

// Round department badge in Messages and in the Documents tables (where a record came from).
export default function DeptAvatar({ dept, size = 44 }) {
  return (
    <span
      className="deptavatar"
      aria-hidden="true"
      style={{ width: size, height: size, background: deptColor(dept), fontSize: size * 0.34 }}
    >
      {deptInitials(dept)}
    </span>
  )
}
