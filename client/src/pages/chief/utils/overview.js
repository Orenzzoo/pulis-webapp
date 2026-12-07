// Numbers for the Chief's station overview: one row per department.
import { isOverdue } from '../../../utils/date.js'

const OPEN = ['pending', 'in_progress']
const IN_REVIEW = ['in_review', 'validating']

// { dept, openRequests, overdue, inReview, lastUpload } per department, busiest first.
export function departmentRows(departments, requests, documents) {
  return departments
    .map((dept) => {
      const reqs = requests.filter((r) => r.department === dept && OPEN.includes(r.status))
      const docs = documents.filter((d) => d.department === dept)
      const last = docs.reduce((latest, d) => (!latest || d.createdAt > latest.createdAt ? d : latest), null)
      return {
        dept,
        openRequests: reqs.length,
        overdue: reqs.filter(isOverdue).length,
        inReview: docs.filter((d) => IN_REVIEW.includes(d.status)).length,
        lastUpload: last,
      }
    })
    .sort((a, b) => b.overdue - a.overdue || b.openRequests + b.inReview - (a.openRequests + a.inReview) || a.dept.localeCompare(b.dept))
}
