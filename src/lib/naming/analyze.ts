import { getCharInfo } from './chars'
import { calcWuGe, wugeScore } from './wuge'
import { relation } from './wuxing'
import type { BaZiProfile, DimensionScore, Gender, NameAnalysis, WuXing } from './types'

const TONE_FLOW: Record<string, number> = {
  // 声调串和谐度粗评分
  '1-1': 70,
  '1-2': 88,
  '1-3': 82,
  '1-4': 90,
  '2-1': 85,
  '2-2': 72,
  '2-3': 90,
  '2-4': 86,
  '3-1': 88,
  '3-2': 84,
  '3-3': 55,
  '3-4': 92,
  '4-1': 90,
  '4-2': 86,
  '4-3': 80,
  '4-4': 68,
}

function yinYangOfStroke(stroke: number): '阴' | '阳' {
  return stroke % 2 === 0 ? '阴' : '阳'
}

function wuxingFitScore(
  charWx: WuXing[],
  baZi: BaZiProfile | null | undefined,
): { score: number; detail: string } {
  if (!baZi) {
    // 无八字时看名内五行是否相生连贯
    if (charWx.length < 2) return { score: 78, detail: '未提供八字，按单字五行中性评估' }
    let good = 0
    for (let i = 0; i < charWx.length - 1; i++) {
      const r = relation(charWx[i]!, charWx[i + 1]!)
      if (r === '我生' || r === '比和' || r === '生我') good += 1
    }
    const score = 60 + Math.round((good / (charWx.length - 1)) * 35)
    return { score, detail: `名内五行链：${charWx.join('→')}` }
  }

  const preferred = new Set(baZi.preferred)
  const hit = charWx.filter((w) => preferred.has(w)).length
  const missFix = charWx.filter((w) => baZi.missing.includes(w)).length
  let score = 55 + hit * 14 + missFix * 10

  // 日主过弱时，用印/比加分
  for (const w of charWx) {
    const r = relation(w, baZi.dayMasterWuXing)
    if (r === '我生' || r === '比和') score += 4
    if (r === '克我') score -= 3
  }

  score = Math.max(35, Math.min(98, score))
  return {
    score,
    detail: `喜用倾向 ${baZi.preferred.join('、')}；名字五行 ${charWx.join('、')}`,
  }
}

function soundScore(chars: ReturnType<typeof getCharInfo>[]): { score: number; detail: string } {
  if (chars.length === 0) return { score: 60, detail: '无读音数据' }
  const tones = chars.map((c) => c.tone)
  let sum = 0
  let n = 0
  for (let i = 0; i < tones.length - 1; i++) {
    const key = `${tones[i]}-${tones[i + 1]}`
    sum += TONE_FLOW[key] ?? 75
    n += 1
  }
  // 避免声母完全相同造成拗口（简单：拼音首字母相同扣分）
  let penalty = 0
  for (let i = 0; i < chars.length - 1; i++) {
    const a = chars[i]?.pinyin[0]
    const b = chars[i + 1]?.pinyin[0]
    if (a && b && a === b) penalty += 8
  }
  const base = n ? sum / n : 80
  const score = Math.max(40, Math.min(96, Math.round(base - penalty)))
  const py = chars.map((c) => (c.pinyin ? `${c.pinyin}${c.tone}` : c.char)).join(' · ')
  return { score, detail: `读音 ${py}` }
}

function meaningScore(
  chars: ReturnType<typeof getCharInfo>[],
  gender: Gender | undefined,
  wishes: string[],
): { score: number; detail: string; poemHint?: string } {
  let score = 72
  const meanings = chars.map((c) => c.meaning)
  const tags = chars.flatMap((c) => c.tags)

  if (gender) {
    for (const c of chars) {
      if (c.gender === '中' || c.gender === gender) score += 4
      else score -= 10
    }
  }

  if (wishes.length) {
    let hit = 0
    for (const w of wishes) {
      const key = w.trim()
      if (!key) continue
      if (tags.some((t) => t.includes(key) || key.includes(t))) hit += 1
      if (meanings.some((m) => m.includes(key))) hit += 1
    }
    score += Math.min(18, hit * 6)
  }

  // 寓意冲突粗检
  const badPairs = [
    ['冷', '冰'],
    ['霜', '寒'],
  ]
  for (const [a, b] of badPairs) {
    if (chars.some((c) => c.char === a) && chars.some((c) => c.char === b)) score -= 8
  }

  score = Math.max(40, Math.min(97, score))
  const poemHint = meanings[0]
  return {
    score,
    detail: meanings.join('；'),
    poemHint,
  }
}

