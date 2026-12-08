/** 时间戳 / 时区转换（浏览器本地） */

export type TimestampUnit = 's' | 'ms'

export const TIMEZONES = [
  { id: 'Asia/Shanghai', label: '北京时间 (UTC+8)' },
  { id: 'UTC', label: 'UTC' },
  { id: 'local', label: '本机时区' },
  { id: 'America/New_York', label: '纽约' },
  { id: 'America/Los_Angeles', label: '洛杉矶' },
  { id: 'Europe/London', label: '伦敦' },
  { id: 'Europe/Paris', label: '巴黎' },
  { id: 'Asia/Tokyo', label: '东京' },
  { id: 'Asia/Singapore', label: '新加坡' },
  { id: 'Australia/Sydney', label: '悉尼' },
] as const

export type TimezoneId = (typeof TIMEZONES)[number]['id']

/** 猜测输入是秒还是毫秒：绝对值 ≥ 1e12 视为毫秒 */
export function detectUnit(n: number): TimestampUnit {
  return Math.abs(n) >= 1e12 ? 'ms' : 's'
}

export function parseTimestampInput(raw: string): { ms: number; unit: TimestampUnit } | null {
  const t = raw.trim()
  if (!t) return null
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  if (!Number.isFinite(n)) return null
  const unit = detectUnit(n)
  const ms = unit === 's' ? Math.round(n * 1000) : Math.round(n)
  return { ms, unit }
}

export function toUnix(ms: number, unit: TimestampUnit): number {
  return unit === 's' ? Math.floor(ms / 1000) : ms
}

function tzOffsetMinutes(date: Date, timeZone: string): number {
  // 返回该时区相对 UTC 的偏移（分钟），东区为正
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const parts = dtf.formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0')
  const asUTC = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return (asUTC - date.getTime()) / 60000
}

export function formatInZone(ms: number, timeZone: TimezoneId): string {
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return '无效时间'
  if (timeZone === 'local') {
    const p = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3, '0')}`
  }
  try {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      fractionalSecondDigits: 3,
    }).format(date)
  } catch {
    return date.toISOString()
  }
}

export function formatIso(ms: number): string {
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString()
}

export function relativeFromNow(ms: number, now = Date.now()): string {
  const diff = ms - now
  const abs = Math.abs(diff)
  const sec = Math.round(abs / 1000)
  const suffix = diff >= 0 ? '后' : '前'
  if (sec < 60) return `${sec} 秒${suffix}`
  const min = Math.round(sec / 60)
  if (min < 60) return `${min} 分钟${suffix}`
  const hour = Math.round(min / 60)
  if (hour < 48) return `${hour} 小时${suffix}`
  const day = Math.round(hour / 24)
  if (day < 60) return `${day} 天${suffix}`
  const month = Math.round(day / 30)
  if (month < 24) return `${month} 个月${suffix}`
  const year = Math.round(day / 365)
  return `${year} 年${suffix}`
}

/**
 * 将「某时区墙钟时间」解析为 UTC 毫秒。
 * datetimeLocal 形如 `2026-07-16T10:30:00` 或带空格。
 */
export function parseWallTime(datetimeLocal: string, timeZone: TimezoneId): number | null {
  const t = datetimeLocal.trim().replace(' ', 'T')
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d{1,3})?$/.test(t)) return null

  if (timeZone === 'local') {
    const d = new Date(t)
    return Number.isNaN(d.getTime()) ? null : d.getTime()
  }

  const m = t.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d{1,3}))?$/,
  )
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const hour = Number(m[4])
  const minute = Number(m[5])
  const second = Number(m[6] ?? '0')
  const msPart = Number((m[7] ?? '0').padEnd(3, '0'))

  // 先按 UTC 构造，再校正时区偏移
  let guess = Date.UTC(year, month - 1, day, hour, minute, second, msPart)
  if (timeZone === 'UTC') return guess

  for (let i = 0; i < 3; i++) {
    const offsetMin = tzOffsetMinutes(new Date(guess), timeZone)
    const next = Date.UTC(year, month - 1, day, hour, minute, second, msPart) - offsetMin * 60000
    if (next === guess) break
    guess = next
  }
  return guess
}

export function nowParts(timeZone: TimezoneId = 'Asia/Shanghai') {
  const ms = Date.now()
  return {
    ms,
    sec: Math.floor(ms / 1000),
    iso: formatIso(ms),
    wall: formatInZone(ms, timeZone),
  }
}
