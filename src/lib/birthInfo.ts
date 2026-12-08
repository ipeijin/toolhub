/** 年龄与生辰详情（农历库按需加载） */

type LunarParts = {
  ganZhiYear: string
  shengXiao: string
  lunarMonthDay: string
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365
}

function birthdayNotPassedYet(
  nowMonth: number,
  nowDay: number,
  birthMonth: number,
  birthDay: number,
): boolean {
  if (nowMonth < birthMonth) return true
  if (nowMonth > birthMonth) return false
  return nowDay <= birthDay
}

export function getAge(year: number, month: number, day: number): number {
  const now = new Date()
  const base = now.getFullYear() - year
  return birthdayNotPassedYet(now.getMonth() + 1, now.getDate(), month, day)
    ? base - 1
    : base
}

export function getBirthdayCountdown(month: number, day: number): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const nowYear = today.getFullYear()
  const notPassed = birthdayNotPassedYet(
    today.getMonth() + 1,
    today.getDate(),
    month,
    day,
  )
  const targetYear = notPassed ? nowYear : nowYear + 1
  const future = new Date(targetYear, month - 1, day)
  let countdown = Math.round((future.getTime() - today.getTime()) / 86400000)
  if (countdown === daysInYear(nowYear)) countdown = 0
  return countdown
}

let lunarModulePromise: Promise<typeof import('lunar-javascript')> | null = null

function loadLunar() {
  if (!lunarModulePromise) {
    lunarModulePromise = import('lunar-javascript')
  }
  return lunarModulePromise
}

export async function getLunarParts(
  year: number,
  month: number,
  day: number,
): Promise<LunarParts> {
  const { Solar } = await loadLunar()
  const lunar = Solar.fromYmd(year, month, day).getLunar()
  const leap = lunar.getMonth() < 0 ? '闰' : ''
  return {
    ganZhiYear: `${lunar.getYearInGanZhi()}年`,
    shengXiao: lunar.getYearShengXiao(),
    lunarMonthDay: `${leap}${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
  }
}

/** 对齐原 generate_id_number 生辰文案（异步：首次会拉取农历 chunk） */
export async function describeBirth(
  year: number,
  month: number,
  day: number,
): Promise<{ title: string; detail: string }> {
  const title = `${year}年${month}月${day}日出生的年龄：`
  const age = getAge(year, month, day)
  const countdown = getBirthdayCountdown(month, day)
  const { ganZhiYear, shengXiao, lunarMonthDay } = await getLunarParts(year, month, day)

  if (age < 0) {
    return {
      title,
      detail: `不出意外的话你还有${countdown}天出生，祝你好运...`,
    }
  }

  if (age === 0 && countdown > 0) {
    const daysLived = daysInYear(year) - countdown
    return {
      title,
      detail: `当前${daysLived}天 出生于 ${ganZhiYear}（${shengXiao}年）${lunarMonthDay}，距离${age + 1}岁生日还有${countdown}天`,
    }
  }

  if (countdown === 0) {
    return {
      title,
      detail: `当前${age + 1}岁 出生于 ${ganZhiYear}（${shengXiao}年）${lunarMonthDay}，祝你生日快乐！`,
    }
  }

  return {
    title,
    detail: `当前${age}岁 出生于 ${ganZhiYear}（${shengXiao}年）${lunarMonthDay}，距离${age + 1}岁生日还有${countdown}天`,
  }
}
