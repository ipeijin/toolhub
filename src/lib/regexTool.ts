/** 正则测试 */

export type RegexFlag = 'g' | 'i' | 'm' | 's' | 'u' | 'y' | 'd'

export const REGEX_FLAGS: { flag: RegexFlag; label: string; desc: string }[] = [
  { flag: 'g', label: 'g', desc: '全局' },
  { flag: 'i', label: 'i', desc: '忽略大小写' },
  { flag: 'm', label: 'm', desc: '多行 ^$' },
  { flag: 's', label: 's', desc: '点匹配换行' },
  { flag: 'u', label: 'u', desc: 'Unicode' },
  { flag: 'y', label: 'y', desc: '粘性' },
  { flag: 'd', label: 'd', desc: '索引' },
]

export interface RegexMatch {
  index: number
  match: string
  groups: string[]
  named?: Record<string, string>
}

export interface RegexTestResult {
  ok: boolean
  error?: string
  pattern: string
  flags: string
  matches: RegexMatch[]
  replaced?: string
}

export function buildRegex(pattern: string, flags: string): RegExp {
  return new RegExp(pattern, flags)
}

export function testRegex(
  pattern: string,
  flags: string,
  text: string,
  replacement?: string,
): RegexTestResult {
  if (!pattern) {
    return { ok: false, error: '请输入正则表达式', pattern, flags, matches: [] }
  }
  let re: RegExp
  try {
    re = buildRegex(pattern, flags)
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : '正则无效',
      pattern,
      flags,
      matches: [],
    }
  }

  const matches: RegexMatch[] = []
  if (re.global || re.sticky) {
    let m: RegExpExecArray | null
    let guard = 0
    while ((m = re.exec(text)) !== null) {
      matches.push(toMatch(m))
      if (m[0] === '') {
        // 避免零宽匹配死循环
        if (re.lastIndex === m.index) re.lastIndex++
      }
      guard++
      if (guard > 10000) break
    }
  } else {
    const m = re.exec(text)
    if (m) matches.push(toMatch(m))
  }

  let replaced: string | undefined
  if (replacement != null) {
    try {
      replaced = text.replace(buildRegex(pattern, flags), replacement)
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : '替换失败',
        pattern,
        flags,
        matches,
      }
    }
  }

  return { ok: true, pattern, flags, matches, replaced }
}

function toMatch(m: RegExpExecArray): RegexMatch {
  const groups = m.slice(1).map((g) => g ?? '')
  const named =
    m.groups && Object.keys(m.groups).length
      ? Object.fromEntries(
          Object.entries(m.groups).map(([k, v]) => [k, v ?? '']),
        )
      : undefined
  return { index: m.index, match: m[0] ?? '', groups, named }
}

/** 将匹配高亮为 HTML 安全片段列表 */
export type HighlightPart = { text: string; hit: boolean }

export function highlightMatches(text: string, matches: RegexMatch[]): HighlightPart[] {
  if (!matches.length) return [{ text, hit: false }]
  // 按 index 排序，合并重叠（取先到的）
  const sorted = [...matches].sort((a, b) => a.index - b.index)
  const parts: HighlightPart[] = []
  let cursor = 0
  for (const m of sorted) {
    if (m.index < cursor) continue
    if (m.index > cursor) {
      parts.push({ text: text.slice(cursor, m.index), hit: false })
    }
    parts.push({ text: m.match, hit: true })
    cursor = m.index + m.match.length
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), hit: false })
  return parts
}
