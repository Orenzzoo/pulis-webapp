// SessionProvider's live sign-in lifecycle, rendered for real (effects and state updates run) with
// a stubbed Supabase client whose answers each test releases by hand. Covers the first read of the
// stored session racing auth events, sign-out and account switches. Fictional accounts only; no
// network, no live backend.
import assert from 'node:assert/strict'
import { after, afterEach, before, test } from 'node:test'
import { headlessContainer } from './support/headlessRoot.js'
import { createSsrServer } from './support/ssrServer.js'

const { act, createElement: h } = await import('react')
const { createRoot } = await import('react-dom/client')

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

// Replaces src/lib/supabase.js. `live: false` gives the mock fallback (no client/.env).
function supabaseStub(live) {
  return {
    name: 'stub-supabase',
    enforce: 'pre',
    load(id) {
      if (!id.replace(/\\/g, '/').endsWith('/src/lib/supabase.js')) return null
      return live
        ? 'export const supabase = globalThis.__pulisTestSupabase\nexport const isSupabaseEnabled = true\n'
        : 'export const supabase = null\nexport const isSupabaseEnabled = false\n'
    },
  }
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

// Fictional profiles, keyed by auth user id.
const PEOPLE = {
  'U-A': { username: 'alpha.sample', role: 'admin', department: 'Admin Dept' },
  'U-B': { username: 'bravo.sample', role: 'operations', department: 'Operations Dept' },
}
const idFor = (email) => Object.keys(PEOPLE).find((id) => `${PEOPLE[id].username}@pulis.local` === email)
const sessionOf = (id) => ({ user: { id } })
const profileRow = (id) => ({
  id,
  username: PEOPLE[id].username,
  rank: 'PCpl',
  first_name: 'Sample',
  last_name: id,
  role: PEOPLE[id].role,
  is_active: true,
  must_reset: false,
  department_id: null,
  departments: { name: PEOPLE[id].department },
})

// A Supabase client stand-in. getSession() and each profile load wait until the test answers them.
function fakeSupabase() {
  const listeners = new Set()
  const sessionReads = []
  const profileLoads = []
  let signOuts = 0

  const from = (table) => {
    const query = { update: false, id: null }
    const builder = {
      select: () => builder,
      update: () => {
        query.update = true
        return builder
      },
      eq: (column, value) => {
        if (column === 'id') query.id = value
        return query.update ? Promise.resolve({ error: null }) : builder
      },
      maybeSingle: () => {
        if (table !== 'profiles') return Promise.resolve({ data: null, error: null })
        const load = { id: query.id, ...deferred() }
        profileLoads.push(load)
        return load.promise
      },
    }
    return builder
  }

  return {
    auth: {
      getSession() {
        const read = deferred()
        sessionReads.push(read)
        return read.promise
      },
      onAuthStateChange(callback) {
        listeners.add(callback)
        return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } }
      },
      async signOut() {
        signOuts += 1
        return { error: null }
      },
      async signInWithPassword({ email }) {
        const id = idFor(email)
        return id ? { data: { user: { id } }, error: null } : { data: null, error: { message: 'Invalid login' } }
      },
    },
    from,
    rpc: async () => ({ error: null }),

    // Test controls.
    answerSession: (session) => sessionReads.at(-1).resolve({ data: { session }, error: null }),
    failSession: () => sessionReads.at(-1).reject(new Error('storage unavailable')),
    emit: (event, session) => listeners.forEach((callback) => callback(event, session)),
    answerProfile(id) {
      const load = profileLoads.find((item) => item.id === id && !item.done)
      assert.ok(load, `a profile load for ${id} is waiting`)
      load.done = true
      load.resolve({ data: profileRow(id), error: null })
    },
    profileLoadsFor: (id) => profileLoads.filter((item) => item.id === id).length,
    get signOuts() {
      return signOuts
    },
  }
}

// Every test gets a fresh fake behind the same stub object the module captured.
let fake
globalThis.__pulisTestSupabase = {
  auth: {
    getSession: () => fake.auth.getSession(),
    onAuthStateChange: (callback) => fake.auth.onAuthStateChange(callback),
    signOut: () => fake.auth.signOut(),
    signInWithPassword: (credentials) => fake.auth.signInWithPassword(credentials),
  },
  from: (table) => fake.from(table),
  rpc: (...args) => fake.rpc(...args),
}

let liveServer
let mockServer
let mounted = []

before(async () => {
  liveServer = await createSsrServer(root, { plugins: [supabaseStub(true)] })
  mockServer = await createSsrServer(root, { plugins: [supabaseStub(false)] })
})
after(async () => {
  await liveServer?.close()
  await mockServer?.close()
})
afterEach(async () => {
  for (const reactRoot of mounted) await act(async () => reactRoot.unmount())
  mounted = []
})

