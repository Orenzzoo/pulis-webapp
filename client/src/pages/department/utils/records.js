// URL writes go through here so `from=workspace`, `layout` and unrelated params (repeated ones too)
// survive. `changes` maps a key to a value to set, or to null to delete it.
export function mergeParams(params, changes) {
  const next = new URLSearchParams(params)
  for (const [key, value] of Object.entries(changes)) {
    if (value == null) next.delete(key)
    else next.set(key, value)
  }
  return next
}

// Messages: open a conversation (or close it with null) by changing only `with`, so
// `from=workspace` and any other parameters survive.
export const withConversation = (params, dept) => mergeParams(params, { with: dept })
