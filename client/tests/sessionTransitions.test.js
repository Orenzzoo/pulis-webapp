// Live sign-in ordering with stubbed profile loads (no Supabase): a slow profile can't bring back
// an account after sign-out or replace the account someone switched to. Fictional accounts.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSessionTransitions, patchAccount, resolveSessionAccount } from '../src/session/sessionTransitions.js'

const session = (id) => ({ user: { id } })
const account = (id) => ({ id, username: `${id}.sample`, mustReset: false })

// fetchProfile stub whose answers the test releases by hand, in any order.
function deferredProfiles() {
  const pending = new Map()
  return {
    fetchProfile: (id) => new Promise((resolve, reject) => pending.set(id, { resolve, reject })),
    resolve: (id, value) => pending.get(id).resolve(value),
    reject: (id) => pending.get(id).reject(new Error('network down')),
  }
}

test('a profile that loads after sign-out is dropped', async () => {
  const transitions = createSessionTransitions()
  const profiles = deferredProfiles()
  const loading = resolveSessionAccount(transitions, session('U-A'), { fetchProfile: profiles.fetchProfile, signOut: async () => {} })
  assert.deepEqual(await resolveSessionAccount(transitions, null, profiles), { account: null })
  profiles.resolve('U-A', account('U-A'))
  assert.equal(await loading, null)
})

test('switching accounts keeps the newer account even when the older profile answers last', async () => {
  const transitions = createSessionTransitions()
  const profiles = deferredProfiles()
  const deps = { fetchProfile: profiles.fetchProfile, signOut: async () => {} }
  const first = resolveSessionAccount(transitions, session('U-A'), deps)
  const second = resolveSessionAccount(transitions, session('U-B'), deps)
  profiles.resolve('U-B', account('U-B'))
  profiles.resolve('U-A', account('U-A'))
  assert.deepEqual(await second, { account: account('U-B') })
  assert.equal(await first, null)
})

test('a disabled account is signed out only while its step is current', async () => {
  const transitions = createSessionTransitions()
  const profiles = deferredProfiles()
  let signOuts = 0
  const deps = { fetchProfile: profiles.fetchProfile, signOut: async () => { signOuts += 1 } }

  const current = resolveSessionAccount(transitions, session('U-A'), deps)
  profiles.resolve('U-A', null)
  assert.deepEqual(await current, { account: null })
  assert.equal(signOuts, 1)

  // A late "disabled" answer for an old session must not sign out the account that replaced it.
  const late = resolveSessionAccount(transitions, session('U-C'), deps)
  const replacement = resolveSessionAccount(transitions, session('U-B'), deps)
  profiles.resolve('U-B', account('U-B'))
  profiles.resolve('U-C', null)
  assert.equal(await late, null)
  assert.deepEqual(await replacement, { account: account('U-B') })
  assert.equal(signOuts, 1)
})

test('a failed profile load signs nobody in, unless a newer step already took over', async () => {
  const transitions = createSessionTransitions()
  const profiles = deferredProfiles()
  const deps = { fetchProfile: profiles.fetchProfile, signOut: async () => {} }
  const failing = resolveSessionAccount(transitions, session('U-A'), deps)
  profiles.reject('U-A')
  assert.deepEqual(await failing, { account: null })

  const stale = resolveSessionAccount(transitions, session('U-A'), deps)
  transitions.begin() // sign-in starts
  profiles.reject('U-A')
  assert.equal(await stale, null)
})

test('sign-in keeps its result when an auth event for the same user arrives meanwhile', () => {
  const transitions = createSessionTransitions()
  const signIn = transitions.begin()
  transitions.begin('U-A') // e.g. a token refresh for the account being signed in
  assert.equal(transitions.isCurrent(signIn, 'U-A'), true)
  assert.equal(transitions.isCurrent(signIn, 'U-B'), false)
  assert.equal(transitions.isCurrent(signIn), false)
})

test('account edits only apply to the account they started on', () => {
  const edit = patchAccount('U-A', { email: 'sample@example.test' })
  assert.equal(edit(account('U-A')).email, 'sample@example.test')
  assert.deepEqual(edit(account('U-B')), account('U-B'))
  assert.equal(edit(null), null)
})

test('SessionProvider routes hydrate, sign-in, sign-out and account edits through the transitions', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync(new URL('../src/session/SessionProvider.jsx', import.meta.url), 'utf8')
  assert.match(source, /resolveSessionAccount\(transitions, session/)
  assert.match(source, /transitions\.isCurrent\(ticket, data\.user\.id\)/)
  assert.equal(source.match(/transitions\.begin\(\)/g)?.length, 4, 'the first stored-session read, sign-in once, sign-out before and after its awaits')
  assert.doesNotMatch(source, /setLiveAccount\(\(prev\) => \(prev \?/, 'every live account edit checks the account id')
  assert.equal(source.match(/patchAccount\(liveAccount\.id/g)?.length, 3)
})
