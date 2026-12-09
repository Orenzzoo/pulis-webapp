// Prefills that hold real names or numbers copied from the station's own papers live in
// data/forms/local/<form id>.local.js, which git ignores: real personnel data never goes in the
// repo (CLAUDE.md). Each file default-exports { fieldKey: value }. With no file, the form starts
// with its normal defaults.
const FILES =
  typeof import.meta.glob === 'function'
    ? import.meta.glob('./local/*.local.js', { eager: true, import: 'default' })
    : {}

// A list kept out of git the same way: local/<name>.local.js default-exports an array (e.g. the
// station's duty investigators). With no file, `fallback` (made-up names) is used.
export function localList(name, fallback) {
  return FILES[`./local/${name}.local.js`] ?? fallback
}

export function withLocalDefaults(template) {
  const local = FILES[`./local/${template.id}.local.js`]
  if (!local) return template
  return {
    ...template,
    fields: template.fields.map((f) => (f.key in local ? { ...f, default: local[f.key] } : f)),
  }
}
