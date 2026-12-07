// Conversations between departments (placeholder data until the API). Names are made up.
// Document IDs point at DOCUMENTS in records/mockRecords.js.
import { threadKey } from '../utils/messages.js'
import stationPhoto from '../assets/station-bg.jpg' // sample photo attachment

// ISO timestamp `days` from today at hour:minute, so "Today"/"Yesterday" work on any date.
function at(days, hour, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

// Today's messages count back from now, so they're never in the future early in the morning.
function ago(minutes) {
  return new Date(Date.now() - minutes * 60000).toISOString()
}

const doc = (documentId) => ({ kind: 'document', documentId })

// [from, sender, days, hour, minute, body, attachments?]; days 'now' means `minute` minutes ago
function thread(a, b, rows, lastRead) {
  return [
    threadKey(a, b),
    {
      departments: [a, b],
      messages: rows.map(([from, sender, days, hour, minute, body, attachments = []]) => ({
        from, sender, at: days === 'now' ? ago(minute) : at(days, hour, minute), body, attachments,
      })),
      lastRead,
    },
  ]
}

const THREADS = [
  thread('Admin Dept', 'Operations Dept', [
    ['Operations Dept', 'PLt Navarro', -1, 16, 10, 'Good afternoon Admin. Can we get the December duty roster before Friday? We need it for the holiday deployment.'],
    ['Admin Dept', 'PSSg Admin Staff', -1, 16, 25, 'Noted, sir. We logged it as REQ-0230 and are preparing it now.'],
    ['Admin Dept', 'PSSg Admin Staff', -1, 16, 26, 'For reference, here is the holiday deployment directive.', [doc('DOC-547')]],
    ['Operations Dept', 'PLt Navarro', 'now', 0, 95, 'Thank you. We also uploaded the spot report from Brgy. Tungkong Mangga this morning.', [doc('DOC-551')]],
    ['Operations Dept', 'PLt Navarro', 'now', 0, 93, 'Please check if the format is OK.'],
  ], { 'Admin Dept': at(-1, 16, 26), 'Operations Dept': ago(93) }),

  thread('Admin Dept', 'HRAU Dept', [
    ['HRAU Dept', 'PEMS Aquino', -2, 11, 5, 'Uploaded the service record of PSSg Reyes for validation.', [doc('DOC-548')]],
    ['Admin Dept', 'PSSg Admin Staff', -1, 9, 15, 'Approved, sir. We will release it once Inves picks up the request.'],
    ['HRAU Dept', 'PMSg Castillo', 'now', 0, 40, 'Follow up on the leave records of PCpl Domingo. It was due yesterday.'],
  ], { 'Admin Dept': at(-1, 9, 15), 'HRAU Dept': ago(40) }),

  thread('Admin Dept', 'PCR Dept', [
    ['Admin Dept', 'PSSg Admin Staff', -5, 13, 0, 'Released the updated duty hours memo for desk officers.', [doc('DOC-544')]],
    ['PCR Dept', 'PCpl PCR Staff', -5, 13, 30, 'Received, thank you.'],
    ['PCR Dept', 'PCpl PCR Staff', -2, 16, 5, 'Our November accomplishment report is uploaded.', [doc('DOC-543')]],
    ['Admin Dept', 'PSSg Admin Staff', -1, 15, 10, 'Approved. Nice work on the photos.'],
    ['PCR Dept', 'PCpl PCR Staff', -1, 15, 40, 'Photo of the station front for the December bulletin.', [
      { kind: 'file', name: 'station-front.jpg', size: 294810, type: 'image/jpeg', url: stationPhoto },
    ]],
  ], { 'Admin Dept': at(-1, 15, 10), 'PCR Dept': at(-1, 15, 40) }),

  thread('Admin Dept', 'Logistics Dept', [
    ['Admin Dept', 'PSSg Admin Staff', -3, 15, 0, 'We declined the October fuel report. It needs the signed approval of your chief.'],
    ['Logistics Dept', 'PSMS Lim', -3, 15, 40, 'Copy. Will re-upload the signed copy this week.'],
  ], { 'Admin Dept': at(-3, 15, 40), 'Logistics Dept': at(-3, 15, 40) }),

  thread('Operations Dept', 'PCR Dept', [
    ['PCR Dept', 'PCpl Manalo', -1, 14, 0, 'Sir, can Operations send two personnel for the barangay safety forum on Saturday?'],
    ['Operations Dept', 'PLt Valdez', -1, 14, 35, 'We can spare two from Batch Bravo. Send us the venue and call time.'],
    ['PCR Dept', 'PCpl Manalo', 'now', 0, 60, 'Brgy. Muzon covered court, 8:00 AM. Thank you sir!'],
  ], { 'Operations Dept': at(-1, 14, 35), 'PCR Dept': ago(60) }),

  thread('Operations Dept', 'TOC Dept', [
    ['TOC Dept', 'Pat Flores', 'now', 0, 150, 'Heads up: road closure along Quirino Hwy from 10 PM for repairs. Please adjust the mobile patrol route.'],
  ], { 'TOC Dept': ago(150) }),

  thread('Office of the Chief', 'Admin Dept', [
    ['Office of the Chief', 'PCol Station Chief', -1, 18, 5, 'Please send the December duty roster to my office once it is approved.'],
    ['Admin Dept', 'PSSg Admin Staff', -1, 18, 20, 'Yes sir. Operations asked for it too; we will send it today.'],
  ], { 'Office of the Chief': at(-1, 18, 20), 'Admin Dept': at(-1, 18, 20) }),

  thread('PCR Dept', 'Police Clearance Dept', [
    ['Police Clearance Dept', 'NUP Rivera', -2, 10, 0, 'Can you post the new clearance office hours on the station page?'],
    ['PCR Dept', 'PCpl PCR Staff', -2, 10, 45, 'Posted. Sending you the link later.'],
  ], { 'PCR Dept': at(-2, 10, 45), 'Police Clearance Dept': at(-2, 10, 45) }),
]

let n = 0
for (const [, t] of THREADS) {
  for (const m of t.messages) m.id = `MSG-${String(++n).padStart(4, '0')}`
}

export const MESSAGE_THREADS = Object.fromEntries(THREADS)
