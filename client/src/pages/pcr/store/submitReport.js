// Submitting a PCR report is two steps: the write (submit_pcr_report) and a reload of the list.
// Only the write decides whether the report was submitted. If it fails, this throws and the form
// keeps the draft. If the write is acknowledged but the reload fails, the report is still
// submitted: this returns the report as it was sent (the existing fallback), marked
// `refreshFailed`, plus the reload error, so the page can say the list is behind instead of
// suggesting the report be sent again.
export async function submitThenRefresh(fields, { submit, refresh, now = () => new Date() }) {
  const dbId = await submit(fields)
  const fallback = { ...fields, id: dbId, dbId, submittedAt: now().toISOString() }
  try {
    const next = await refresh()
    return { report: next.reports.find((r) => r.dbId === dbId) ?? fallback, refreshError: '' }
  } catch (err) {
    return { report: { ...fallback, refreshFailed: true }, refreshError: err?.message || 'The report list could not be reloaded.' }
  }
}

// The notice shown when the write succeeded but the list did not reload.
export const refreshNotice = (error) =>
  `Report submitted. The report list couldn't refresh (${error}), so it may not show yet. Don't submit it again; the list updates when the connection is back.`
