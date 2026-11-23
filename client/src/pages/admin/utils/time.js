export function fmtHour(h) {
  const hour = ((h % 24) + 24) % 24
  const suffix = hour < 12 ? 'AM' : 'PM'
  const twelve = hour % 12 === 0 ? 12 : hour % 12
  return `${twelve}${suffix}`
}
