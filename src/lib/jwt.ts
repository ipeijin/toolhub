/** JWT 解析（仅解码，不验签） */

export interface JwtPart {
  raw: string
  json: unknown | null
  text: string
  error?: string
}

export interface JwtParseResult {
  validStructure: boolean
  header: JwtPart
  payload: JwtPart
  signature: string
  error?: string
}

function b64urlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/')
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4))
  const bin = atob(padded + pad)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function decodePart(raw: string): JwtPart {
  if (!raw) {
    return { raw: '', json: null, text: '', error: '空片段' }
  }
  try {
    const bytes = b64urlToBytes(raw)
    const text = new TextDecoder().decode(bytes)
    try {
      const json = JSON.parse(text) as unknown
      return { raw, json, text: JSON.stringify(json, null, 2) }
    } catch {
      return { raw, json: null, text, error: '非 JSON（已按 UTF-8 文本展示）' }
    }
  } catch {
    return { raw, json: null, text: '', error: 'Base64URL 解码失败' }
  }
}

export function parseJwt(token: string): JwtParseResult {
  const trimmed = token.trim()
  if (!trimmed) {
    return {
      validStructure: false,
      header: { raw: '', json: null, text: '' },
      payload: { raw: '', json: null, text: '' },
      signature: '',
      error: '请粘贴 JWT',
    }
  }

  // 去掉可选 Bearer 前缀
  const cleaned = trimmed.replace(/^Bearer\s+/i, '')
  const parts = cleaned.split('.')
  if (parts.length < 2) {
    return {
      validStructure: false,
      header: { raw: '', json: null, text: '' },
      payload: { raw: '', json: null, text: '' },
      signature: '',
      error: 'JWT 至少应有 Header.Payload 两段',
    }
  }

  const header = decodePart(parts[0]!)
  const payload = decodePart(parts[1]!)
  const signature = parts.slice(2).join('.') || ''

  return {
    validStructure: parts.length >= 2 && !header.error?.includes('解码失败'),
    header,
    payload,
    signature,
    error: parts.length !== 3 ? '标准 JWT 为三段；当前段数：' + parts.length : undefined,
  }
}

/** 从 payload 提取常见时间声明并格式化 */
export function formatJwtClaims(payload: unknown): { key: string; value: string }[] {
  if (!payload || typeof payload !== 'object') return []
  const obj = payload as Record<string, unknown>
  const rows: { key: string; value: string }[] = []
  for (const key of ['iat', 'nbf', 'exp']) {
    const v = obj[key]
    if (typeof v === 'number') {
      const d = new Date(v * 1000)
      rows.push({
        key,
        value: Number.isNaN(d.getTime()) ? String(v) : `${v} → ${d.toISOString()}`,
      })
    }
  }
  for (const key of ['iss', 'sub', 'aud', 'jti']) {
    if (obj[key] != null) rows.push({ key, value: String(obj[key]) })
  }
  return rows
}
