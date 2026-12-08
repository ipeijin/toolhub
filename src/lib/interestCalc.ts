import {
  buildCashflows,
  irr,
  simpleAnnualRate,
  type FlowSegment,
} from './finance'

export type InterestMode = 'general' | 'wholeLife' | 'annuity'

export interface CashRow {
  id: number
  start: string
  end: string
  amount: string
}

export interface ValueRow {
  id: number
  target: string
  value: string
}

export interface CalcForm {
  payPeriod: string
  annualPremium: string
  entryAge: string
  cashRows: CashRow[]
  valueRows: ValueRow[]
  decimals: number
  showSimple: boolean
  showCompound: boolean
  planName: string
}

export interface ResultRow {
  label: string
  target: number
  targetYears: number
  totalPremium: number
  totalIncome: number
  cashValue: number
  totalBenefit: number
  simpleRate?: number
  compoundRate?: number
  inferred?: boolean
}

interface ParsedValueRow {
  target: number
  value: number
  inferred?: boolean
}

export const MODE_TABS: { label: string; value: InterestMode }[] = [
  { label: '通用版', value: 'general' },
  { label: '增额寿版', value: 'wholeLife' },
  { label: '年金版', value: 'annuity' },
]

export function defaultForms(): Record<InterestMode, CalcForm> {
  return {
    general: {
      payPeriod: '5',
      annualPremium: '20000',
      entryAge: '',
      cashRows: [{ id: 1, start: '10', end: '10', amount: '40000' }],
      valueRows: [{ id: 2, target: '19', value: '120000' }],
      decimals: 2,
      showSimple: true,
      showCompound: true,
      planName: '',
    },
    wholeLife: {
      payPeriod: '5',
      annualPremium: '50000',
      entryAge: '',
      cashRows: [
        { id: 3, start: '20', end: '50', amount: '10000' },
        { id: 4, start: '50', end: '60', amount: '10000' },
      ],
      valueRows: [
        { id: 5, target: '15', value: '340000' },
        { id: 6, target: '20', value: '430000' },
        { id: 7, target: '25', value: '545000' },
        { id: 8, target: '30', value: '690000' },
      ],
      decimals: 2,
      showSimple: true,
      showCompound: true,
      planName: '',
    },
    annuity: {
      payPeriod: '10',
      annualPremium: '20000',
      entryAge: '10',
      cashRows: [
        { id: 6, start: '20', end: '30', amount: '5000' },
        { id: 7, start: '30', end: '40', amount: '10000' },
        { id: 8, start: '50', end: '100', amount: '5000' },
      ],
      valueRows: [
        { id: 9, target: '60', value: '1397758' },
        { id: 10, target: '70', value: '1023638' },
        { id: 11, target: '80', value: '610214' },
      ],
      decimals: 2,
      showSimple: true,
      showCompound: true,
      planName: '',
    },
  }
}

export function parseNum(value: string): number {
  const num = Number(String(value || '').replace(/,/g, ''))
  return Number.isFinite(num) ? num : 0
}

export function formatMoney(value: number): string {
  return Math.round(value || 0).toLocaleString('zh-CN')
}

export function formatPercent(rate: number | undefined, decimals: number): string {
  if (rate == null || !Number.isFinite(rate)) return '—'
  return `${(rate * 100).toFixed(decimals)}%`
}

function targetYears(mode: InterestMode, form: CalcForm, target: number): number {
  if (mode !== 'annuity') return target
  const entryAge = parseNum(form.entryAge)
  return Math.max(1, target - entryAge + 1)
}

function incomeForTarget(mode: InterestMode, form: CalcForm, target: number): number {
  let total = 0
  const entryAge = parseNum(form.entryAge)
  for (const row of form.cashRows) {
    const start = parseNum(row.start)
    const end = parseNum(row.end)
    const amount = parseNum(row.amount)
    if (!start || !end || !amount) continue
    const from = mode === 'annuity' ? Math.max(start, entryAge) : start
    const to = Math.min(end, target)
    if (to >= from) total += (to - from + 1) * amount
  }
  return total
}

