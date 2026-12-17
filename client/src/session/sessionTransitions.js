// Live sign-in state changes through overlapping async steps: auth events, sign-in and sign-out
// each load or clear the profile, and a slow profile load can finish after a later step. Every
// step takes a ticket; a result from an older ticket is dropped, so it can't bring back an
// account after sign-out or replace the account someone switched to.
export function createSessionTransitions() {
  let latest = { id: 0, userId: null }
  return {
    begin(userId = null) {
      latest = { id: latest.id + 1, userId }
      return latest
    },
    // Still the newest step, or (with `userId`) a newer step already belongs to that same user,
    // as when an auth event for the account being signed in arrives mid sign-in.
    isCurrent(ticket, userId = null) {
      return ticket.id === latest.id || (userId !== null && latest.userId === userId)
    },
  }
}

// What an auth session means for the signed-in account: `{ account }` to set (null when signed
// out, disabled or the profile can't load), or null when a newer step took over and this result
// must be ignored. A disabled account is signed out only while this step is still current, so a
// late result never signs out the session that replaced it.
export async function resolveSessionAccount(transitions, session, { fetchProfile, signOut }) {
  const ticket = transitions.begin(session?.user?.id ?? null)
  if (!session?.user) return { account: null }
  try {
    const profile = await fetchProfile(session.user.id)
    if (!transitions.isCurrent(ticket)) return null
    if (profile) return { account: profile }
    await signOut()
  } catch {
    // Fall through: the profile couldn't load, so nobody is signed in on this step.
  }
  return transitions.isCurrent(ticket) ? { account: null } : null
}

// A state update that changes the signed-in account only if it is still the one the action
// started with.
export function patchAccount(id, fields) {
  return (prev) => (prev && prev.id === id ? { ...prev, ...fields } : prev)
}
