// Helpers and constants for Admin Account Management.
export const PAGE_SIZE = 10

export const RANKS_BY_HIERARCHY = [
  'PCol', 'PLtCol', 'PMaj', 'PCpt', 'PLt',
  'PEMS', 'PCMS', 'PSMS', 'PMSg', 'PSSg', 'PCpl', 'Pat', 'NUP',
]

export const ACCOUNT_DEPARTMENTS = [
  { name: 'Admin Dept', short: 'Admin', role: 'Admin', scope: 'Full admin access' },
  { name: 'Operations Dept', short: 'Operations', role: 'Operations', scope: 'Interventions, documents & chat' },
  { name: 'PCR Dept', short: 'PCR', role: 'PCR', scope: 'Daily reports, documents & chat' },
  { name: 'Office of the Chief', short: 'Chief', role: 'Chief', scope: 'Station-wide read-only & announcements' },
  { name: 'Logistics Dept', short: 'Logistics', role: 'Logistics', scope: 'Documents, messages & announcements' },
  { name: 'Police Clearance Dept', short: 'Police Clearance', role: 'Police Clearance', scope: 'Documents, messages & announcements' },
  { name: 'TOC Dept', short: 'TOC', role: 'TOC', scope: 'Documents, messages & announcements' },
  { name: 'Inves Dept', short: 'Investigation', role: 'Inves', scope: 'Documents, messages & announcements' },
  { name: 'HRAU Dept', short: 'HRAU', role: 'HRAU', scope: 'Documents, messages & announcements' },
  { name: 'WCPD Dept', short: 'WCPD', role: 'WCPD', scope: 'Documents, messages & announcements' },
]

export const ACCOUNT_TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'inactive', label: 'Disabled' },
]

export const ACCOUNT_SORTS = [
  { id: 'az', label: 'Name (A–Z)' },
  { id: 'za', label: 'Name (Z–A)' },
]

export const MIN_TEMP_PASSWORD = 10

// Pre-compiled helpers reused across renders to avoid GC churn on low-RAM station PCs.
const DEPT_MAP = new Map(ACCOUNT_DEPARTMENTS.map((d) => [d.name, d]))
const NAME_COLLATOR = new Intl.Collator('en', { sensitivity: 'base' })
const USERNAME_RE = /^[a-z0-9._]{3,}$/i
const EMAIL_RE = /^\S+@\S+\.\S+$/
const MOBILE_RE = /^(\+63|0)9\d{9}$/
const NON_ALNUM_RE = /[^a-z0-9]/g
const SPACE_DASH_RE = /[\s-]/g

export function departmentInfo(deptName) {
  return DEPT_MAP.get(deptName) ?? null
}

export function departmentScope(deptName) {
  return departmentInfo(deptName)?.scope ?? 'Documents, messages & announcements'
}

export function departmentRole(deptName) {
  return departmentInfo(deptName)?.role ?? ''
}

export function accountName(account) {
  return [account.rank, account.firstName, account.lastName].filter(Boolean).join(' ')
}

export function buildUsernameSet(accounts = [], excludeId = null) {
  const set = new Set()
  for (const a of accounts) {
    if (excludeId && a.id === excludeId) continue
    set.add(a.username.toLowerCase())
  }
  return set
}

export function suggestUsername(firstName, lastName, accountsOrSet = []) {
  const f = (firstName ?? '').trim().toLowerCase().replace(NON_ALNUM_RE, '')
  const l = (lastName ?? '').trim().toLowerCase().replace(NON_ALNUM_RE, '')
  if (!f && !l) return ''
  const base = f && l ? `${f[0]}.${l}` : (f || l)
  const used = accountsOrSet instanceof Set ? accountsOrSet : buildUsernameSet(accountsOrSet)
  let candidate = base
  let suffix = 2
  while (used.has(candidate)) candidate = `${base}${suffix++}`
  return candidate
}

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const DIGITS = '23456789'
const SYMBOLS = '!@#$%&*'
const ALL_CHARS = UPPER + LOWER + DIGITS + SYMBOLS

function randomIndex(max) {
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / max) * max
  let n
  do {
    crypto.getRandomValues(buf)
    n = buf[0]
  } while (n >= limit)
  return n % max
}

