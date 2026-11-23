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
    department: 'Admin Department',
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
    department: 'Operations',
    role: 'Operations',
    home: '/operations',
  },
]
