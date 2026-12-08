import type { WuXing } from './types'

export const WUXING_ORDER: WuXing[] = ['木', '火', '土', '金', '水']

export const GAN_WUXING: Record<string, WuXing> = {
  甲: '木',
  乙: '木',
  丙: '火',
  丁: '火',
  戊: '土',
  己: '土',
  庚: '金',
  辛: '金',
  壬: '水',
  癸: '水',
}

export const ZHI_WUXING: Record<string, WuXing> = {
  寅: '木',
  卯: '木',
  巳: '火',
  午: '火',
  辰: '土',
  戌: '土',
  丑: '土',
  未: '土',
  申: '金',
  酉: '金',
  亥: '水',
  子: '水',
}

/** 生：我生者 */
export function generates(a: WuXing): WuXing {
  const i = WUXING_ORDER.indexOf(a)
  return WUXING_ORDER[(i + 1) % 5]!
}

/** 克：我克者 */
export function controls(a: WuXing): WuXing {
  const i = WUXING_ORDER.indexOf(a)
  return WUXING_ORDER[(i + 2) % 5]!
}

/** 生我者 */
export function generatedBy(a: WuXing): WuXing {
  const i = WUXING_ORDER.indexOf(a)
  return WUXING_ORDER[(i + 4) % 5]!
}

/** 克我者 */
export function controlledBy(a: WuXing): WuXing {
  const i = WUXING_ORDER.indexOf(a)
  return WUXING_ORDER[(i + 3) % 5]!
}

export function relation(a: WuXing, b: WuXing): '比和' | '我生' | '我克' | '生我' | '克我' {
  if (a === b) return '比和'
  if (generates(a) === b) return '我生'
  if (controls(a) === b) return '我克'
  if (generatedBy(a) === b) return '生我'
  return '克我'
}

/** 数理尾数五行：1木 2木 3火 4火 5土 6土 7金 8金 9水 0水 */
export function shuliWuXing(n: number): WuXing {
  const t = ((n % 10) + 10) % 10
  if (t === 1 || t === 2) return '木'
  if (t === 3 || t === 4) return '火'
  if (t === 5 || t === 6) return '土'
  if (t === 7 || t === 8) return '金'
  return '水'
}

/** 81 数理吉凶（传统姓名学常用表，简化标注） */
const SHULI_LUCK: Record<number, { luck: '吉' | '半吉' | '凶'; label: string }> = {
  1: { luck: '吉', label: '太极之数，万事开端' },
  2: { luck: '凶', label: '分离破败之数' },
  3: { luck: '吉', label: '进取如意之数' },
  4: { luck: '凶', label: '坎坷劳碌之数' },
  5: { luck: '吉', label: '福禄圆满之数' },
  6: { luck: '吉', label: '安稳丰盛之数' },
  7: { luck: '吉', label: '刚毅果断之数' },
  8: { luck: '吉', label: '意志坚强之数' },
  9: { luck: '凶', label: '多变波折之数' },
  10: { luck: '凶', label: '空虚损耗之数' },
  11: { luck: '吉', label: '再生振兴之数' },
  12: { luck: '凶', label: '薄弱无力之数' },
  13: { luck: '吉', label: '聪明才智之数' },
  14: { luck: '凶', label: '破兆迭起之数' },
  15: { luck: '吉', label: '温厚圆满之数' },
  16: { luck: '吉', label: '贵人辅佐之数' },
  17: { luck: '吉', label: '突破权威之数' },
  18: { luck: '吉', label: '有志竟成之数' },
  19: { luck: '凶', label: '风云多变之数' },
  20: { luck: '凶', label: '屋下藏尸之数' },
  21: { luck: '吉', label: '独立权威之数' },
  22: { luck: '凶', label: '秋草逢霜之数' },
  23: { luck: '吉', label: '旭日东升之数' },
  24: { luck: '吉', label: '家门余庆之数' },
  25: { luck: '吉', label: '资性聪明之数' },
  26: { luck: '半吉', label: '变幻浮沉之数' },
  27: { luck: '半吉', label: '欲望难足之数' },
  28: { luck: '凶', label: '遭难悲运之数' },
  29: { luck: '半吉', label: '智谋进取之数' },
  30: { luck: '半吉', label: '浮沉不定之数' },
  31: { luck: '吉', label: '智勇得志之数' },
  32: { luck: '吉', label: '侥幸多望之数' },
  33: { luck: '吉', label: '温馨吉庆之数' },
  34: { luck: '凶', label: '破家亡身之数' },
  35: { luck: '吉', label: '温和平静之数' },
  36: { luck: '半吉', label: '波澜重叠之数' },
  37: { luck: '吉', label: '权威显达之数' },
  38: { luck: '半吉', label: '艺才发展之数' },
  39: { luck: '吉', label: '富贵荣华之数' },
  40: { luck: '半吉', label: '退守保身之数' },
  41: { luck: '吉', label: '德望高大之数' },
  42: { luck: '凶', label: '穷迫悲运之数' },
  43: { luck: '凶', label: '花开见谢之数' },
  44: { luck: '凶', label: '烦闷自杀之数' },
  45: { luck: '吉', label: '顺风扬帆之数' },
  46: { luck: '半吉', label: '载宝沉舟之数' },
  47: { luck: '吉', label: '开花结果之数' },
  48: { luck: '吉', label: '英敏惠和之数' },
  49: { luck: '半吉', label: '吉凶难分之数' },
  50: { luck: '半吉', label: '一成一败之数' },
  51: { luck: '半吉', label: '盛衰交加之数' },
  52: { luck: '吉', label: '先见之明之数' },
  53: { luck: '半吉', label: '忧伤病弱之数' },
  54: { luck: '凶', label: '残菊经霜之数' },
  55: { luck: '半吉', label: '外形充实之数' },
  56: { luck: '凶', label: '浪里行舟之数' },
  57: { luck: '吉', label: '寒雪青松之数' },
  58: { luck: '半吉', label: '晚行遇月之数' },
  59: { luck: '凶', label: '寒蝉悲风之数' },
  60: { luck: '凶', label: '黑暗无光之数' },
  61: { luck: '半吉', label: '雪中望月之数' },
  62: { luck: '凶', label: '衰败濒危之数' },
  63: { luck: '吉', label: '富贵荣华之数' },
  64: { luck: '凶', label: '骨肉分离之数' },
  65: { luck: '吉', label: '巨流归海之数' },
  66: { luck: '半吉', label: '进退维谷之数' },
  67: { luck: '吉', label: '通达如意之数' },
  68: { luck: '吉', label: '兴家立业之数' },
  69: { luck: '凶', label: '非业破运之数' },
  70: { luck: '凶', label: '残月无光之数' },
  71: { luck: '半吉', label: '石上金花之数' },
  72: { luck: '半吉', label: '倾覆离散之数' },
  73: { luck: '半吉', label: '无智之虑之数' },
  74: { luck: '凶', label: '无资之才之数' },
  75: { luck: '半吉', label: '退守保身之数' },
  76: { luck: '凶', label: '倾覆离散之数' },
  77: { luck: '半吉', label: '半吉半凶之数' },
  78: { luck: '半吉', label: '晚成大器之数' },
  79: { luck: '凶', label: '得而复失之数' },
  80: { luck: '半吉', label: '沉浮不定之数' },
  81: { luck: '吉', label: '还原还原之数' },
}