// Cryptographically random 12-char temporary password avoiding lookalike glyphs (0/O, 1/l/I).
export function generateTempPassword() {
  const chars = [
    UPPER[randomIndex(UPPER.length)],
    LOWER[randomIndex(LOWER.length)],
    DIGITS[randomIndex(DIGITS.length)],
    SYMBOLS[randomIndex(SYMBOLS.length)],
  ]
  while (chars.length < 12) chars.push(ALL_CHARS[randomIndex(ALL_CHARS.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

// Fast zero-array search check when the caller already normalized `q = query.trim().toLowerCase()`.
export function matchesNormalizedQuery(account, q) {
  if (!q) return true
  return (
    account.id?.toLowerCase().includes(q) ||
    account.personnelId?.toLowerCase().includes(q) ||
    account.username?.toLowerCase().includes(q) ||
    account.firstName?.toLowerCase().includes(q) ||
    account.lastName?.toLowerCase().includes(q) ||
    account.department?.toLowerCase().includes(q) ||
    account.role?.toLowerCase().includes(q) ||
    account.email?.toLowerCase().includes(q) ||
    accountName(account).toLowerCase().includes(q)
  )
}

export function matchesAccountSearch(account, query) {
  return matchesNormalizedQuery(account, (query ?? '').trim().toLowerCase())
}

// Single-pass counter for department chips, rank dropdown, status tabs, and scoped rows.
export function buildAccountCounts(searched, { rankFilter = '', deptFilter = '' } = {}) {
  const deptCounts = Object.create(null)
  const rankCounts = Object.create(null)
  const tabCounts = { all: 0, active: 0, inactive: 0 }
  const scoped = []
  let allDeptCount = 0

  for (const a of searched) {
    const matchesRank = !rankFilter || a.rank === rankFilter
    const matchesDept = !deptFilter || a.department === deptFilter

    if (matchesRank) {
      allDeptCount++
      deptCounts[a.department] = (deptCounts[a.department] ?? 0) + 1
    }
    if (matchesDept && a.rank) {
      rankCounts[a.rank] = (rankCounts[a.rank] ?? 0) + 1
    }
    if (matchesRank && matchesDept) {
      scoped.push(a)
      tabCounts.all++
      if (a.status === 'active') tabCounts.active++
      else tabCounts.inactive++
    }
  }

  return { deptCounts, rankCounts, tabCounts, scoped, allDeptCount }
}

export function sortAccounts(list, sort = 'az') {
  const dir = sort === 'za' ? -1 : 1
  return [...list].sort(
    (a, b) => (NAME_COLLATOR.compare(a.lastName, b.lastName) || NAME_COLLATOR.compare(a.firstName, b.firstName)) * dir,
  )
}

export function validateAccountForm(form, { accounts = [], usernameSet = null, editingId = null } = {}) {
  const username = (form.username ?? '').trim().toLowerCase()
  const email = (form.email ?? '').trim()
  const mobile = (form.mobile ?? '').trim()
  const password = (form.password ?? '').trim()
  const dup = usernameSet
    ? usernameSet.has(username)
    : accounts.some((a) => a.username.toLowerCase() === username && (!editingId || a.id !== editingId))

  return {
    firstName: !(form.firstName ?? '').trim() && 'Please enter a first name',
    lastName: !(form.lastName ?? '').trim() && 'Please enter a last name',
    department: !form.department && 'Please choose a department',
    username:
      (!USERNAME_RE.test(username) && 'Use at least 3 letters, numbers, dots or underscores') ||
      (dup && 'This username is already taken'),
    password: !editingId && password.length < MIN_TEMP_PASSWORD && `Password must be at least ${MIN_TEMP_PASSWORD} characters`,
    email:
      (!email && 'Please enter an email address') ||
      (!EMAIL_RE.test(email) && 'Enter a valid email address'),
    mobile:
      (!mobile && 'Please enter a phone number') ||
      (!MOBILE_RE.test(mobile.replace(SPACE_DASH_RE, '')) && 'Use 09XXXXXXXXX or +639XXXXXXXXX'),
  }
}

export function loginSlipText({ name, department, username, password }) {
  return [
    'PULIS Login Details',
    `Name: ${name}`,
    `Department: ${department}`,
    `Username: ${username}`,
    `Temporary Password: ${password}`,
  ].join('\n')
}
