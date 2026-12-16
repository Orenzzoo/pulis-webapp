import { useEffect, useLayoutEffect, useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { focusableIn, inspectorMode, trapTab } from '../../utils/recordFocus.js'
import '../../styles/record-module.css'

// Concept B list + inspector page, shared by Requests and Documents. The inspector is a column
// beside the list on wide screens, a sheet over it on tablets and the whole page on phones (the
// widths are container queries in record-module.css, so the sidebar's width counts; the code
// reads the mode back from the layout instead of repeating the widths).
// Focus follows the record: opening one, by a click or a link straight to it (?id=), moves focus
// to its heading; closing it returns focus to its row (`data-record-id`). The tablet sheet is
// modal: Tab stays inside it, the list behind it is inert, Escape closes it (phones too).
export default function RecordLayout({ head, banner, children, inspector, selectedId, onClose, empty, listLabel, className }) {
  const page = useRef(null)
  const panel = useRef(null)
  // The record actually on screen: with live data the inspector can appear after the page does.
  const shownId = inspector ? selectedId : null
  const previous = useRef(null)

  useLayoutEffect(() => {
    const before = previous.current
    previous.current = shownId
    if (shownId && shownId !== before) {
      const heading = panel.current?.querySelector('h2')
      if (!heading) return
      if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
      heading.focus({ preventScroll: inspectorMode(page.current) === 'column' })
    } else if (!shownId && before) {
      // The row may be filtered out by now; fall back to the list itself.
      const row = page.current?.querySelector(`[data-record-id="${CSS.escape(before)}"]`)
      ;(row ?? page.current?.querySelector('.recmod__list'))?.focus({ preventScroll: true })
    }
  }, [shownId])

  // Sheet semantics follow the layout, which changes with the window and the sidebar.
  useLayoutEffect(() => {
    const main = page.current
    if (!shownId || !main) return
    function sync() {
      const sheet = inspectorMode(main) === 'sheet'
      const box = panel.current
      if (box) {
        if (sheet) {
          box.setAttribute('role', 'dialog')
          box.setAttribute('aria-modal', 'true')
          box.setAttribute('aria-label', 'Details')
        } else {
          box.removeAttribute('role')
          box.removeAttribute('aria-modal')
          box.removeAttribute('aria-label')
        }
      }
      const list = main.querySelector('.recmod__list')
      if (list) list.inert = sheet
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(main)
    return () => {
      observer.disconnect()
      const list = main.querySelector('.recmod__list')
      if (list) list.inert = false
    }
  }, [shownId])

  useEffect(() => {
    if (!shownId) return
    function onKey(event) {
      if (event.defaultPrevented) return
      // A dialog opened from the inspector (sign-off, attachment preview, a form) handles its own keys.
      if (document.querySelector('dialog[open], .modal')) return
      const mode = inspectorMode(page.current)
      if (event.key === 'Escape' && mode !== 'column') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'Tab' && mode === 'sheet' && panel.current) {
        const target = trapTab(focusableIn(panel.current), document.activeElement, event.shiftKey, panel.current.contains(document.activeElement))
        if (target) {
          event.preventDefault()
          target.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shownId, onClose])

  return (
    <main className={`recmod${inspector ? ' has-sel' : ''}${className ? ` ${className}` : ''}`} ref={page}>
      <div className="recmod__wrap">
        {head}
        {banner}
        <div className="recmod__ws">
          <section className="card recmod__list" aria-label={listLabel} tabIndex={-1}>
            {children}
          </section>
          {inspector ? (
            <>
              <button type="button" className="recmod__scrim" aria-label="Close details" tabIndex={-1} onClick={onClose} />
              <div className="recmod__inspector" ref={panel}>
                <button type="button" className="btn btn--ghost recmod__back" onClick={onClose}>
                  <ArrowLeft size={16} aria-hidden="true" /> Back to list
                </button>
                {inspector}
              </div>
            </>
          ) : (
            <div className="card recmod__placeholder" aria-hidden="true">{empty}</div>
          )}
        </div>
      </div>
    </main>
  )
}
