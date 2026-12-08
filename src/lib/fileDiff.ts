/** 文本对比：行级 LCS + 行内字符级高亮（纯函数） */

export type DiffOp = 'equal' | 'add' | 'remove'

export interface DiffLine {
  op: DiffOp
  leftNo: number | null
  rightNo: number | null
  text: string
}

export interface DiffResult {
  lines: DiffLine[]
  added: number
  removed: number
  equal: number
}

export type InlineOp = 'equal' | 'add' | 'remove'

export interface InlineSeg {
  op: InlineOp
  text: string
}

/** 并排对齐后的一行（一侧可为空） */
export interface SideBySideRow {
  type: 'equal' | 'change' | 'add' | 'remove'
  leftNo: number | null
  rightNo: number | null
  leftText: string
  rightText: string
  leftSegs: InlineSeg[]
  rightSegs: InlineSeg[]
}

export interface SideBySideResult {
  rows: SideBySideRow[]
  added: number
  removed: number
  changed: number
  equal: number
}

export interface DiffOptions {
  ignoreCase?: boolean
  ignoreWhitespace?: boolean
}

/** 按行拆分；空串视为 0 行 */
function splitLines(text: string): string[] {
  if (text === '') return []
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
}

function normalizeLine(line: string, opts?: DiffOptions): string {
  let s = line
  if (opts?.ignoreWhitespace) s = s.replace(/\s+/g, ' ').trim()
  if (opts?.ignoreCase) s = s.toLowerCase()
  return s
}

/**
 * 基于 LCS 的行级 diff。
 */
export function diffLines(left: string, right: string, opts?: DiffOptions): DiffResult {
  const a = splitLines(left)
  const b = splitLines(right)
  const n = a.length
  const m = b.length
  const an = a.map((l) => normalizeLine(l, opts))
  const bn = b.map((l) => normalizeLine(l, opts))

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0))
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (an[i - 1] === bn[j - 1]) {
        dp[i]![j] = dp[i - 1]![j - 1]! + 1
      } else {
        dp[i]![j] = Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!)
      }
    }
  }

  const reversed: DiffLine[] = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && an[i - 1] === bn[j - 1]) {
      reversed.push({ op: 'equal', leftNo: i, rightNo: j, text: a[i - 1]! })
      i--
      j--
    } else if (j > 0 && (i === 0 || dp[i]![j - 1]! >= dp[i - 1]![j]!)) {
      reversed.push({ op: 'add', leftNo: null, rightNo: j, text: b[j - 1]! })
      j--
    } else {
      reversed.push({ op: 'remove', leftNo: i, rightNo: null, text: a[i - 1]! })
      i--
    }
  }

  const lines = reversed.reverse()
  let added = 0
  let removed = 0
  let equal = 0
  for (const line of lines) {
    if (line.op === 'add') added++
    else if (line.op === 'remove') removed++
    else equal++
  }

  return { lines, added, removed, equal }
}

/** 字符级 LCS diff → 片段序列 */
export function diffChars(left: string, right: string): InlineSeg[] {
  if (left === right) return left ? [{ op: 'equal', text: left }] : []
  if (!left) return right ? [{ op: 'add', text: right }] : []
  if (!right) return left ? [{ op: 'remove', text: left }] : []

  // 过长时按块粗分，避免 O(n*m) 爆炸
  const LIMIT = 4000
  if (left.length * right.length > LIMIT * LIMIT) {
    return [
      ...(left ? [{ op: 'remove' as const, text: left }] : []),
      ...(right ? [{ op: 'add' as const, text: right }] : []),
    ]
  }

  const a = Array.from(left)
  const b = Array.from(right)
  const n = a.length
  const m = b.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0))
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (a[i - 1] === b[j - 1]) dp[i]![j] = dp[i - 1]![j - 1]! + 1
      else dp[i]![j] = Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!)
    }
  }

  const reversed: InlineSeg[] = []
  let i = n
  let j = m
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
      pushSeg(reversed, 'equal', a[i - 1]!)
      i--
      j--
    } else if (j > 0 && (i === 0 || dp[i]![j - 1]! >= dp[i - 1]![j]!)) {
      pushSeg(reversed, 'add', b[j - 1]!)
      j--
    } else {
      pushSeg(reversed, 'remove', a[i - 1]!)
      i--
    }
  }

  return mergeSegs(reversed.reverse())
}