function cashflows(
  mode: InterestMode,
  form: CalcForm,
  target: number,
  cashValue: number,
): number[] {
  const years = targetYears(mode, form, target)
  const payPeriod = parseNum(form.payPeriod)
  const premium = parseNum(form.annualPremium)
  const entryAge = parseNum(form.entryAge)

  const segments: FlowSegment[] = [
    { start: 1, end: payPeriod, amount: -premium },
  ]
  for (const row of form.cashRows) {
    const start = parseNum(row.start)
    const end = parseNum(row.end)
    const amount = parseNum(row.amount)
    if (!start || !end || !amount) continue
    segments.push({
      start: mode === 'annuity' ? start - entryAge + 1 : start,
      end: mode === 'annuity' ? end - entryAge + 1 : end,
      amount,
    })
  }
  return buildCashflows(years, segments, cashValue)
}

function parsedValueRows(form: CalcForm): ParsedValueRow[] {
  const seen = new Set<number>()
  return form.valueRows
    .map((row) => ({ target: parseNum(row.target), value: parseNum(row.value) }))
    .filter((row) => row.target > 0 && row.value > 0)
    .sort((a, b) => a.target - b.target)
    .filter((row) => {
      if (seen.has(row.target)) return false
      seen.add(row.target)
      return true
    })
}

/** 增额寿 / 年金在只填一组现价时，按参考项目规则推算邻近节点 */
function expandValueRows(
  mode: InterestMode,
  form: CalcForm,
  rows: ParsedValueRow[],
): ParsedValueRow[] {
  if (mode === 'general' || rows.length !== 1) return rows
  const base = rows[0]!
  const generated: ParsedValueRow[] = []

  if (mode === 'wholeLife') {
    const step = base.target >= 40 ? 10 : 5
    const targets = [
      base.target - step * 3,
      base.target - step * 2,
      base.target - step,
      base.target,
    ].filter((target) => target > parseNum(form.payPeriod))
    const annualGrowth = 0.032
    for (const target of targets) {
      const yearsBeforeBase = base.target - target
      generated.push({
        target,
        value: Math.round(base.value / Math.pow(1 + annualGrowth, yearsBeforeBase)),
        inferred: target !== base.target,
      })
    }
  } else {
    const entryAge = parseNum(form.entryAge)
    const step = 10
    const canLookBack = base.target - step * 2 > entryAge
    const targets = canLookBack
      ? [base.target - step * 2, base.target - step, base.target]
      : [base.target, base.target + step, base.target + step * 2]
    const decadeFactor = 0.73
    for (const target of targets) {
      const decadeDelta = (target - base.target) / step
      generated.push({
        target,
        value: Math.round(base.value * Math.pow(decadeFactor, decadeDelta)),
        inferred: target !== base.target,
      })
    }
  }

  const unique = new Map<number, ParsedValueRow>()
  for (const row of generated) unique.set(row.target, row)
  return [...unique.values()].sort((a, b) => a.target - b.target)
}

export function calculateInterest(
  mode: InterestMode,
  form: CalcForm,
): { ok: true; rows: ResultRow[] } | { ok: false; error: string } {
  const payPeriod = parseNum(form.payPeriod)
  const premium = parseNum(form.annualPremium)
  if (!payPeriod || !premium) {
    return { ok: false, error: '请填写缴费期限和年缴保费' }
  }
  if (mode === 'annuity' && !parseNum(form.entryAge)) {
    return { ok: false, error: '请填写投保年龄' }
  }

  const valueRows = expandValueRows(mode, form, parsedValueRows(form))
  const rows: ResultRow[] = []
  for (const row of valueRows) {
    const { target, value } = row
    const years = targetYears(mode, form, target)
    const totalPremium = premium * Math.min(payPeriod, years)
    const totalIncome = incomeForTarget(mode, form, target)
    const totalBenefit = totalIncome + value
    rows.push({
      label: mode === 'annuity' ? `${target}岁` : `第${target}年`,
      target,
      targetYears: years,
      totalPremium,
      totalIncome,
      cashValue: value,
      totalBenefit,
      simpleRate: simpleAnnualRate(totalPremium, totalBenefit, years),
      compoundRate: irr(cashflows(mode, form, target, value)),
      inferred: row.inferred,
    })
  }

  if (!rows.length) {
    return { ok: false, error: '请至少填写一组现金价值' }
  }
  return { ok: true, rows }
}
