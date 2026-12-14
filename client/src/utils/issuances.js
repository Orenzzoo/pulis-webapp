// Memos and orders the Chief of Police issues to departments. An issued document carries
// `recipients: [{ dept, acknowledgedAt, acknowledgedBy }]`; other documents have none.

// What the Chief can issue, by document type id.
export const ISSUE_TYPES = ['memorandum', 'special_order', 'directive']

export const isIssued = (doc) => (doc.recipients?.length ?? 0) > 0

export function recipientOf(doc, dept) {
  return doc.recipients?.find((r) => r.dept === dept)
}

export const needsAcknowledging = (doc, dept) => Boolean(recipientOf(doc, dept) && !recipientOf(doc, dept).acknowledgedAt)

// History line for issuing, the same words the database writes.
export function issueNote(to, departments) {
  return to.length === departments.length ? 'Issued to all departments' : `Issued to ${to.join(', ')}`
}

export function ackCount(doc) {
  return doc.recipients.filter((r) => r.acknowledgedAt).length
}
