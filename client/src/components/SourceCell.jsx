import DeptAvatar from './DeptAvatar.jsx'

// Table cell saying where a record came from: department badge, name, and how it got here.
export default function SourceCell({ dept, how }) {
  return (
    <span className="reqtable__dept source" role="cell">
      <DeptAvatar dept={dept} size={28} />
      <span className="source__text">
        <span>{dept}</span>
        {how && <small>{how}</small>}
      </span>
    </span>
  )
}
