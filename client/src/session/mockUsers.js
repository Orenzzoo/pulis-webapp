import { DEPARTMENT_ROLES } from './departmentRoles.js'

// Demo accounts until real auth exists. Fake details only. Any non-empty password works.
// `home` is where the user lands after signing in; `role` decides which pages they can open.
export const USERS = [
  {
    id: 'U-1',
    username: 'admin.staff',
    rank: 'PSSg',
    firstName: 'Admin',
    lastName: 'Staff',
    email: 'admin.staff@pulis.local',
    mobile: '',
    department: 'Admin Dept',
    role: 'Admin',
    home: '/admin',
  },
  {
    id: 'U-2',
    username: 'ops.staff',
    rank: 'PMSg',
    firstName: 'Ops',
    lastName: 'Staff',
    email: 'ops.staff@pulis.local',
    mobile: '',
    department: 'Operations Dept',
    role: 'Operations',
    home: '/operations',
  },
  {
    id: 'U-3',
    username: 'pcr.staff',
    rank: 'PCpl',
    firstName: 'PCR',
    lastName: 'Staff',
    email: 'pcr.staff@pulis.local',
    mobile: '',
    department: 'PCR Dept',
    role: 'PCR',
    home: '/pcr',
  },
  {
    // Oversees the whole station, read-only. Not one of the 9 departments; chats as its own office.
    id: 'U-4',
    username: 'chief',
    rank: 'PCol',
    firstName: 'Station',
    lastName: 'Chief',
    email: 'chief@pulis.local',
    mobile: '',
    department: 'Office of the Chief',
    role: 'Chief',
    home: '/chief',
  },
  // Logistics, Police Clearance, TOC, Inves, HRAU and WCPD: one demo account each.
  ...DEPARTMENT_ROLES.map((d, i) => ({
    id: `U-${5 + i}`,
    username: d.username,
    rank: d.rank,
    firstName: d.firstName,
    lastName: d.lastName,
    email: `${d.username}@pulis.local`,
    mobile: '',
    department: d.department,
    role: d.role,
    home: `/${d.slug}`,
  })),
]
