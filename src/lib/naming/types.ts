export type WuXing = '木' | '火' | '土' | '金' | '水'
export type Gender = '男' | '女'
export type NameForm = '单字' | '双字' | '叠字'
export type CalendarKind = '公历' | '农历'

export type CharInfo = {
  char: string
  /** 康熙笔画（五格用） */
  stroke: number
  wuxing: WuXing
  pinyin: string
  tone: 1 | 2 | 3 | 4
  meaning: string
  gender: '男' | '女' | '中'
  tags: string[]
  modern: number
}

export type BaZiPillar = {
  ganZhi: string
  gan: string
  zhi: string
  wuXing: string
  naYin: string
  shiShen: string
}

export type BaZiProfile = {
  pillars: {
    year: BaZiPillar
    month: BaZiPillar
    day: BaZiPillar
    time: BaZiPillar
  }
  dayMaster: string
  dayMasterWuXing: WuXing
  shengXiao: string
  lunarText: string
  counts: Record<WuXing, number>
  missing: WuXing[]
  weak: WuXing[]
  /** 起名宜补五行（喜用倾向） */
  preferred: WuXing[]
  summary: string
}

export type WuGeItem = {
  name: '天格' | '人格' | '地格' | '外格' | '总格'
  value: number
  wuXing: WuXing
  luck: '吉' | '半吉' | '凶'
  label: string
}

export type SanCaiResult = {
  heaven: WuXing
  person: WuXing
  earth: WuXing
  text: string
  luck: '吉' | '半吉' | '凶'
  score: number
  comment: string
}

export type DimensionScore = {
  key: string
  label: string
  score: number
  detail: string
}

export type NameAnalysis = {
  fullName: string
  surname: string
  given: string
  chars: CharInfo[]
  totalScore: number
  grade: string
  dimensions: DimensionScore[]
  wuge: WuGeItem[]
  sancai: SanCaiResult
  yinYang: string
  wuxingChain: string
  highlights: string[]
  risks: string[]
  poemHint?: string
}

export type GenerateOptions = {
  surname: string
  gender: Gender
  form: NameForm
  preferredWuXing: WuXing[]
  wishes: string[]
  avoid: string
  count: number
  baZi?: BaZiProfile | null
}

export type GeneratedName = {
  fullName: string
  given: string
  analysis: NameAnalysis
}
