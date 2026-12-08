import type { JsonValue } from './jsonTool'
import { tryParseXml, formatXml } from './xmlTool'

function isElement(node: Node): node is Element {
  return node.nodeType === Node.ELEMENT_NODE
}

function childElements(el: Element): Element[] {
  return Array.from(el.childNodes).filter(isElement)
}

function directText(el: Element): string {
  return Array.from(el.childNodes)
    .filter((n) => n.nodeType === Node.TEXT_NODE || n.nodeType === Node.CDATA_SECTION_NODE)
    .map((n) => n.textContent ?? '')
    .join('')
    .trim()
}

/** XML → JSON（属性用 @ 前缀；同名子节点合并为数组） */
export function xmlToJsonValue(input: string): JsonValue {
  const res = tryParseXml(input)
  if (!res.ok) throw new Error(res.error)
  const root = res.doc.documentElement
  return { [root.tagName]: elementToJson(root) }
}

function elementToJson(el: Element): JsonValue {
  const attrs = Array.from(el.attributes)
  const kids = childElements(el)
  const text = directText(el)

  if (kids.length === 0 && attrs.length === 0) {
    return text
  }

  const obj: Record<string, JsonValue> = {}
  for (const a of attrs) {
    obj[`@${a.name}`] = a.value
  }

  if (kids.length === 0) {
    if (text) obj['#text'] = text
    return obj
  }

  const grouped = new Map<string, Element[]>()
  for (const child of kids) {
    const list = grouped.get(child.tagName) ?? []
    list.push(child)
    grouped.set(child.tagName, list)
  }

  for (const [name, list] of grouped) {
    if (list.length === 1) {
      obj[name] = elementToJson(list[0]!)
    } else {
      obj[name] = list.map(elementToJson)
    }
  }

  // 混合内容：既有元素又有非空文本时保留 #text
  if (text && kids.length > 0) {
    const onlyWs = !text.replace(/\s+/g, '')
    if (!onlyWs) obj['#text'] = text
  }

  return obj
}

export function xmlToJsonText(input: string, indent = 2): string {
  return JSON.stringify(xmlToJsonValue(input), null, indent)
}

function isPlainObject(v: unknown): v is Record<string, JsonValue> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function jsonNodeToXml(name: string, value: JsonValue, indentSize: number, depth: number): string {
  const pad = ' '.repeat(indentSize * depth)
  const nl = '\n'

  if (value === null || value === undefined) {
    return `${pad}<${name}/>${nl}`
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return `${pad}<${name}>${escapeXml(String(value))}</${name}>${nl}`
  }
  if (Array.isArray(value)) {
    return value.map((item) => jsonNodeToXml(name, item, indentSize, depth)).join('')
  }
  if (!isPlainObject(value)) {
    return `${pad}<${name}/>${nl}`
  }

  const attrs: string[] = []
  const children: Array<[string, JsonValue]> = []
  let text: string | null = null

  for (const [k, v] of Object.entries(value)) {
    if (k.startsWith('@') && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')) {
      attrs.push(` ${k.slice(1)}="${escapeXml(String(v))}"`)
    } else if (k === '#text') {
      text = String(v ?? '')
    } else {
      children.push([k, v])
    }
  }

  const attrStr = attrs.join('')
  if (children.length === 0) {
    if (text !== null && text !== '') {
      return `${pad}<${name}${attrStr}>${escapeXml(text)}</${name}>${nl}`
    }
    return `${pad}<${name}${attrStr}/>${nl}`
  }

  let out = `${pad}<${name}${attrStr}>${nl}`
  if (text !== null && text.trim()) {
    out += `${' '.repeat(indentSize * (depth + 1))}${escapeXml(text)}${nl}`
  }
  for (const [childName, childVal] of children) {
    out += jsonNodeToXml(childName, childVal, indentSize, depth + 1)
  }
  out += `${pad}</${name}>${nl}`
  return out
}

/**
 * JSON → XML。
 * - 若对象只有一个键，用该键作根元素
 * - 否则包一层 <root>
 */
export function jsonToXmlText(value: JsonValue, indentSize = 2): string {
  let rootName = 'root'
  let rootValue: JsonValue = value

  if (isPlainObject(value)) {
    const keys = Object.keys(value).filter((k) => !k.startsWith('@') && k !== '#text')
    if (keys.length === 1) {
      rootName = keys[0]!
      rootValue = value[rootName]!
      // 若同级还有 @attrs，合并进根
      const attrs: Record<string, JsonValue> = {}
      for (const [k, v] of Object.entries(value)) {
        if (k.startsWith('@')) attrs[k] = v
      }
      if (Object.keys(attrs).length && isPlainObject(rootValue)) {
        rootValue = { ...attrs, ...rootValue }
      } else if (Object.keys(attrs).length && typeof rootValue === 'string') {
        rootValue = { ...attrs, '#text': rootValue }
      }
    }
  } else if (Array.isArray(value)) {
    rootName = 'root'
    rootValue = { item: value }
  }

  const body = jsonNodeToXml(rootName, rootValue, indentSize, 0).replace(/\n$/, '')
  return body
}

export function jsonTextToXml(input: string, indentSize = 2): string {
  let parsed: JsonValue
  try {
    parsed = JSON.parse(input) as JsonValue
  } catch (e) {
    throw new Error(e instanceof Error ? e.message : 'JSON 解析失败')
  }
  const xml = jsonToXmlText(parsed, indentSize)
  // 再过一遍 format 保证合法
  return formatXml(xml, indentSize)
}

export type XmlTreeModel =
  | { kind: 'element'; name: string; attrs: Array<[string, string]>; children: XmlTreeModel[] }
  | { kind: 'text'; value: string }
  | { kind: 'comment'; value: string }
  | { kind: 'cdata'; value: string }

export function buildXmlTree(input: string): XmlTreeModel {
  const res = tryParseXml(input)
  if (!res.ok) throw new Error(res.error)
  return elementToTree(res.doc.documentElement)
}

function elementToTree(el: Element): XmlTreeModel {
  const attrs = Array.from(el.attributes).map((a) => [a.name, a.value] as [string, string])
  const children: XmlTreeModel[] = []
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      children.push(elementToTree(node as Element))
    } else if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent ?? '').trim()
      if (t) children.push({ kind: 'text', value: t })
    } else if (node.nodeType === Node.CDATA_SECTION_NODE) {
      children.push({ kind: 'cdata', value: node.textContent ?? '' })
    } else if (node.nodeType === Node.COMMENT_NODE) {
      children.push({ kind: 'comment', value: node.textContent ?? '' })
    }
  }
  return { kind: 'element', name: el.tagName, attrs, children }
}
