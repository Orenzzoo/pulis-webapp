// Station time for Operations. Reports, "Today" and "This week" follow the clock in San Jose del
// Monte (Asia/Manila, UTC+8, no daylight saving), whatever time zone the browser is set to.
export const MANILA_TZ = 'Asia/Manila'

const DAY_KEY = new Intl.DateTimeFormat('en-CA', { timeZone: MANILA_TZ })
const TIME_INPUT = new Intl.DateTimeFormat('en-GB', { timeZone: MANILA_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const CLOCK = new Intl.DateTimeFormat('en-PH', { timeZone: MANILA_TZ, hour: 'numeric', minute: '2-digit' })
const SHORT_DAY = new Intl.DateTimeFormat('en-PH', { timeZone: MANILA_TZ, month: 'short', day: 'numeric' })

// "2026-12-15", the station's calendar day; also the value of an <input type="date">.
export function manilaDayKey(date = new Date()) {
  return DAY_KEY.format(new Date(date))
}

// "14:05", the station's clock; also the value of an <input type="time">.
export function manilaTimeInput(date = new Date()) {
  return TIME_INPUT.format(new Date(date))
}

// Date and time inputs typed at the station -> ISO. Manila has been UTC+8 all year since 1978.
export function manilaInputToIso(date, time) {
  return new Date(`${date}T${time}:00+08:00`).toISOString()
}

export function addDaysToKey(key, days) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

// Monday of the station's current week, as a day key.
export function manilaWeekStartKey(now = new Date()) {
  const today = manilaDayKey(now)
  const [y, m, d] = today.split('-').map(Number)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sunday
  return addDaysToKey(today, -((weekday + 6) % 7))
}

// "1:25 PM"
export function fmtManilaClock(iso) {
  return CLOCK.format(new Date(iso))
}

// "Today 1:25 PM" / "Yesterday 8:00 PM" / "Dec 9, 8:00 AM"
export function fmtManilaWhen(iso, now = new Date()) {
  const key = manilaDayKey(iso)
  const today = manilaDayKey(now)
  if (key === today) return `Today ${fmtManilaClock(iso)}`
  if (key === addDaysToKey(today, -1)) return `Yesterday ${fmtManilaClock(iso)}`
  return `${SHORT_DAY.format(new Date(iso))}, ${fmtManilaClock(iso)}`
}