// Lets every pending promise chain and the state updates it causes finish.
const settle = () => act(async () => {
  for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setTimeout(resolve, 0))
})

async function mount(server = liveServer) {
  fake = fakeSupabase()
  const { default: SessionProvider } = await server.ssrLoadModule('/src/session/SessionProvider.jsx')
  const { useSession } = await server.ssrLoadModule('/src/session/useSession.js')
  const view = { session: null }
  function Probe() {
    view.session = useSession()
    return null
  }
  const reactRoot = createRoot(headlessContainer())
  mounted.push(reactRoot)
  await act(async () => reactRoot.render(h(SessionProvider, null, h(Probe))))
  return view
}

test('a stored session loads its account on start', async () => {
  const view = await mount()
  assert.equal(view.session.loading, true)
  assert.equal(view.session.account, null)

  fake.answerSession(sessionOf('U-A'))
  await settle()
  fake.answerProfile('U-A')
  await settle()

  assert.equal(view.session.loading, false)
  assert.equal(view.session.account?.id, 'U-A')
  assert.equal(view.session.account?.role, 'Admin')
  assert.equal(view.session.isLiveAuth, true)
})

test('no stored session ends loading with nobody signed in', async () => {
  const view = await mount()
  fake.answerSession(null)
  await settle()
  assert.equal(view.session.loading, false)
  assert.equal(view.session.account, null)
})

test('a stored-session answer that arrives after a sign-out event cannot restore the account', async () => {
  const view = await mount()
  fake.emit('SIGNED_OUT', null)
  await settle()
  assert.equal(view.session.account, null)
  assert.equal(view.session.loading, false)

  fake.answerSession(sessionOf('U-A'))
  await settle()

  assert.equal(fake.profileLoadsFor('U-A'), 0, 'the outdated session is not even looked up')
  assert.equal(view.session.account, null)
  assert.equal(view.session.loading, false)
})

test('a profile still loading for the stored session is dropped by a sign-out event', async () => {
  const view = await mount()
  fake.answerSession(sessionOf('U-A'))
  await settle()
  fake.emit('SIGNED_OUT', null)
  await settle()
  fake.answerProfile('U-A')
  await settle()
  assert.equal(view.session.account, null)
  assert.equal(view.session.loading, false)
})

test('signing out while the stored session is still being read keeps nobody signed in', async () => {
  const view = await mount()
  await act(() => view.session.signOut())
  assert.equal(fake.signOuts, 1)

  fake.answerSession(sessionOf('U-A'))
  await settle()

  assert.equal(fake.profileLoadsFor('U-A'), 0)
  assert.equal(view.session.account, null)
  assert.equal(view.session.loading, false)
})

test('an account switched to by an auth event wins over a late stored session', async () => {
  const view = await mount()
  fake.emit('SIGNED_IN', sessionOf('U-B'))
  await settle()
  fake.answerProfile('U-B')
  await settle()
  assert.equal(view.session.account?.id, 'U-B')

  fake.answerSession(sessionOf('U-A'))
  await settle()

  assert.equal(fake.profileLoadsFor('U-A'), 0)
  assert.equal(view.session.account?.id, 'U-B')
  assert.equal(view.session.account?.role, 'Operations')
})

test('signing in while the stored session is still being read keeps the new account', async () => {
  const view = await mount()
  let signIn
  await act(async () => {
    signIn = view.session.signIn('bravo.sample', 'sample-password')
  })
  await settle()
  fake.answerProfile('U-B')
  await act(async () => {
    await signIn
  })
  assert.equal(view.session.account?.id, 'U-B')

  fake.answerSession(sessionOf('U-A'))
  await settle()

  assert.equal(fake.profileLoadsFor('U-A'), 0)
  assert.equal(view.session.account?.id, 'U-B')
  assert.equal(view.session.loading, false)
})

test('a failed stored-session read ends loading with nobody signed in', async () => {
  const view = await mount()
  fake.failSession()
  await settle()
  assert.equal(view.session.loading, false)
  assert.equal(view.session.account, null)
})

test('without client/.env the mock sign-in still works', async () => {
  const view = await mount(mockServer)
  assert.equal(view.session.isLiveAuth, false)
  assert.equal(view.session.loading, false)

  await act(async () => {
    view.session.signIn('ops.staff')
  })
  assert.equal(view.session.account?.username, 'ops.staff')

  await act(async () => {
    view.session.signOut()
  })
  assert.equal(view.session.account, null)
})
