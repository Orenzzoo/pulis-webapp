import { useEffect, useRef, useState } from 'react'
import { trimValues } from './forms.js'

// Rebuilds the form's PDF a moment after typing stops, for the live preview beside the form.
// Keeps showing the last good PDF while the next one builds, and drops results that come back
// out of order (an older, slower build never replaces a newer one).
// `failed` is '' when fine, 'load' when pdf-lib itself couldn't be fetched (the dev server
// stopped, or a new version was deployed under this page) and 'build' when the PDF failed.
// A failed module load is remembered by the browser, so only a page reload fixes 'load'.
export function usePdfPreview(template, values, delayMs = 450) {
  const [url, setUrl] = useState(null)
  const [building, setBuilding] = useState(false)
  const [failed, setFailed] = useState('')
  const latest = useRef(0)
  const current = useRef(null) // the URL on screen, so it can be freed when replaced or closed

  useEffect(() => {
    const run = ++latest.current
    const timer = setTimeout(async () => {
      setBuilding(true)
      try {
        // pdf-lib is big, so it only loads once a form is open.
        let renderFormPdf
        try {
          ;({ renderFormPdf } = await import('./pdf.js'))
        } catch (err) {
          err.loading = true
          throw err
        }
        const blob = await renderFormPdf(template, trimValues(values))
        if (run !== latest.current) return
        if (current.current) URL.revokeObjectURL(current.current)
        current.current = URL.createObjectURL(blob)
        setUrl(current.current)
        setFailed('')
      } catch (err) {
        console.error(err)
        if (run === latest.current) setFailed(err.loading ? 'load' : 'build')
      } finally {
        if (run === latest.current) setBuilding(false)
      }
    }, delayMs)
    return () => clearTimeout(timer)
  }, [template, values, delayMs])

  useEffect(() => {
    return () => {
      // Invalidate any in-flight build so it won't create an orphaned Blob URL after unmount.
      latest.current += 1
      if (current.current) {
        URL.revokeObjectURL(current.current)
        current.current = null
      }
    }
  }, [])

  return { url, building, failed }
}
