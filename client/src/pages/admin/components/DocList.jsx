import { ArrowRight, FileText } from 'lucide-react'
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
  icon: Icon = FileText,
  empty = 'Nothing here yet.',
  className = '',
}) {
  const shown = limit ? items.slice(0, limit) : items
  return (
    <section className={`card ${className}`}>
      <header className="card__head">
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

      {shown.length === 0 ? (
        <p className="card__empty">{empty}</p>
      ) : (
        <ul className="doclist">
          {shown.map((item) => (
            <li key={item.id}>
              <button className="doclist__item" onClick={() => onSelect?.(item)} disabled={!onSelect}>
                <span className="doclist__icon">
                  <Icon size={16} />
                </span>
                <span className="doclist__text">
                  <strong>{item.title}</strong>
                  <small>{renderMeta(item)}</small>
                </span>
                {renderTag?.(item)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
