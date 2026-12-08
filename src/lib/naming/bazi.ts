import { GAN_WUXING, WUXING_ORDER, ZHI_WUXING, generatedBy, generates } from './wuxing'
import type { BaZiPillar, BaZiProfile, CalendarKind, WuXing } from './types'

export type BirthInput = {
  calendar: CalendarKind
  year: number
  month: number
  day: number
  hour: number
  minute: number
  /** 农历闰月 */
  leapMonth?: boolean
}

function pillar(
  ganZhi: string,
  wuXing: string,
  naYin: string,
  shiShen: string,
): BaZiPillar {
  return {
    ganZhi,
    gan: ganZhi[0] ?? '',
    zhi: ganZhi[1] ?? '',
    wuXing,
    naYin,
    shiShen,
  }
}

function emptyCounts(): Record<WuXing, number> {
  return { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
}

function addGanZhi(counts: Record<WuXing, number>, ganZhi: string) {
  const gan = ganZhi[0]
  const zhi = ganZhi[1]
  if (gan && GAN_WUXING[gan]) counts[GAN_WUXING[gan]] += 1.2
  if (zhi && ZHI_WUXING[zhi]) counts[ZHI_WUXING[zhi]] += 1
}

export async function analyzeBaZi(input: BirthInput): Promise<BaZiProfile> {
  const { Solar, Lunar } = await import('lunar-javascript')

  let lunar
  if (input.calendar === '农历') {
    const month = input.leapMonth ? -Math.abs(input.month) : input.month
    lunar = Lunar.fromYmdHms(
      input.year,
      month,
      input.day,
      input.hour,
      input.minute,
      0,
    )
  } else {
    lunar = Solar.fromYmdHms(
      input.year,
      input.month,
      input.day,
      input.hour,
      input.minute,
      0,
    ).getLunar()
  }

  const ec = lunar.getEightChar()
  const pillars = {
    year: pillar(ec.getYear(), ec.getYearWuXing(), ec.getYearNaYin(), ec.getYearShiShenGan()),
    month: pillar(ec.getMonth(), ec.getMonthWuXing(), ec.getMonthNaYin(), ec.getMonthShiShenGan()),
    day: pillar(ec.getDay(), ec.getDayWuXing(), ec.getDayNaYin(), ec.getDayShiShenGan()),
    time: pillar(ec.getTime(), ec.getTimeWuXing(), ec.getTimeNaYin(), ec.getTimeShiShenGan()),
  }

  const counts = emptyCounts()
  for (const p of Object.values(pillars)) addGanZhi(counts, p.ganZhi)

  // 月令权重略高
  const monthZhi = pillars.month.zhi
  if (monthZhi && ZHI_WUXING[monthZhi]) counts[ZHI_WUXING[monthZhi]] += 0.6

  const dayMaster = pillars.day.gan
  const dayMasterWuXing = GAN_WUXING[dayMaster] ?? '土'

  const sorted = [...WUXING_ORDER].sort((a, b) => counts[a] - counts[b])
  const avg = WUXING_ORDER.reduce((s, k) => s + counts[k], 0) / 5
  const missing = WUXING_ORDER.filter((k) => counts[k] < 0.2)
  const weak = sorted.filter((k) => counts[k] < avg * 0.75 && !missing.includes(k)).slice(0, 2)

  const preferred: WuXing[] = []
  const pushUnique = (w: WuXing) => {
    if (!preferred.includes(w)) preferred.push(w)
  }

  for (const m of missing) pushUnique(m)
  for (const w of weak) pushUnique(w)

  // 日主偏弱则喜印比；偏强则喜食伤财
  const selfCount = counts[dayMasterWuXing]
  if (selfCount < avg) {
    pushUnique(generatedBy(dayMasterWuXing)) // 印
    pushUnique(dayMasterWuXing) // 比劫
  } else {
    pushUnique(generates(dayMasterWuXing)) // 食伤
  }

  // 起名至少给 1–3 个喜用倾向
  const finalPreferred = preferred.slice(0, 3)
  if (!finalPreferred.length) finalPreferred.push(dayMasterWuXing)

  const leap = lunar.getMonth() < 0 ? '闰' : ''
  const lunarText = `${lunar.getYearInGanZhi()}年${leap}${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} ${pillars.time.ganZhi}时`
  const shengXiao = lunar.getYearShengXiao()

  const missText = missing.length ? `五行缺${missing.join('、')}` : '五行相对较全'
  const preferText = `起名宜补/扶：${finalPreferred.join('、')}`
  const summary = `日主${dayMaster}（${dayMasterWuXing}），属${shengXiao}。${missText}。${preferText}。`

  return {
    pillars,
    dayMaster,
    dayMasterWuXing,
    shengXiao,
    lunarText,
    counts: {
      木: round1(counts.木),
      火: round1(counts.火),
      土: round1(counts.土),
      金: round1(counts.金),
      水: round1(counts.水),
    },
    missing,
    weak,
    preferred: finalPreferred,
    summary,
  }
}

function round1(n: number) {
  return Math.round(n * 10) / 10
}
