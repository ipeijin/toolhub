/** 中国大陆身份证号生成 / 校验（仅供软件测试） */

export type Sex = '男' | '女'

export function getCheckDigit(id17: string): string {
  if (!/^\d{17}$/.test(id17)) {
    throw new Error('本体码必须为 17 位数字')
  }
  let sum = 0
  for (let i = 0; i < 17; i++) {
    sum += ((1 << (17 - i)) % 11) * Number(id17[i])
  }
  const digit = (12 - (sum % 11)) % 11
  return digit < 10 ? String(digit) : 'X'
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function buildBirthCode(year: number, month: number, day: number): string {
  return `${year}${pad2(month)}${pad2(day)}`
}

/** 顺序码末位：男奇女偶；返回 000–999 中符合性别的完整三位顺序码 */
function randomSequenceCode(sex: Sex): string {
  const base = Math.floor(Math.random() * 500) * 2 // 0,2,4,…,998
  const code = sex === '男' ? base + 1 : base
  return String(code).padStart(3, '0')
}

function matchesSex(sequence: number, sex: Sex): boolean {
  const digit = sequence % 10
  return sex === '男' ? digit % 2 === 1 : digit % 2 === 0
}

export function generateIdNumber(
  areaCode: string,
  year: number,
  month: number,
  day: number,
  sex: Sex,
  sequenceCode?: string,
): string {
  if (!/^\d{6}$/.test(areaCode)) {
    throw new Error('地区码必须为 6 位数字')
  }
  const seq = sequenceCode ?? randomSequenceCode(sex)
  if (!/^\d{3}$/.test(seq)) {
    throw new Error('顺序码必须为 3 位数字')
  }
  const body = areaCode + buildBirthCode(year, month, day) + seq
  return body + getCheckDigit(body)
}

/** 生成一条不在 used 中的身份证号；空间耗尽时返回 null */
export function generateUniqueIdNumber(
  areaCode: string,
  year: number,
  month: number,
  day: number,
  sex: Sex,
  used: Set<string>,
): string | null {
  for (let attempt = 0; attempt < 80; attempt++) {
    const id = generateIdNumber(areaCode, year, month, day, sex)
    if (!used.has(id)) return id
  }
  for (let seq = 0; seq < 1000; seq++) {
    if (!matchesSex(seq, sex)) continue
    const id = generateIdNumber(
      areaCode,
      year,
      month,
      day,
      sex,
      String(seq).padStart(3, '0'),
    )
    if (!used.has(id)) return id
  }
  return null
}

/**
 * 在同一地区+生日+性别下生成 count 个互不重复的身份证号。
 * 用顺序码穷举保证数量与请求一致（该组合最多 500 个）。
 */
export function generateIdNumbers(
  areaCode: string,
  year: number,
  month: number,
  day: number,
  sex: Sex,
  count = 7,
): string[] {
  const n = Math.min(500, Math.max(0, Math.floor(count)))
  if (n === 0) return []

  const pool: number[] = []
  for (let i = 0; i < 1000; i++) {
    if (matchesSex(i, sex)) pool.push(i)
  }
  // Fisher–Yates 打乱，再取前 n 个，既随机又保证数量
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }

  const take = Math.min(n, pool.length)
  const out: string[] = []
  for (let i = 0; i < take; i++) {
    out.push(
      generateIdNumber(
        areaCode,
        year,
        month,
        day,
        sex,
        String(pool[i]!).padStart(3, '0'),
      ),
    )
  }
  return out
}

export function verifyIdNumber(id: string): boolean {
  const normalized = id.trim().toUpperCase()
  if (!/^\d{17}[\dX]$/.test(normalized)) return false
  return getCheckDigit(normalized.slice(0, 17)) === normalized[17]
}

export function parseIdNumber(id: string): {
  areaCode: string
  birthday: string
  sex: Sex
  valid: boolean
} | null {
  const normalized = id.trim().toUpperCase()
  if (!/^\d{17}[\dX]$/.test(normalized)) return null
  const areaCode = normalized.slice(0, 6)
  const y = normalized.slice(6, 10)
  const m = normalized.slice(10, 12)
  const d = normalized.slice(12, 14)
  const sexCode = Number(normalized[16])
  return {
    areaCode,
    birthday: `${y}-${m}-${d}`,
    sex: sexCode % 2 === 1 ? '男' : '女',
    valid: verifyIdNumber(normalized),
  }
}

/** 按「距周岁生日还有 N 天」反推出生年月日 */
export function ageToBirthday(age: number, daysUntilBirthday: number): {
  year: number
  month: number
  day: number
} {
  const today = new Date()
  const target = new Date(today)
  target.setDate(today.getDate() + daysUntilBirthday)
  return {
    year: today.getFullYear() - age,
    month: target.getMonth() + 1,
    day: target.getDate(),
  }
}
