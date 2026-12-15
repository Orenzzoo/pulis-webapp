// Focus helpers for the Concept B list + inspector (components/records/RecordLayout.jsx).

// Which layout the inspector is in, read back from the CSS: 'sheet' (tablet, over the list with a
// scrim), 'page' (phone, the list hidden) or 'column' (beside the list).
export function inspectorMode(page) {
  if (!page) return 'column'
  const scrim = page.querySelector('.recmod__scrim')
  if (scrim && getComputedStyle(scrim).display !== 'none') return 'sheet'
  const list = page.querySelector('.recmod__list')
  if (list && getComputedStyle(list).display === 'none') return 'page'
  return 'column'
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Elements Tab can reach inside `root`, in order, skipping hidden ones (the phone's Back button).
export function focusableIn(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
}

// Where Tab should go to stay inside the sheet, or null to let the browser move on as usual.
// `items` are the sheet's tab stops; `active` the focused element; `inside` whether it is in the
// sheet (its heading, focused on open, is inside but not a tab stop).
export function trapTab(items, active, backwards, inside) {
  if (!items.length) return null
  const first = items[0]
  const last = items.at(-1)
  if (!inside) return backwards ? last : first
  const index = items.indexOf(active)
  if (backwards) return index <= 0 ? last : null
  return index === items.length - 1 ? first : null
}

// After an action removes the button that had focus (approve, return, acknowledge), put focus on
// the record's heading so it isn't lost to the page. `from` is any element inside the record panel.
export function focusRecordHeading(from) {
  const heading = from?.closest('.detail')?.querySelector('h2')
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
  heading.focus({ preventScroll: true })
}
