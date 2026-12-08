export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue }

export function tryParseJson(input: string): { ok: true; value: JsonValue } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(input) as JsonValue }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'JSON 解析失败' }
  }
}

export function prettyJson(value: JsonValue, indent = 2): string {
  return JSON.stringify(value, null, indent)
}

export function minifyJson(value: JsonValue): string {
  return JSON.stringify(value)
}

/** 把 JSON 文本再包一层字符串（转义） */
export function escapeJsonText(text: string): string {
  return JSON.stringify(text)
}

/** 取消一层字符串转义；若本身是 JSON 对象则先 stringify 再尝试 */
export function unescapeJsonText(text: string): string {
  const trimmed = text.trim()
  try {
    const parsed: unknown = JSON.parse(trimmed)
    if (typeof parsed === 'string') return parsed
    // 已经是对象/数组：转成压缩字符串再作为“去转义”结果意义不大，直接 pretty
    return JSON.stringify(parsed, null, 2)
  } catch {
    // 兼容未加引号的转义片段：补引号再试
    try {
      const parsed: unknown = JSON.parse(`"${trimmed.replace(/^"|"$/g, '')}"`)
      if (typeof parsed === 'string') return parsed
    } catch {
      /* ignore */
    }
    throw new Error('去转义失败：内容不是合法的 JSON 字符串')
  }
}

export function sortJsonKeys(value: JsonValue): JsonValue {
  if (Array.isArray(value)) return value.map(sortJsonKeys)
  if (value && typeof value === 'object') {
    const sorted: { [key: string]: JsonValue } = {}
    for (const key of Object.keys(value).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys(value[key] as JsonValue)
    }
    return sorted
  }
  return value
}

export function collectStats(text: string, value: JsonValue | null) {
  const lines = text.length ? text.split(/\n/).length : 0
  const chars = text.length
  const bytes = new TextEncoder().encode(text).length
  let keys = 0
  let depth = 0

  const walk = (v: JsonValue, d: number) => {
    depth = Math.max(depth, d)
    if (Array.isArray(v)) {
      v.forEach((item) => walk(item, d + 1))
    } else if (v && typeof v === 'object') {
      const entries = Object.keys(v)
      keys += entries.length
      entries.forEach((k) => walk(v[k] as JsonValue, d + 1))
    }
  }
  if (value !== null) walk(value, 1)

  return { lines, chars, bytes, keys, depth }
}
