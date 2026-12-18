// Brings a just-submitted report's confirmation heading on screen and focuses it.
//
// It waits for the next task on purpose. When the person comes back with the browser's Back
// button, React renders this page (and runs its effects) inside the popstate event, and the
// browser then restores the scroll position it saved for this page, in that same task. Scrolling
// from the effect would be undone by that restore (Codex measured the heading 101px above the
// screen). In the next task the restore is done, and reading the heading's position lays out the
// page as it is now, Preview pane included. A timer rather than an animation frame, so it also
// runs in a tab that isn't painting.
//
// The heading's CSS scroll-margin (PcrModule.css) says how much of the top is covered by the sticky
// shell header and, on a phone, the pinned Write/Preview switch. A heading already clear of those
// stays put; otherwise it is scrolled to just below them.
export function isClear(rect, { marginTop, marginBottom, viewportHeight }) {
  return rect.top >= marginTop && rect.bottom <= viewportHeight - marginBottom
}

export function revealConfirmation(heading, onRevealed, win = window) {
  let timer = win.setTimeout(() => {
    timer = 0
    heading.focus({ preventScroll: true })
    const style = win.getComputedStyle(heading)
    const clear = isClear(heading.getBoundingClientRect(), {
      marginTop: parseFloat(style.scrollMarginTop) || 0,
      marginBottom: parseFloat(style.scrollMarginBottom) || 0,
      viewportHeight: win.innerHeight,
    })
    if (!clear) heading.scrollIntoView({ block: 'start' })
    onRevealed()
  }, 0)
  // Leaving before then: nothing is focused or marked shown, so the next visit reveals it.
  return () => {
    if (timer) win.clearTimeout(timer)
  }
}