function cultureScore(chars: ReturnType<typeof getCharInfo>[]): { score: number; detail: string } {
  if (!chars.length) return { score: 70, detail: '' }
  const modernAvg = chars.reduce((s, c) => s + c.modern, 0) / chars.length
  // 过时字略降，过潮也不额外拔高太多
  let score = 55 + modernAvg * 8
  if (chars.every((c) => c.modern >= 4)) score += 6
  if (chars.some((c) => c.modern <= 2)) score -= 4
  score = Math.max(45, Math.min(96, Math.round(score)))
  return { score, detail: `时代感均分 ${modernAvg.toFixed(1)}/5，兼顾传统与当代审美` }
}

function gradeOf(score: number): string {
  if (score >= 92) return '上上'
  if (score >= 85) return '上吉'
  if (score >= 78) return '中上'
  if (score >= 70) return '中平'
  if (score >= 60) return '中下'
  return '待斟酌'
}

export function analyzeName(options: {
  surname: string
  given: string
  gender?: Gender
  wishes?: string[]
  baZi?: BaZiProfile | null
}): NameAnalysis {
  const surname = options.surname.trim()
  const given = options.given.trim()
  const fullName = surname + given
  const givenChars = [...given].map((ch) => getCharInfo(ch))
  const allChars = [...surname, ...given].map((ch) => getCharInfo(ch))
  const { wuge, sancai } = calcWuGe(surname, given)

  const charWx = givenChars.map((c) => c.wuxing)
  const wx = wuxingFitScore(charWx, options.baZi)
  const wg = wugeScore(wuge, sancai)
  const sound = soundScore(givenChars)
  const meaning = meaningScore(givenChars, options.gender, options.wishes ?? [])
  const culture = cultureScore(givenChars)

  // 阴阳搭配
  const yy = allChars.map((c) => yinYangOfStroke(c.stroke))
  const yin = yy.filter((x) => x === '阴').length
  const yang = yy.filter((x) => x === '阳').length
  let yyScore = 70
  if (Math.abs(yin - yang) <= 1) yyScore = 90
  else if (Math.abs(yin - yang) === 2) yyScore = 78
  else yyScore = 60

  const shuliAvg =
    wuge.filter((g) => g.name === '人格' || g.name === '总格').reduce((s, g) => {
      return s + (g.luck === '吉' ? 92 : g.luck === '半吉' ? 68 : 40)
    }, 0) / 2

  const dimensions: DimensionScore[] = [
    { key: 'bazi', label: '八字五行', score: wx.score, detail: wx.detail },
    { key: 'wuge', label: '三才五格', score: wg, detail: sancai.comment },
    { key: 'shuli', label: '数理吉象', score: Math.round(shuliAvg), detail: '人格/总格数理为主' },
    {
      key: 'yinyang',
      label: '阴阳搭配',
      score: yyScore,
      detail: `笔画阴阳 ${yy.join('')}（阴${yin}阳${yang}）`,
    },
    { key: 'sound', label: '音形和谐', score: sound.score, detail: sound.detail },
    { key: 'meaning', label: '字义寓意', score: meaning.score, detail: meaning.detail },
    { key: 'culture', label: '时代文化', score: culture.score, detail: culture.detail },
  ]

  const weights: Record<string, number> = {
    bazi: 0.22,
    wuge: 0.18,
    shuli: 0.12,
    yinyang: 0.08,
    sound: 0.14,
    meaning: 0.16,
    culture: 0.1,
  }

  const totalScore = Math.round(
    dimensions.reduce((s, d) => s + d.score * (weights[d.key] ?? 0.1), 0),
  )

  const highlights: string[] = []
  const risks: string[] = []

  if (sancai.luck === '吉') highlights.push(`三才「${sancai.text}」配置较佳`)
  if (sancai.luck === '凶') risks.push(`三才「${sancai.text}」偏克，建议换字或调整结构`)

  const person = wuge.find((g) => g.name === '人格')
  const zong = wuge.find((g) => g.name === '总格')
  if (person?.luck === '吉') highlights.push(`人格 ${person.value} 数理吉`)
  if (zong?.luck === '凶') risks.push(`总格 ${zong.value} 数理偏弱`)

  if (options.baZi?.missing.length) {
    const fixed = charWx.filter((w) => options.baZi!.missing.includes(w))
    if (fixed.length) highlights.push(`补足八字所缺：${[...new Set(fixed)].join('、')}`)
    else risks.push(`尚未明显补到缺五行（${options.baZi.missing.join('、')}）`)
  }

  if (sound.score >= 88) highlights.push('声调起伏顺口')
  if (sound.score < 65) risks.push('读音略拗口，可考虑换字调调')

  if (yyScore >= 88) highlights.push('阴阳笔画搭配均衡')

  return {
    fullName,
    surname,
    given,
    chars: givenChars,
    totalScore,
    grade: gradeOf(totalScore),
    dimensions,
    wuge,
    sancai,
    yinYang: yy.join(''),
    wuxingChain: [...surname].map((c) => getCharInfo(c).wuxing).concat(charWx).join('→'),
    highlights,
    risks,
    poemHint: meaning.poemHint,
  }
}
