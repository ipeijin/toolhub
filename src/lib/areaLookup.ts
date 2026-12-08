import type { RegionNode } from './types'

/** 收集全部可用的 6 位地区码（区县级；无区县时回退到市级） */
export function listAreaCodes(tree: RegionNode[]): string[] {
  const codes: string[] = []
  for (const province of tree) {
    for (const city of province.children ?? []) {
      if (city.children?.length) {
        for (const area of city.children) {
          codes.push(area.value)
        }
      } else {
        codes.push(city.value)
      }
    }
  }
  return codes
}

/** 将省市区树拍平成 6 位地区码 → 「省市区」名称 */
export function buildAreaNameMap(tree: RegionNode[]): Map<string, string> {
  const map = new Map<string, string>()
  for (const province of tree) {
    for (const city of province.children ?? []) {
      for (const area of city.children ?? []) {
        map.set(area.value, `${province.label}${city.label}${area.label}`)
      }
      // 部分直辖市可能只有到市
      if (!city.children?.length) {
        map.set(city.value, `${province.label}${city.label}`)
      }
    }
  }
  return map
}

export function lookupAreaName(
  map: Map<string, string>,
  areaCode: string,
): string {
  return map.get(areaCode) ?? `未知地区(${areaCode})`
}
