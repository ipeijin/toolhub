/** YAML ↔ JSON（js-yaml） */

import { dump, load, JSON_SCHEMA } from 'js-yaml'

export function jsonToYaml(jsonText: string, indent = 2): string {
  const raw = jsonText.trim()
  if (!raw) return ''
  let data: unknown
  try {
    data = JSON.parse(raw) as unknown
  } catch (e) {
    throw new Error(e instanceof Error ? `JSON 解析失败：${e.message}` : 'JSON 解析失败')
  }
  try {
    return dump(data, {
      indent,
      lineWidth: -1,
      noRefs: true,
      sortKeys: false,
    })
  } catch (e) {
    throw new Error(e instanceof Error ? `YAML 序列化失败：${e.message}` : 'YAML 序列化失败')
  }
}

export function yamlToJson(yamlText: string, pretty = true): string {
  const raw = yamlText.trim()
  if (!raw) return ''
  let data: unknown
  try {
    data = load(raw, { schema: JSON_SCHEMA })
  } catch (e) {
    throw new Error(e instanceof Error ? `YAML 解析失败：${e.message}` : 'YAML 解析失败')
  }
  try {
    return pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data)
  } catch (e) {
    throw new Error(e instanceof Error ? `JSON 序列化失败：${e.message}` : 'JSON 序列化失败')
  }
}

export function formatJson(jsonText: string, pretty = true): string {
  const data = JSON.parse(jsonText) as unknown
  return pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data)
}
