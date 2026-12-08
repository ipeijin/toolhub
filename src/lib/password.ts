export type CharSetKey = 'upper' | 'lower' | 'digits' | 'symbols' | 'similar'

export type PasswordMode = 'random' | 'passphrase'

export interface PasswordOptions {
  mode: PasswordMode
  length: number
  upper: boolean
  lower: boolean
  digits: boolean
  symbols: boolean
  /** 排除易混淆字符：0OIl1 等 */
  excludeSimilar: boolean
  customExtra: string
  /** 口令短语：单词数量 */
  wordCount: number
  /** 口令短语分隔符 */
  separator: string
  /** 口令短语是否首字母大写 */
  capitalize: boolean
  /** 口令短语末尾附加数字 */
  appendNumber: boolean
}

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  mode: 'random',
  length: 16,
  upper: true,
  lower: true,
  digits: true,
  symbols: true,
  excludeSimilar: true,
  customExtra: '',
  wordCount: 4,
  separator: '-',
  capitalize: true,
  appendNumber: true,
}

/** 常见英文短词（可读口令） */
const WORDS = [
  'alpha', 'amber', 'anchor', 'apple', 'arctic', 'autumn', 'banana', 'beacon',
  'berry', 'blaze', 'bloom', 'breeze', 'bridge', 'bright', 'cactus', 'candle',
  'canyon', 'cedar', 'cherry', 'cipher', 'cirrus', 'cloud', 'cobalt', 'comet',
  'coral', 'cosmic', 'crimson', 'crystal', 'delta', 'desert', 'diamond', 'drizzle',
  'eagle', 'ember', 'falcon', 'fern', 'field', 'flame', 'forest', 'frost',
  'galaxy', 'garden', 'glacier', 'golden', 'grape', 'harbor', 'hazel', 'horizon',
  'island', 'ivory', 'jasper', 'jungle', 'kettle', 'kiwi', 'lagoon', 'lantern',
  'lemon', 'lotus', 'maple', 'marble', 'meadow', 'meteor', 'mint', 'mirror',
  'moon', 'moss', 'nectar', 'nebula', 'nickel', 'nova', 'ocean', 'olive',
  'onyx', 'orchid', 'otter', 'oxide', 'panda', 'peach', 'pearl', 'pepper',
  'petal', 'phoenix', 'pine', 'pixel', 'plume', 'prism', 'quartz', 'quill',
  'radar', 'raven', 'reef', 'ripple', 'river', 'robin', 'rocket', 'sable',
  'safari', 'sage', 'sapphire', 'shadow', 'silver', 'sky', 'solar', 'spark',
  'spice', 'spring', 'storm', 'summit', 'sunset', 'swift', 'tiger', 'timber',
  'topaz', 'trail', 'tulip', 'ultra', 'umbra', 'valley', 'vapor', 'velvet',
  'violet', 'vista', 'walnut', 'wave', 'willow', 'winter', 'wolf', 'xenon',
  'yellow', 'zenith', 'zinc', 'zircon',
] as const

const SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}|;:,.<>?/~',
} as const

const SIMILAR = new Set('0OIl1|`\'".,;:'.split(''))

function filterSimilar(chars: string): string {
  return [...chars].filter((c) => !SIMILAR.has(c)).join('')
}

export function buildCharset(options: PasswordOptions): string {
  let pool = ''
  if (options.upper) pool += SETS.upper
  if (options.lower) pool += SETS.lower
  if (options.digits) pool += SETS.digits
  if (options.symbols) pool += SETS.symbols
  if (options.customExtra) pool += options.customExtra
  if (options.excludeSimilar) pool = filterSimilar(pool)
  // 去重
  return [...new Set(pool)].join('')
}

function randomIndex(max: number): number {
  if (max <= 0) return 0
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return arr[0]! % max
}

export function generatePassphrase(options: PasswordOptions): string {
  const count = Math.min(12, Math.max(3, Math.floor(options.wordCount)))
  const words: string[] = []
  for (let i = 0; i < count; i++) {
    let w = WORDS[randomIndex(WORDS.length)]!
    if (options.capitalize) w = w[0]!.toUpperCase() + w.slice(1)
    words.push(w)
  }
  let out = words.join(options.separator || '-')
  if (options.appendNumber) {
    out += String(randomIndex(90) + 10)
  }
  return out
}

export function generatePassword(options: PasswordOptions): string {
  if (options.mode === 'passphrase') return generatePassphrase(options)

  const length = Math.min(256, Math.max(4, Math.floor(options.length)))
  const pool = buildCharset(options)
  if (!pool) {
    throw new Error('请至少选择一种字符类型，或填写自定义字符')
  }

  // 尽量保证每类至少出现一次（在长度允许时）
  const required: string[] = []
  const pushRequired = (enabled: boolean, set: string) => {
    if (!enabled || required.length >= length) return
    const chars = options.excludeSimilar ? filterSimilar(set) : set
    if (!chars) return
    required.push(chars[randomIndex(chars.length)]!)
  }
  pushRequired(options.upper, SETS.upper)
  pushRequired(options.lower, SETS.lower)
  pushRequired(options.digits, SETS.digits)
  pushRequired(options.symbols, SETS.symbols)

  const result: string[] = [...required]
  while (result.length < length) {
    result.push(pool[randomIndex(pool.length)]!)
  }

  // Fisher–Yates shuffle
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result.join('')
}

export function generatePasswords(options: PasswordOptions, count: number): string[] {
  const n = Math.min(100, Math.max(1, Math.floor(count)))
  const list: string[] = []
  for (let i = 0; i < n; i++) list.push(generatePassword(options))
  return list
}

export function estimateStrength(
  password: string,
  poolSize: number,
  mode: PasswordMode = 'random',
  wordCount = 4,
): {
  score: number
  label: string
  entropy: number
} {
  const entropy =
    mode === 'passphrase'
      ? wordCount * Math.log2(WORDS.length) + (password.match(/\d+$/) ? Math.log2(90) : 0)
      : password.length * Math.log2(Math.max(poolSize, 2))
  let score = 0
  if (entropy >= 28) score = 1
  if (entropy >= 36) score = 2
  if (entropy >= 60) score = 3
  if (entropy >= 80) score = 4
  const labels = ['很弱', '弱', '一般', '强', '很强']
  return { score, label: labels[score] ?? '很弱', entropy: Math.round(entropy) }
}