export function shuliInfo(n: number): { luck: '吉' | '半吉' | '凶'; label: string } {
  const key = ((n - 1) % 81) + 1
  return SHULI_LUCK[key] ?? { luck: '半吉', label: '中和之数' }
}

export function luckScore(luck: '吉' | '半吉' | '凶'): number {
  if (luck === '吉') return 92
  if (luck === '半吉') return 68
  return 38
}

/** 三才配置吉凶（天-人-地） */
const SANCAI_GOOD = new Set([
  '木木木',
  '木木火',
  '木木土',
  '木火火',
  '木火土',
  '木水木',
  '火木木',
  '火木火',
  '火火土',
  '火土土',
  '火土金',
  '土木木',
  '土火土',
  '土土土',
  '土土金',
  '土金金',
  '土金水',
  '金土土',
  '金土金',
  '金金水',
  '金水水',
  '金水木',
  '水木木',
  '水木火',
  '水金水',
  '水水木',
  '水水金',
])

const SANCAI_BAD = new Set([
  '木土水',
  '木金火',
  '火金木',
  '火水火',
  '土水火',
  '金火金',
  '金木土',
  '水火土',
  '水土木',
])

export function sancaiLuck(
  h: WuXing,
  p: WuXing,
  e: WuXing,
): { luck: '吉' | '半吉' | '凶'; comment: string; score: number } {
  const key = `${h}${p}${e}`
  if (SANCAI_GOOD.has(key)) {
    return { luck: '吉', comment: '三才配置相生有情，身心运势较顺。', score: 90 }
  }
  if (SANCAI_BAD.has(key)) {
    return { luck: '凶', comment: '三才相克偏重，宜用字义与五行再平衡。', score: 42 }
  }
  // 相生优先启发式
  const hp = relation(h, p)
  const pe = relation(p, e)
  const good =
    (hp === '我生' || hp === '比和' || hp === '生我') &&
    (pe === '我生' || pe === '比和' || pe === '生我')
  if (good) {
    return { luck: '吉', comment: '天人/人地多呈生扶，格局较稳。', score: 82 }
  }
  if (hp === '克我' || pe === '克我' || hp === '我克' || pe === '我克') {
    return { luck: '半吉', comment: '三才有克泄，需靠字形字义与八字喜用补救。', score: 62 }
  }
  return { luck: '半吉', comment: '三才中和，宜结合八字喜用与音义综合看。', score: 70 }
}
