export interface FlowSegment {
  /** 起始年度（含），1 基 */
  start: number
  /** 终止年度（含），1 基 */
  end: number
  /** 每年金额，正数为流入、负数为流出 */
  amount: number
}

/**
 * 按年度构造现金流数组：下标即年度，第 0 位恒为 0；末年追加 terminalValue（如期末现金价值）。
 */
export function buildCashflows(
  years: number,
  segments: FlowSegment[],
  terminalValue = 0,
): number[] {
  const span = Math.max(0, Math.floor(years))
  const flows = Array.from({ length: span + 1 }, () => 0)
  for (const segment of segments) {
    const amount = Number(segment.amount || 0)
    if (!amount) continue
    const from = Math.max(1, Math.floor(segment.start))
    const to = Math.min(span, Math.floor(segment.end))
    for (let year = from; year <= to; year += 1) flows[year] += amount
  }
  if (span >= 1) flows[span] += Number(terminalValue || 0)
  return flows
}

/** 净现值：对逐年现金流以年化利率 rate 贴现求和。 */
export function npv(rate: number, flows: number[]): number {
  return flows.reduce(
    (sum, value, index) => sum + value / Math.pow(1 + rate, index),
    0,
  )
}

/**
 * 内部收益率（IRR / 年化复利）：二分法求解 NPV(rate)=0。
 * 现金流必须同时含正负项，否则无解。
 */
export function irr(flows: number[]): number | undefined {
  const hasPositive = flows.some((value) => value > 0)
  const hasNegative = flows.some((value) => value < 0)
  if (!hasPositive || !hasNegative) return undefined

  let low = -0.95
  let high = 1
  let lowVal = npv(low, flows)
  let highVal = npv(high, flows)

  for (let i = 0; i < 40 && lowVal * highVal > 0; i += 1) {
    high *= 2
    highVal = npv(high, flows)
  }
  if (lowVal * highVal > 0) return undefined

  for (let i = 0; i < 80; i += 1) {
    const mid = (low + high) / 2
    const midVal = npv(mid, flows)
    if (Math.abs(midVal) < 0.000001) return mid
    if (lowVal * midVal <= 0) {
      high = mid
      highVal = midVal
    } else {
      low = mid
      lowVal = midVal
    }
  }
  return (low + high) / 2
}

/**
 * 单利年化：以总保费为本金，(总利益 − 总保费) 平均摊到每一年。
 */
export function simpleAnnualRate(
  totalPremium: number,
  totalBenefit: number,
  years: number,
): number | undefined {
  if (!(totalPremium > 0) || !(years > 0)) return undefined
  return (totalBenefit - totalPremium) / totalPremium / years
}
