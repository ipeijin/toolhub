/** 中国大陆手机号生成 / 校验（仅供软件测试） */

export type Carrier = '移动' | '联通' | '电信' | '广电' | '未知'

export interface PrefixInfo {
  prefix: string
  carrier: Exclude<Carrier, '未知'>
}

/** 常用号段（测试生成用，非全量工信部清单） */
export const MOBILE_PREFIXES: PrefixInfo[] = [
  // 移动
  ...['134', '135', '136', '137', '138', '139', '147', '148', '150', '151', '152', '157', '158', '159', '172', '178', '182', '183', '184', '187', '188', '195', '197', '198'].map(
    (prefix) => ({ prefix, carrier: '移动' as const }),
  ),
  // 联通
  ...['130', '131', '132', '145', '146', '155', '156', '166', '167', '171', '175', '176', '185', '186', '196'].map(
    (prefix) => ({ prefix, carrier: '联通' as const }),
  ),
  // 电信
  ...['133', '149', '153', '173', '177', '180', '181', '189', '190', '191', '193', '199'].map(
    (prefix) => ({ prefix, carrier: '电信' as const }),
  ),
  // 广电
  ...['192'].map((prefix) => ({ prefix, carrier: '广电' as const })),
]

const PREFIX_MAP = new Map(MOBILE_PREFIXES.map((p) => [p.prefix, p]))

export function normalizeMobile(raw: string): string {
  return raw.replace(/[\s\-()+]/g, '').replace(/^(\+?86)/, '')
}

export function lookupPrefix(mobile: string): PrefixInfo | null {
  const digits = normalizeMobile(mobile)
  if (digits.length < 3) return null
  return PREFIX_MAP.get(digits.slice(0, 3)) ?? null
}

export function detectCarrier(mobile: string): Carrier {
  return lookupPrefix(mobile)?.carrier ?? '未知'
}

export function verifyMobile(raw: string): boolean {
  const digits = normalizeMobile(raw)
  if (!/^1\d{10}$/.test(digits)) return false
  return PREFIX_MAP.has(digits.slice(0, 3))
}

export interface MobileParseResult {
  raw: string
  digits: string
  valid: boolean
  carrier: Carrier
  prefix: string
  reason?: string
}

export function parseMobile(raw: string): MobileParseResult {
  const digits = normalizeMobile(raw)
  if (!digits) {
    return { raw, digits: '', valid: false, carrier: '未知', prefix: '', reason: '空号码' }
  }
  if (!/^\d+$/.test(digits)) {
    return { raw, digits, valid: false, carrier: '未知', prefix: '', reason: '含非数字字符' }
  }
  if (digits.length !== 11) {
    return {
      raw,
      digits,
      valid: false,
      carrier: '未知',
      prefix: digits.slice(0, 3),
      reason: `长度应为 11 位，当前 ${digits.length}`,
    }
  }
  if (!digits.startsWith('1')) {
    return { raw, digits, valid: false, carrier: '未知', prefix: digits.slice(0, 3), reason: '需以 1 开头' }
  }
  const info = PREFIX_MAP.get(digits.slice(0, 3))
  if (!info) {
    return {
      raw,
      digits,
      valid: false,
      carrier: '未知',
      prefix: digits.slice(0, 3),
      reason: '未知或未收录号段',
    }
  }
  return { raw, digits, valid: true, carrier: info.carrier, prefix: info.prefix }
}

function randomDigits(length: number): string {
  let out = ''
  const buf = new Uint32Array(length)
  crypto.getRandomValues(buf)
  for (let i = 0; i < length; i++) {
    out += String(buf[i]! % 10)
  }
  return out
}

function pickPrefix(carrier?: Exclude<Carrier, '未知'>): PrefixInfo {
  const pool = carrier
    ? MOBILE_PREFIXES.filter((p) => p.carrier === carrier)
    : MOBILE_PREFIXES
  const idx = crypto.getRandomValues(new Uint32Array(1))[0]! % pool.length
  return pool[idx]!
}

export function generateMobile(carrier?: Exclude<Carrier, '未知'>, prefix?: string): string {
  let info: PrefixInfo
  if (prefix) {
    const found = PREFIX_MAP.get(prefix)
    if (!found) throw new Error(`未知号段：${prefix}`)
    if (carrier && found.carrier !== carrier) {
      throw new Error(`号段 ${prefix} 属于${found.carrier}，与所选运营商不符`)
    }
    info = found
  } else {
    info = pickPrefix(carrier)
  }
  return info.prefix + randomDigits(8)
}

export function generateMobiles(
  count: number,
  carrier?: Exclude<Carrier, '未知'>,
  prefix?: string,
): string[] {
  const n = Math.min(500, Math.max(1, Math.floor(count)))
  const set = new Set<string>()
  let guard = 0
  while (set.size < n && guard < n * 30) {
    set.add(generateMobile(carrier, prefix))
    guard += 1
  }
  return [...set]
}

export function listPrefixes(carrier?: Exclude<Carrier, '未知'>): PrefixInfo[] {
  if (!carrier) return [...MOBILE_PREFIXES]
  return MOBILE_PREFIXES.filter((p) => p.carrier === carrier)
}

export const CARRIERS: Exclude<Carrier, '未知'>[] = ['移动', '联通', '电信', '广电']
