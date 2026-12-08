/** UUID / NanoID / 雪花 ID 生成 */

export type IdKind = 'uuid-v4' | 'nanoid' | 'snowflake'

export const NANOID_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-'

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function generateNanoid(size = 21, alphabet = NANOID_ALPHABET): string {
  const len = Math.min(128, Math.max(4, Math.floor(size)))
  if (!alphabet || alphabet.length < 2) throw new Error('字母表至少 2 个字符')
  const mask = (2 << Math.floor(Math.log2(alphabet.length - 1))) - 1
  const step = Math.ceil((1.6 * mask * len) / alphabet.length)
  let id = ''
  while (id.length < len) {
    const bytes = new Uint8Array(step)
    crypto.getRandomValues(bytes)
    for (let i = 0; i < bytes.length && id.length < len; i++) {
      const idx = bytes[i]! & mask
      if (idx < alphabet.length) id += alphabet[idx]
    }
  }
  return id
}

/** Twitter 风格雪花：41bit 时间 + 5bit 机房 + 5bit 机器 + 12bit 序列 */
export class SnowflakeGenerator {
  private readonly epoch: number
  private readonly datacenterId: number
  private readonly workerId: number
  private sequence = 0
  private lastTs = -1

  constructor(opts?: { epoch?: number; datacenterId?: number; workerId?: number }) {
    this.epoch = opts?.epoch ?? Date.UTC(2020, 0, 1)
    this.datacenterId = clampBits(opts?.datacenterId ?? 1, 5)
    this.workerId = clampBits(opts?.workerId ?? 1, 5)
  }

  next(): string {
    let ts = Date.now()
    if (ts < this.lastTs) {
      // 时钟回拨：等待追上
      ts = this.waitUntil(this.lastTs)
    }
    if (ts === this.lastTs) {
      this.sequence = (this.sequence + 1) & 0xfff
      if (this.sequence === 0) {
        ts = this.waitUntil(this.lastTs + 1)
      }
    } else {
      this.sequence = 0
    }
    this.lastTs = ts
    const id =
      (BigInt(ts - this.epoch) << 22n) |
      (BigInt(this.datacenterId) << 17n) |
      (BigInt(this.workerId) << 12n) |
      BigInt(this.sequence)
    return id.toString()
  }

  private waitUntil(target: number): number {
    let ts = Date.now()
    while (ts < target) ts = Date.now()
    return ts
  }
}

function clampBits(n: number, bits: number): number {
  const max = (1 << bits) - 1
  const v = Math.floor(Number(n) || 0)
  return Math.min(max, Math.max(0, v))
}

export function parseSnowflake(
  id: string,
  epoch = Date.UTC(2020, 0, 1),
): {
  id: string
  timestamp: number
  iso: string
  datacenterId: number
  workerId: number
  sequence: number
} | null {
  if (!/^\d+$/.test(id.trim())) return null
  try {
    const n = BigInt(id.trim())
    const sequence = Number(n & 0xfffn)
    const workerId = Number((n >> 12n) & 0x1fn)
    const datacenterId = Number((n >> 17n) & 0x1fn)
    const timestamp = Number(n >> 22n) + epoch
    return {
      id: id.trim(),
      timestamp,
      iso: new Date(timestamp).toISOString(),
      datacenterId,
      workerId,
      sequence,
    }
  } catch {
    return null
  }
}

export function generateIds(
  kind: IdKind,
  count: number,
  opts?: {
    nanoidSize?: number
    alphabet?: string
    snowflake?: SnowflakeGenerator
  },
): string[] {
  const n = Math.min(500, Math.max(1, Math.floor(count)))
  const out: string[] = []
  const flake = opts?.snowflake ?? new SnowflakeGenerator()
  for (let i = 0; i < n; i++) {
    if (kind === 'uuid-v4') out.push(generateUuidV4())
    else if (kind === 'nanoid') out.push(generateNanoid(opts?.nanoidSize ?? 21, opts?.alphabet))
    else out.push(flake.next())
  }
  return out
}