/** 回溯时从后往前走，同 op 片段需前置字符，避免段内文本颠倒 */
function pushSeg(arr: InlineSeg[], op: InlineOp, ch: string) {
  const last = arr[arr.length - 1]
  if (last && last.op === op) last.text = ch + last.text
  else arr.push({ op, text: ch })
}

function mergeSegs(segs: InlineSeg[]): InlineSeg[] {
  const out: InlineSeg[] = []
  for (const s of segs) {
    const last = out[out.length - 1]
    if (last && last.op === s.op) last.text += s.text
    else out.push({ ...s })
  }
  return out
}

function segsForSide(segs: InlineSeg[], side: 'left' | 'right'): InlineSeg[] {
  return segs
    .filter((s) => {
      if (s.op === 'equal') return true
      if (side === 'left') return s.op === 'remove'
      return s.op === 'add'
    })
    .map((s) => ({ op: s.op, text: s.text }))
}

/**
 * 将行级 diff 转为并排对齐行；相邻的删除+新增配对为 change，并做字符级高亮。
 */
export function toSideBySide(result: DiffResult): SideBySideResult {
  const rows: SideBySideRow[] = []
  let added = 0
  let removed = 0
  let changed = 0
  let equal = 0

  const lines = result.lines
  let i = 0
  while (i < lines.length) {
    const cur = lines[i]!
    if (cur.op === 'equal') {
      rows.push({
        type: 'equal',
        leftNo: cur.leftNo,
        rightNo: cur.rightNo,
        leftText: cur.text,
        rightText: cur.text,
        leftSegs: [{ op: 'equal', text: cur.text }],
        rightSegs: [{ op: 'equal', text: cur.text }],
      })
      equal++
      i++
      continue
    }

    // 收集连续 remove / add，尽量配对
    const removes: DiffLine[] = []
    const adds: DiffLine[] = []
    while (i < lines.length && lines[i]!.op === 'remove') {
      removes.push(lines[i]!)
      i++
    }
    while (i < lines.length && lines[i]!.op === 'add') {
      adds.push(lines[i]!)
      i++
    }

    const pairCount = Math.min(removes.length, adds.length)
    for (let k = 0; k < pairCount; k++) {
      const L = removes[k]!
      const R = adds[k]!
      if (L.text === R.text) {
        rows.push({
          type: 'equal',
          leftNo: L.leftNo,
          rightNo: R.rightNo,
          leftText: L.text,
          rightText: R.text,
          leftSegs: [{ op: 'equal', text: L.text }],
          rightSegs: [{ op: 'equal', text: R.text }],
        })
        equal++
      } else {
        const segs = diffChars(L.text, R.text)
        rows.push({
          type: 'change',
          leftNo: L.leftNo,
          rightNo: R.rightNo,
          leftText: L.text,
          rightText: R.text,
          leftSegs: segsForSide(segs, 'left'),
          rightSegs: segsForSide(segs, 'right'),
        })
        changed++
      }
    }
    for (let k = pairCount; k < removes.length; k++) {
      const L = removes[k]!
      rows.push({
        type: 'remove',
        leftNo: L.leftNo,
        rightNo: null,
        leftText: L.text,
        rightText: '',
        leftSegs: [{ op: 'remove', text: L.text }],
        rightSegs: [],
      })
      removed++
    }
    for (let k = pairCount; k < adds.length; k++) {
      const R = adds[k]!
      rows.push({
        type: 'add',
        leftNo: null,
        rightNo: R.rightNo,
        leftText: '',
        rightText: R.text,
        leftSegs: [],
        rightSegs: [{ op: 'add', text: R.text }],
      })
      added++
    }
  }

  return { rows, added, removed, changed, equal }
}

export function diffSideBySide(
  left: string,
  right: string,
  opts?: DiffOptions,
): SideBySideResult {
  return toSideBySide(diffLines(left, right, opts))
}

/** 以 UTF-8 读取 File 为文本 */
export async function readFileAsText(file: File): Promise<string> {
  try {
    if (typeof file.text === 'function') {
      return await file.text()
    }
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result ?? ''))
      reader.onerror = () => reject(new Error('读取文件失败：无法解析文件内容'))
      reader.readAsText(file, 'UTF-8')
    })
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('读取文件失败')) throw e
    const detail = e instanceof Error ? e.message : String(e)
    throw new Error(`读取文件失败：${detail || '未知错误'}`)
  }
}
