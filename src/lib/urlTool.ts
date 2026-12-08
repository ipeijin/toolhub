/** URL 编解码与 Query 解析（浏览器本地） */

export type UrlEncodeMode = 'component' | 'uri'

export function encodeUrl(text: string, mode: UrlEncodeMode = 'component'): string {
  try {
    return mode === 'uri' ? encodeURI(text) : encodeURIComponent(text)
  } catch (e) {
    throw new Error(e instanceof Error ? e.message : '编码失败')
  }
}

export function decodeUrl(text: string, mode: UrlEncodeMode = 'component'): string {
  const raw = text.trim()
  if (!raw) return ''
  try {
    return mode === 'uri' ? decodeURI(raw) : decodeURIComponent(raw)
  } catch {
    throw new Error('解码失败：存在非法百分号编码')
  }
}

export interface QueryPair {
  key: string
  value: string
}

/** 解析 query：支持 `?a=1&b=2`、`a=1&b=2`，以及整段 URL */
export function parseQuery(input: string): QueryPair[] {
  const raw = input.trim()
  if (!raw) return []

  let search = raw
  try {
    if (/^https?:\/\//i.test(raw) || raw.startsWith('//')) {
      const u = new URL(raw.startsWith('//') ? `https:${raw}` : raw)
      search = u.search.startsWith('?') ? u.search.slice(1) : u.search
    } else if (raw.includes('?') && !raw.startsWith('?')) {
      search = raw.slice(raw.indexOf('?') + 1)
    } else if (raw.startsWith('?')) {
      search = raw.slice(1)
    }
  } catch {
    // 非合法 URL 时按纯 query 处理
    if (raw.startsWith('?')) search = raw.slice(1)
  }

  // 去掉 hash
  const hashIdx = search.indexOf('#')
  if (hashIdx >= 0) search = search.slice(0, hashIdx)

  if (!search) return []

  const pairs: QueryPair[] = []
  for (const part of search.split('&')) {
    if (!part) continue
    const eq = part.indexOf('=')
    if (eq < 0) {
      pairs.push({ key: safeDecode(part), value: '' })
    } else {
      pairs.push({
        key: safeDecode(part.slice(0, eq)),
        value: safeDecode(part.slice(eq + 1)),
      })
    }
  }
  return pairs
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s.replace(/\+/g, ' '))
  } catch {
    return s.replace(/\+/g, ' ')
  }
}

export function buildQuery(pairs: QueryPair[], encode = true): string {
  return pairs
    .filter((p) => p.key !== '' || p.value !== '')
    .map((p) => {
      const k = encode ? encodeURIComponent(p.key) : p.key
      const v = encode ? encodeURIComponent(p.value) : p.value
      return `${k}=${v}`
    })
    .join('&')
}

export interface UrlParts {
  href: string
  protocol: string
  host: string
  hostname: string
  port: string
  pathname: string
  search: string
  hash: string
  origin: string
}

export function parseUrl(input: string): UrlParts | null {
  const raw = input.trim()
  if (!raw) return null
  try {
    const u = new URL(raw.includes('://') ? raw : `https://${raw}`)
    return {
      href: u.href,
      protocol: u.protocol,
      host: u.host,
      hostname: u.hostname,
      port: u.port,
      pathname: u.pathname,
      search: u.search,
      hash: u.hash,
      origin: u.origin,
    }
  } catch {
    return null
  }
}
