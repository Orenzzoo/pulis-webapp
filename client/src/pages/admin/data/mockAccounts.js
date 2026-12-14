// Placeholder accounts aligned 1:1 with Home's 56 active personnel (+ 2 disabled accounts).
// Names, emails and phone numbers are made up.
import { PERSONNEL } from './mockAdmin.js'
import { ACCOUNT_DEPARTMENTS, departmentRole } from '../utils/accounts.js'

const CORE_SEEDS = [
  {
    username: 'admin.staff', rank: 'PSSg', firstName: 'Admin', lastName: 'Staff',
    email: 'admin.staff@pulis.local', mobile: '09171234501', department: 'Admin Dept',
    isSelf: true, mustReset: false, lastLogin: 'Today, 2:10 PM', createdAt: 'Nov 10, 2026',
    history: [
      { action: 'Account created', by: 'System Admin', at: 'Nov 10, 2026 · 8:00 AM' },
      { action: 'Signed in', by: 'PSSg Admin Staff', at: 'Today · 2:10 PM' },
    ],
  },
  {
    username: 'ops.staff', rank: 'PMSg', firstName: 'Ops', lastName: 'Staff',
    email: 'ops.staff@pulis.local', mobile: '09171234502', department: 'Operations Dept',
    isSelf: false, mustReset: false, lastLogin: 'Today, 1:42 PM', createdAt: 'Nov 10, 2026',
    history: [
      { action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 10, 2026 · 8:15 AM' },
      { action: 'Signed in', by: 'PMSg Ops Staff', at: 'Today · 1:42 PM' },
    ],
  },
  {
    username: 'pcr.staff', rank: 'PCpl', firstName: 'PCR', lastName: 'Staff',
    email: 'pcr.staff@pulis.local', mobile: '09171234503', department: 'PCR Dept',
    isSelf: false, mustReset: false, lastLogin: 'Yesterday, 5:04 PM', createdAt: 'Nov 10, 2026',
    history: [
      { action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 10, 2026 · 8:20 AM' },
      { action: 'Signed in', by: 'PCpl PCR Staff', at: 'Yesterday · 5:04 PM' },
    ],
  },
  {
    username: 'chief', rank: 'PCol', firstName: 'Station', lastName: 'Chief',
    email: 'chief@pulis.local', mobile: '09171234504', department: 'Office of the Chief',
    isSelf: false, mustReset: false, lastLogin: 'Today, 9:00 AM', createdAt: 'Nov 10, 2026',
    history: [
      { action: 'Account created', by: 'System Admin', at: 'Nov 10, 2026 · 8:05 AM' },
      { action: 'Signed in', by: 'PCol Station Chief', at: 'Today · 9:00 AM' },
    ],
  },
  {
    username: 'logistics.staff', rank: 'PSMS', firstName: 'Carlo', lastName: 'Lim',
    email: 'c.lim@pulis.local', mobile: '09171234505', department: 'Logistics Dept',
    isSelf: false, mustReset: true, lastLogin: "Hasn't signed in yet", createdAt: 'Dec 5, 2026',
    history: [{ action: 'Account created (temporary password)', by: 'PSSg Admin Staff', at: 'Dec 5, 2026 · 10:30 AM' }],
  },
  {
    username: 'clearance.staff', rank: 'NUP', firstName: 'Joy', lastName: 'Rivera',
    email: 'j.rivera@pulis.local', mobile: '09171234506', department: 'Police Clearance Dept',
    isSelf: false, mustReset: false, lastLogin: 'Dec 4, 2026', createdAt: 'Nov 28, 2026',
    history: [{ action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 28, 2026 · 9:10 AM' }],
  },
  {
    username: 'toc.staff', rank: 'Pat', firstName: 'Mark', lastName: 'Flores',
    email: 'm.flores@pulis.local', mobile: '09171234507', department: 'TOC Dept',
    isSelf: false, mustReset: false, lastLogin: 'Dec 6, 2026', createdAt: 'Nov 28, 2026',
    history: [{ action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 28, 2026 · 9:15 AM' }],
  },
  {
    username: 'inves.staff', rank: 'PSSg', firstName: 'Juan', lastName: 'Reyes',
    email: 'j.reyes@pulis.local', mobile: '09171234508', department: 'Inves Dept',
    isSelf: false, mustReset: false, lastLogin: 'Dec 6, 2026', createdAt: 'Nov 29, 2026',
    history: [{ action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 29, 2026 · 1:05 PM' }],
  },
  {
    username: 'hrau.staff', rank: 'PEMS', firstName: 'Ana', lastName: 'Aquino',
    email: 'a.aquino@pulis.local', mobile: '09171234509', department: 'HRAU Dept',
    isSelf: false, mustReset: false, lastLogin: 'Dec 5, 2026', createdAt: 'Nov 12, 2026',
    history: [{ action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 12, 2026 · 11:00 AM' }],
  },
  {
    username: 'wcpd.staff', rank: 'PCpl', firstName: 'Grace', lastName: 'Torres',
    email: 'wcpd.staff@pulis.local', mobile: '09171234510', department: 'WCPD Dept',
    isSelf: false, mustReset: false, lastLogin: 'Dec 6, 2026', createdAt: 'Nov 14, 2026',
    history: [{ action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 14, 2026 · 2:15 PM' }],
  },
]

const LAST_SEEN = [
  'Today, 11:20 AM', 'Today, 8:05 AM', 'Yesterday, 4:30 PM',
  'Dec 5, 2026', 'Dec 4, 2026', "Hasn't signed in yet",
]

const UNIT_CYCLE = ACCOUNT_DEPARTMENTS.filter((d) => d.name !== 'Office of the Chief')

function splitName(fullName) {
  const parts = fullName.trim().split(/\s+/)
  return [parts[0] ?? '', parts.slice(1).join(' ') || parts[0] || '']
}

export const ACCOUNTS = (() => {
  const used = new Set(CORE_SEEDS.map((c) => c.username))
  const list = PERSONNEL.map((person, i) => {
    const id = `U-${String(i + 1).padStart(3, '0')}`
    if (i < CORE_SEEDS.length) {
      const seed = CORE_SEEDS[i]
      return {
        id,
        personnelId: person.id,
        role: departmentRole(seed.department),
        status: 'active',
        ...seed,
      }
    }

    const [firstName, lastName] = splitName(person.name)
    const dept = UNIT_CYCLE[i % UNIT_CYCLE.length]
    const base = `${firstName[0].toLowerCase()}.${lastName.toLowerCase().replace(/\s+/g, '')}`
    let username = base
    let suffix = 2
    while (used.has(username)) username = `${base}${suffix++}`
    used.add(username)

    const lastLogin = LAST_SEEN[i % LAST_SEEN.length]
    return {
      id,
      personnelId: person.id,
      username,
      rank: person.rank,
      firstName,
      lastName,
      email: `${username}@pulis.local`,
      mobile: `0917${String(2000000 + i * 137).slice(0, 7)}`,
      department: dept.name,
      role: dept.role,
      status: 'active',
      mustReset: lastLogin === "Hasn't signed in yet",
      isSelf: false,
      lastLogin,
      createdAt: 'Nov 15, 2026',
      history: [{ action: 'Account created', by: 'PSSg Admin Staff', at: 'Nov 15, 2026 · 9:00 AM' }],
    }
  })

  // Two disabled historical accounts so the Disabled tab can be tested while Active matches Home (56).
  list.push(
    {
      id: 'U-057',
      personnelId: 'P-0998',
      username: 'r.pascual',
      rank: 'PCpl',
      firstName: 'Ramon',
      lastName: 'Pascual',
      email: 'r.pascual@pulis.local',
      mobile: '09171234557',
      department: 'Logistics Dept',
      role: 'Logistics',
      status: 'inactive',
      mustReset: false,
      isSelf: false,
      lastLogin: 'Nov 18, 2026',
      createdAt: 'Oct 10, 2026',
      history: [
        { action: 'Account created', by: 'PSSg Admin Staff', at: 'Oct 10, 2026 · 9:00 AM' },
        { action: 'Account disabled (transferred)', by: 'PSSg Admin Staff', at: 'Nov 22, 2026 · 4:10 PM' },
      ],
    },
    {
      id: 'U-058',
      personnelId: 'P-0999',
      username: 'l.mercado',
      rank: 'Pat',
      firstName: 'Liza',
      lastName: 'Mercado',
      email: 'l.mercado@pulis.local',
      mobile: '09171234558',
      department: 'Operations Dept',
      role: 'Operations',
      status: 'inactive',
      mustReset: false,
      isSelf: false,
      lastLogin: 'Nov 12, 2026',
      createdAt: 'Oct 14, 2026',
      history: [
        { action: 'Account created', by: 'PSSg Admin Staff', at: 'Oct 14, 2026 · 8:30 AM' },
        { action: 'Account disabled', by: 'PSSg Admin Staff', at: 'Nov 19, 2026 · 2:15 PM' },
      ],
    },
  )

  return list
})()
