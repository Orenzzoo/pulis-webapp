import { deptColor, deptInitials } from '../../../utils/messages.js'

// Round department badge for the chat list, thread header and incoming messages.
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
