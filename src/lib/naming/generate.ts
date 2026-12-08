import { analyzeName } from './analyze'
import { NAME_CHARS, getCharInfo } from './chars'
import { calcWuGe } from './wuge'
import type { GenerateOptions, GeneratedName, CharInfo, WuXing } from './types'

function randInt(max: number): number {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0]! % max
}

function pick<T>(arr: readonly T[]): T {
  return arr[randInt(arr.length)]!
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

function matchesWish(c: CharInfo, wishes: string[]): boolean {
  if (!wishes.length) return true
  return wishes.some((w) => {
    const key = w.trim()
    if (!key) return true
    if (c.char === key) return true
    if (c.tags.some((t) => t.includes(key) || key.includes(t))) return true
    if (c.meaning.includes(key)) return true
    return false
  })
}

function poolFor(
  gender: GenerateOptions['gender'],
  preferred: WuXing[],
  wishes: string[],
  avoidSet: Set<string>,
): CharInfo[] {
  let pool = NAME_CHARS.filter((c) => {
    if (avoidSet.has(c.char)) return false
    if (gender === '男') return c.gender === '男' || c.gender === '中'
    if (gender === '女') return c.gender === '女' || c.gender === '中'
    return true
  })

  if (preferred.length) {
    const pref = pool.filter((c) => preferred.includes(c.wuxing))
    if (pref.length >= 12) pool = pref
  }

  if (wishes.length) {
    const wished = pool.filter((c) => matchesWish(c, wishes))
    // 愿望字优先掺入，但不至于池子过小
    if (wished.length >= 6) {
      const rest = pool.filter((c) => !wished.includes(c))
      pool = [...wished, ...shuffle(rest).slice(0, Math.max(8, wished.length))]
    }
  }

  // 时代感过滤过时字
  pool = pool.filter((c) => c.modern >= 2)
  return pool
}

function isGoodWuge(surname: string, given: string): boolean {
  const { wuge, sancai } = calcWuGe(surname, given)
  if (sancai.luck === '凶') return false
  const person = wuge.find((g) => g.name === '人格')
  const zong = wuge.find((g) => g.name === '总格')
  if (person?.luck === '凶' && zong?.luck === '凶') return false
  return true
}

export function generateNames(options: GenerateOptions): GeneratedName[] {
  const surname = options.surname.trim()
  if (!surname) return []

  const avoidSet = new Set(
    [...(options.avoid || '')].filter((ch) => /\p{Script=Han}/u.test(ch)),
  )
  for (const ch of surname) avoidSet.add(ch)

  const preferred = options.preferredWuXing.length
    ? options.preferredWuXing
    : options.baZi?.preferred ?? []

  const pool = poolFor(options.gender, preferred, options.wishes, avoidSet)
  if (pool.length < 2) return []

  const target = Math.min(36, Math.max(1, options.count))
  const seen = new Set<string>()
  const results: GeneratedName[] = []

  const tryAdd = (given: string) => {
    if (seen.has(given)) return
    if ([...given].some((ch) => avoidSet.has(ch))) return
    if (!isGoodWuge(surname, given)) return
    const analysis = analyzeName({
      surname,
      given,
      gender: options.gender,
      wishes: options.wishes,
      baZi: options.baZi,
    })
    seen.add(given)
    results.push({ fullName: surname + given, given, analysis })
  }

  // 定向尝试 + 随机采样
  const ranked = shuffle(pool).sort((a, b) => {
    const ap = preferred.includes(a.wuxing) ? 1 : 0
    const bp = preferred.includes(b.wuxing) ? 1 : 0
    return bp - ap || b.modern - a.modern
  })

  let guard = 0
  while (results.length < target && guard < target * 80) {
    guard += 1
    if (options.form === '单字') {
      tryAdd(pick(ranked).char)
    } else if (options.form === '叠字') {
      const c = pick(ranked).char
      tryAdd(c + c)
    } else {
      const a = pick(ranked)
      const b = pick(ranked)
      if (a.char === b.char) continue
      // 五行尽量相生/比和
      const okWx =
        !preferred.length ||
        preferred.includes(a.wuxing) ||
        preferred.includes(b.wuxing)
      if (!okWx && guard % 3 !== 0) continue
      tryAdd(a.char + b.char)
    }
  }

  // 若仍不足，放宽五格限制
  guard = 0
  while (results.length < Math.min(target, 8) && guard < 200) {
    guard += 1
    const a = pick(pool)
    const given =
      options.form === '单字'
        ? a.char
        : options.form === '叠字'
          ? a.char + a.char
          : a.char + pick(pool).char
    if (seen.has(given)) continue
    const analysis = analyzeName({
      surname,
      given,
      gender: options.gender,
      wishes: options.wishes,
      baZi: options.baZi,
    })
    seen.add(given)
    results.push({ fullName: surname + given, given, analysis })
  }

  return results.sort((a, b) => b.analysis.totalScore - a.analysis.totalScore)
}

export function quickCharExplain(ch: string): string {
  const info = getCharInfo(ch)
  return `${info.char}｜${info.wuxing}｜${info.stroke}画｜${info.meaning}`
}
