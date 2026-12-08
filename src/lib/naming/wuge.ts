import { getCharInfo, getSurnameStrokes } from './chars'
import { luckScore, sancaiLuck, shuliInfo, shuliWuXing } from './wuxing'
import type { SanCaiResult, WuGeItem } from './types'

export function calcWuGe(surname: string, given: string): {
  wuge: WuGeItem[]
  sancai: SanCaiResult
  totalStrokes: number
} {
  const sn = [...surname.trim()]
  const gn = [...given.trim()]
  if (!sn.length || !gn.length) {
    return {
      wuge: [],
      sancai: {
        heaven: '土',
        person: '土',
        earth: '土',
        text: '土土土',
        luck: '半吉',
        score: 50,
        comment: '请输入完整姓名',
      },
      totalStrokes: 0,
    }
  }

  const surnameStroke = getSurnameStrokes(surname)
  const givenStrokes = gn.map((ch) => getCharInfo(ch).stroke)
  const givenSum = givenStrokes.reduce((a, b) => a + b, 0)
  const firstGiven = givenStrokes[0] ?? 1
  const lastSurnameCharStroke = sn.length === 1
    ? surnameStroke
    : getCharInfo(sn[sn.length - 1]!).stroke

  // 传统五格
  const tian = sn.length === 1 ? surnameStroke + 1 : surnameStroke
  const ren = lastSurnameCharStroke + firstGiven
  const di = gn.length === 1 ? firstGiven + 1 : givenSum
  const zong = surnameStroke + givenSum
  const wai = Math.max(1, zong - ren + 1)

  const make = (name: WuGeItem['name'], value: number): WuGeItem => {
    const info = shuliInfo(value)
    return {
      name,
      value,
      wuXing: shuliWuXing(value),
      luck: info.luck,
      label: info.label,
    }
  }

  const wuge: WuGeItem[] = [
    make('天格', tian),
    make('人格', ren),
    make('地格', di),
    make('外格', wai),
    make('总格', zong),
  ]

  const heaven = shuliWuXing(tian)
  const person = shuliWuXing(ren)
  const earth = shuliWuXing(di)
  const sc = sancaiLuck(heaven, person, earth)

  return {
    wuge,
    sancai: {
      heaven,
      person,
      earth,
      text: `${heaven}${person}${earth}`,
      luck: sc.luck,
      score: sc.score,
      comment: sc.comment,
    },
    totalStrokes: zong,
  }
}

export function wugeScore(wuge: WuGeItem[], sancai: SanCaiResult): number {
  // 人格、总格权重更高
  const weight: Record<string, number> = {
    天格: 0.12,
    人格: 0.32,
    地格: 0.2,
    外格: 0.1,
    总格: 0.26,
  }
  let sum = 0
  for (const item of wuge) {
    sum += luckScore(item.luck) * (weight[item.name] ?? 0.2)
  }
  return Math.round(sum * 0.7 + sancai.score * 0.3)
}
