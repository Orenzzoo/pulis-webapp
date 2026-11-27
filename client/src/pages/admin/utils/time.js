export function fmtHour(h) {
  const hour = ((h % 24) + 24) % 24
  const suffix = hour < 12 ? 'AM' : 'PM'
  const twelve = hour % 12 === 0 ? 12 : hour % 12
  return `${twelve}${suffix}`
}

export function fmtHour24(hour) {
  return `${String(hour).padStart(2, '0')}:00`
}

export function shiftSegments(start, end) {
  return start < end ? [[start, end]] : [[start, 24], [0, end]]
}
