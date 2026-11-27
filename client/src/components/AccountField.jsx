import { useId } from 'react'

export default function AccountField({ label, optional = false, error, hint, ...inputProps }) {
  const id = useId()
  const message = error || hint

  return (
    <div className={`account-field${error ? ' is-invalid' : ''}`}>
      <label htmlFor={id}>{label}{optional && <span className="form__opt"> (optional)</span>}</label>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={message ? `${id}-message` : undefined} {...inputProps} />
      {error ? <em id={`${id}-message`}>{error}</em> : hint && <small id={`${id}-message`}>{hint}</small>}
    </div>
  )
}
