/** 银行卡号生成（Luhn 校验，仅供软件测试） */

export interface BinInfo {
  bin: string
  cn: string
  card_name: string
}

export type CardType = '借记卡' | '贷记卡'

export type BankBinMap = Record<string, Partial<Record<CardType, BinInfo>>>

/** 标准 Luhn 校验位 */
export function luhnCheckDigit(payload: string): string {
  if (!/^\d+$/.test(payload)) {
    throw new Error('卡号前缀必须为数字')
  }
  let sum = 0
  const reversed = payload.split('').reverse()
  for (let i = 0; i < reversed.length; i++) {
    let n = Number(reversed[i])
    if (i % 2 === 0) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return String((10 - (sum % 10)) % 10)
}

export function verifyBankNumber(number: string): boolean {
  const digits = number.replace(/\s/g, '')
  if (!/^\d{12,19}$/.test(digits)) return false
  const payload = digits.slice(0, -1)
  return luhnCheckDigit(payload) === digits.slice(-1)
}

function randomDigits(length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) {
    out += String(Math.floor(Math.random() * 10))
  }
  return out
}

export function generateBankNumber(bin: string, totalLength: number): string {
  const cn = Number(totalLength)
  if (!bin || !cn || cn <= bin.length + 1) {
    throw new Error('BIN 或卡号长度无效')
  }
  const orderLen = cn - bin.length - 1
  const payload = bin + randomDigits(orderLen)
  return payload + luhnCheckDigit(payload)
}

export function generateBankNumbers(
  bin: string,
  totalLength: number,
  count = 14,
): string[] {
  const set = new Set<string>()
  let guard = 0
  while (set.size < count && guard < count * 20) {
    set.add(generateBankNumber(bin, totalLength))
    guard += 1
  }
  return [...set]
}

export function listBanks(binMap: BankBinMap): string[] {
  return Object.keys(binMap).sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

export function getBinInfo(
  binMap: BankBinMap,
  bankName: string,
  cardType: CardType,
): BinInfo | null {
  const info = binMap[bankName]?.[cardType]
  if (!info || !info.bin || !info.cn) return null
  return info
}

export const QUICK_BANKS = [
  '中国银行',
  '农业银行',
  '工商银行',
  '建设银行',
  '邮储银行',
  '浦发银行',
  '招商银行',
  '中信银行',
  '平安银行',
] as const
