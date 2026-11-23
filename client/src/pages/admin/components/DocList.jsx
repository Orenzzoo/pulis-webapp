import { FileText } from 'lucide-react'
import { Link } from 'react-router-dom'

// Card list used by Upcoming Requests, Personnel Issues and Recent Uploads.
export default function DocList({
  title,
  items,
  limit,
  renderMeta,
  renderTag,
  onSelect,
  moreTo,
  empty = 'Nothing here yet.',
  className = '',
}) {
  const shown = limit ? items.slice(0, limit) : items
  return (
    <section className={`panel ${className}`}>
      <h3 className="panel__title">{title}</h3>
      {shown.length === 0 && <p className="panel__empty">{empty}</p>}
      <ul className="doclist">
        {shown.map((item) => (
          <li key={item.id}>
            <button className="doclist__item" onClick={() => onSelect?.(item)}>
              <FileText size={18} className="doclist__icon" />
              <span className="doclist__text">
                <strong>{item.title}</strong>
                <small>{renderMeta(item)}</small>
              </span>
              {renderTag?.(item)}
            </button>
          </li>
        ))}
      </ul>
      {moreTo ? (
        <Link className="panel__more" to={moreTo}>See More</Link>
      ) : (
        limit && items.length > limit && <button className="panel__more">See More</button>
      )}
    </section>
  )
}
