export function tryParseXml(
  input: string,
): { ok: true; doc: Document } | { ok: false; error: string } {
  const trimmed = input.trim()
  if (!trimmed) return { ok: false, error: '请输入 XML 内容' }

  const parser = new DOMParser()
  const doc = parser.parseFromString(trimmed, 'application/xml')
  const err = doc.querySelector('parsererror')
  if (err) {
    const msg = (err.textContent || 'XML 解析失败').replace(/\s+/g, ' ').trim()
    return { ok: false, error: msg.slice(0, 280) }
  }
  if (!doc.documentElement) return { ok: false, error: 'XML 解析失败：缺少根元素' }
  return { ok: true, doc }
}

function escapeXmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeAttr(text: string): string {
  return escapeXmlText(text).replace(/"/g, '&quot;')
}

function extractDeclaration(input: string): string {
  const m = input.match(/^\s*<\?xml\b[^?]*\?>/i)
  return m?.[0]?.trim() ?? ''
}

function serializeNode(node: Node, indentSize: number, depth: number, compact: boolean): string {
  const pad = compact ? '' : ' '.repeat(indentSize * depth)
  const nl = compact ? '' : '\n'

  if (node.nodeType === Node.TEXT_NODE) {
    const raw = node.textContent ?? ''
    if (compact) {
      const t = raw.replace(/\s+/g, ' ').trim()
      return t ? escapeXmlText(t) : ''
    }
    const t = raw.trim()
    return t ? `${pad}${escapeXmlText(t)}${nl}` : ''
  }

  if (node.nodeType === Node.CDATA_SECTION_NODE) {
    const body = node.textContent ?? ''
    return compact ? `<![CDATA[${body}]]>` : `${pad}<![CDATA[${body}]]>${nl}`
  }

  if (node.nodeType === Node.COMMENT_NODE) {
    const body = node.textContent ?? ''
    return compact ? `<!--${body}-->` : `${pad}<!--${body}-->${nl}`
  }

  if (node.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
    const pi = node as ProcessingInstruction
    const text = `<?${pi.target} ${pi.data}?>`
    return compact ? text : `${pad}${text}${nl}`
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return ''

  const el = node as Element
  const attrs = Array.from(el.attributes)
    .map((a) => ` ${a.name}="${escapeAttr(a.value)}"`)
    .join('')
  const children = Array.from(el.childNodes).filter((child) => {
    if (child.nodeType !== Node.TEXT_NODE) return true
    return Boolean((child.textContent ?? '').trim())
  })

  if (children.length === 0) {
    return compact ? `<${el.tagName}${attrs}/>` : `${pad}<${el.tagName}${attrs}/>${nl}`
  }

  const onlyText =
    children.length === 1 && children[0]!.nodeType === Node.TEXT_NODE
  if (onlyText) {
    const text = escapeXmlText((children[0]!.textContent ?? '').trim())
    const inner = `<${el.tagName}${attrs}>${text}</${el.tagName}>`
    return compact ? inner : `${pad}${inner}${nl}`
  }

  if (compact) {
    let out = `<${el.tagName}${attrs}>`
    for (const child of children) out += serializeNode(child, indentSize, depth + 1, true)
    out += `</${el.tagName}>`
    return out
  }

  let out = `${pad}<${el.tagName}${attrs}>${nl}`
  for (const child of children) out += serializeNode(child, indentSize, depth + 1, false)
  out += `${pad}</${el.tagName}>${nl}`
  return out
}

export function formatXml(input: string, indentSize = 2): string {
  const res = tryParseXml(input)
  if (!res.ok) throw new Error(res.error)
  const declaration = extractDeclaration(input)
  const body = serializeNode(res.doc.documentElement, indentSize, 0, false).replace(/\n$/, '')
  return declaration ? `${declaration}\n${body}` : body
}

export function minifyXml(input: string): string {
  const res = tryParseXml(input)
  if (!res.ok) throw new Error(res.error)
  const declaration = extractDeclaration(input)
  const body = serializeNode(res.doc.documentElement, 0, 0, true)
  return declaration ? `${declaration}${body}` : body
}

export function collectXmlStats(text: string) {
  const lines = text.length ? text.split(/\n/).length : 0
  const chars = text.length
  const bytes = new TextEncoder().encode(text).length
  return { lines, chars, bytes }
}
