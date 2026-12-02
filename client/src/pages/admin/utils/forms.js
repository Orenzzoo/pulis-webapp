// Value helpers for the fill-in form (FormFillModal).

// Empty values for every field: '' for inputs, `rows` blank rows for tables.
export function blankValues(template, today) {
  const entries = template.fields
    .filter((f) => f.key)
    .map((f) => {
      if (f.type === 'table') {
        const blank = Object.fromEntries(f.columns.map((c) => [c.key, '']))
        return [f.key, Array.from({ length: f.rows }, (_, i) => ({ ...blank, ...f.defaults?.[i] }))]
      }
      return [f.key, f.today ? today : (f.default ?? '')]
    })
  return Object.fromEntries(entries)
}

// Trim text, including every table cell.
export function trimValues(values) {
  const trim = (v) =>
    Array.isArray(v)
      ? v.map((row) => Object.fromEntries(Object.entries(row).map(([k, cell]) => [k, cell.trim()])))
      : v.trim()
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, trim(v)]))
}
