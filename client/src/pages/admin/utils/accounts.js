// Helpers and constants for Admin Account Management.
export const PAGE_SIZE = 10

export const RANKS_BY_HIERARCHY = [
  'PCol', 'PLtCol', 'PMaj', 'PCpt', 'PLt',
  'PEMS', 'PCMS', 'PSMS', 'PMSg', 'PSSg', 'PCpl', 'Pat', 'NUP',
]

export const ACCOUNT_DEPARTMENTS = [
  { name: 'Admin Dept', short: 'Admin', role: 'Admin', scope: 'Full system access' },
  { name: 'Operations Dept', short: 'Operations', role: 'Operations', scope: 'Full system access' },
  { name: 'PCR Dept', short: 'PCR', role: 'PCR', scope: 'Full system access' },
  { name: 'Logistics Dept', short: 'Logistics', role: 'Logistics', scope: 'Can sign in (page coming soon)' },
  { name: 'Police Clearance Dept', short: 'Police Clearance', role: 'Police Clearance', scope: 'Can sign in (page coming soon)' },
  { name: 'TOC Dept', short: 'TOC', role: 'TOC', scope: 'Can sign in (page coming soon)' },
  { name: 'Inves Dept', short: 'Inves', role: 'Investigation', scope: 'Can sign in (page coming soon)' },
  { name: 'Chief', short: 'Chief', role: 'Chief of Police', scope: 'Can sign in (page coming soon)' },
  { name: 'HRAU Dept', short: 'HRAU', role: 'HRAU', scope: 'Can sign in (page coming soon)' },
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

export function departmentInfo(deptName) {
  return ACCOUNT_DEPARTMENTS.find((d) => d.name === deptName) ?? null
}

export function departmentScope(deptName) {
  return departmentInfo(deptName)?.scope ?? 'Can sign in (page coming soon)'
}

export function departmentRole(deptName) {
  return departmentInfo(deptName)?.role ?? ''
}

export function accountName(account) {
  return [account.rank, account.firstName, account.lastName].filter(Boolean).join(' ')
}

export function suggestUsername(firstName, lastName, accounts = []) {
  const f = (firstName ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  const l = (lastName ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  if (!f && !l) return ''
  const base = f && l ? `${f[0]}.${l}` : (f || l)
  const used = new Set(accounts.map((a) => a.username.toLowerCase()))
  let candidate = base
  let suffix = 2
  while (used.has(candidate)) candidate = `${base}${suffix++}`
  return candidate
}

export function generateTempPassword() {
  const words = ['Pulis', 'Sjdm', 'Station', 'Duty', 'Badge', 'Sector']
  const symbols = ['!', '#', '@', '$']
  const w = words[Math.floor(Math.random() * words.length)]
  const num = Math.floor(1000 + Math.random() * 9000)
  const sym = symbols[Math.floor(Math.random() * symbols.length)]
  return `${w}${num}${sym}Ph`
}

export function matchesAccountSearch(account, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [
    account.id,
    account.personnelId,
    account.username,
    accountName(account),
    account.firstName,
    account.lastName,
    account.department,
    account.role,
    account.email,
  ].some((field) => field?.toLowerCase().includes(q))
}

export function sortAccounts(list, sort = 'az') {
  return [...list].sort((a, b) => {
    const dir = sort === 'za' ? -1 : 1
    return (a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName)) * dir
  })
}

export function validateAccountForm(form, { accounts = [], editingId = null } = {}) {
  const username = (form.username ?? '').trim().toLowerCase()
  const email = (form.email ?? '').trim()
  const mobile = (form.mobile ?? '').trim()
  const password = (form.password ?? '').trim()
  const dup = accounts.some(
    (a) => a.username.toLowerCase() === username && (!editingId || a.id !== editingId),
  )

  return {
    firstName: !(form.firstName ?? '').trim() && 'Please enter a first name',
    lastName: !(form.lastName ?? '').trim() && 'Please enter a last name',
    department: !form.department && 'Please choose a department',
    username:
      (!/^[a-z0-9._]{3,}$/i.test(username) && 'Use at least 3 letters, numbers, dots or underscores') ||
      (dup && 'This username is already taken'),
    password: !editingId && password.length < MIN_TEMP_PASSWORD && `Password must be at least ${MIN_TEMP_PASSWORD} characters`,
    email:
      (!email && 'Please enter an email address') ||
      (!/^\S+@\S+\.\S+$/.test(email) && 'Enter a valid email address'),
    mobile:
      (!mobile && 'Please enter a phone number') ||
      (!/^(\+63|0)9\d{9}$/.test(mobile.replace(/[\s-]/g, '')) && 'Use 09XXXXXXXXX or +639XXXXXXXXX'),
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
