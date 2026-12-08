/**
 * 统一社会信用代码（GB 32100）生成 / 校验
 * 仅供软件测试与开发联调
 */

/** 不含 I O S V Z */
export const USCC_CHARSET = '0123456789ABCDEFGHJKLMNPQRTUWXY'

const WEIGHTS = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28] as const

/** 登记管理部门代码 → 名称 */
export const DEPT_CODES: Record<string, string> = {
  '1': '机构编制',
  '5': '民政',
  '9': '工商',
  Y: '其他',
}

/** 机构类别代码（工商常见） */
export const ORG_TYPE_CODES: Record<string, string> = {
  '1': '企业',
  '2': '个体工商户',
  '3': '农民专业合作社',
  '9': '其他',
}

/** 常用行政区划（省会/直辖市，测试用） */
export const COMMON_AREA_CODES: { code: string; name: string }[] = [
  { code: '110000', name: '北京市' },
  { code: '120000', name: '天津市' },
  { code: '310000', name: '上海市' },
  { code: '440100', name: '广州市' },
  { code: '440300', name: '深圳市' },
  { code: '330100', name: '杭州市' },
  { code: '320100', name: '南京市' },
  { code: '510100', name: '成都市' },
  { code: '420100', name: '武汉市' },
  { code: '610100', name: '西安市' },
  { code: '500000', name: '重庆市' },
  { code: '210100', name: '沈阳市' },
]

export function normalizeUscc(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase()
}

export function calcUsccCheckDigit(body17: string): string {
  if (body17.length !== 17) throw new Error('本体码须为 17 位')
  let sum = 0
  for (let i = 0; i < 17; i++) {
    const ch = body17[i]!
    const idx = USCC_CHARSET.indexOf(ch)
    if (idx < 0) throw new Error(`非法字符：${ch}`)
    sum += idx * WEIGHTS[i]!
  }
  const mod = 31 - (sum % 31)
  return USCC_CHARSET[mod === 31 ? 0 : mod]!
}

export function verifyUscc(raw: string): boolean {
  const code = normalizeUscc(raw)
  if (!new RegExp(`^[${USCC_CHARSET}]{18}$`).test(code)) return false
  try {
    return calcUsccCheckDigit(code.slice(0, 17)) === code[17]
  } catch {
    return false
  }
}

export interface UsccParseResult {
  raw: string
  code: string
  valid: boolean
  deptCode: string
  deptName: string
  orgTypeCode: string
  orgTypeName: string
  areaCode: string
  orgCode: string
  checkDigit: string
  reason?: string
}

export function parseUscc(raw: string): UsccParseResult {
  const code = normalizeUscc(raw)
  const empty: UsccParseResult = {
    raw,
    code,
    valid: false,
    deptCode: '',
    deptName: '',
    orgTypeCode: '',
    orgTypeName: '',
    areaCode: '',
    orgCode: '',
    checkDigit: '',
  }
  if (!code) return { ...empty, reason: '空代码' }
  if (code.length !== 18) {
    return { ...empty, reason: `长度应为 18 位，当前 ${code.length}` }
  }
  for (let i = 0; i < 18; i++) {
    if (USCC_CHARSET.indexOf(code[i]!) < 0) {
      return { ...empty, reason: `含非法字符：${code[i]}` }
    }
  }
  const deptCode = code[0]!
  const orgTypeCode = code[1]!
  const areaCode = code.slice(2, 8)
  const orgCode = code.slice(8, 17)
  const checkDigit = code[17]!
  let expected = ''
  try {
    expected = calcUsccCheckDigit(code.slice(0, 17))
  } catch (e) {
    return { ...empty, reason: e instanceof Error ? e.message : '校验失败' }
  }
  const valid = expected === checkDigit
  return {
    raw,
    code,
    valid,
    deptCode,
    deptName: DEPT_CODES[deptCode] ?? '未知',
    orgTypeCode,
    orgTypeName: ORG_TYPE_CODES[orgTypeCode] ?? '未知/其他',
    areaCode,
    orgCode,
    checkDigit,
    reason: valid ? undefined : `校验位应为 ${expected}`,
  }
}

function randomFromCharset(length: number): string {
  let out = ''
  const buf = new Uint32Array(length)
  crypto.getRandomValues(buf)
  for (let i = 0; i < length; i++) {
    out += USCC_CHARSET[buf[i]! % USCC_CHARSET.length]!
  }
  return out
}

export interface GenerateUsccOptions {
  /** 登记管理部门，默认 9 工商 */
  deptCode?: string
  /** 机构类别，默认 1 企业 */
  orgTypeCode?: string
  /** 6 位行政区划 */
  areaCode?: string
}

export function generateUscc(opts: GenerateUsccOptions = {}): string {
  const dept = (opts.deptCode ?? '9').toUpperCase()
  const orgType = (opts.orgTypeCode ?? '1').toUpperCase()
  const area = opts.areaCode ?? '110000'
  if (USCC_CHARSET.indexOf(dept) < 0) throw new Error('登记管理部门代码非法')
  if (USCC_CHARSET.indexOf(orgType) < 0) throw new Error('机构类别代码非法')
  if (!/^\d{6}$/.test(area)) throw new Error('行政区划须为 6 位数字')
  const body17 = dept + orgType + area + randomFromCharset(9)
  return body17 + calcUsccCheckDigit(body17)
}

export function generateUsccs(count: number, opts: GenerateUsccOptions = {}): string[] {
  const n = Math.min(200, Math.max(1, Math.floor(count)))
  const set = new Set<string>()
  let guard = 0
  while (set.size < n && guard < n * 30) {
    set.add(generateUscc(opts))
    guard += 1
  }
  return [...set]
}
