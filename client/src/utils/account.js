export function displayName(account) {
  return [account.rank, account.firstName, account.lastName].filter(Boolean).join(' ')
}

export function initials(account) {
  return `${account.firstName?.[0] ?? ''}${account.lastName?.[0] ?? ''}`.toUpperCase() || '?'
}

export const PNP_RANKS = [
  'Pat', 'PCpl', 'PSSg', 'PMSg', 'PSMS', 'PCMS', 'PEMS',
  'PLt', 'PCpt', 'PMaj', 'PLtCol', 'PCol', 'NUP',
]
