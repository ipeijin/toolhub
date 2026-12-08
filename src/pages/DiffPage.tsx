import { useEffect, useMemo, useRef, useState } from 'react'
import {
  diffSideBySide,
  readFileAsText,
  type InlineSeg,
  type SideBySideRow,
} from '../lib/fileDiff'
import './tool.css'
import './DiffPage.css'

const SAMPLE_LEFT = `function greet(name) {
  console.log("hello " + name)
  return true
}
`

const SAMPLE_RIGHT = `function greet(name) {
  if (!name) return false
  console.log(\`hello \${name}\`)
  return true
}
`

export function DiffPage() {
  const [left, setLeft] = useState(SAMPLE_LEFT)
  const [right, setRight] = useState(SAMPLE_RIGHT)
  const [error, setError] = useState('')
  const [ignoreCase, setIgnoreCase] = useState(false)
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false)
  const [hideEqual, setHideEqual] = useState(false)
  const leftFileRef = useRef<HTMLInputElement>(null)
  const rightFileRef = useRef<HTMLInputElement>(null)
  const leftPaneRef = useRef<HTMLDivElement>(null)
  const rightPaneRef = useRef<HTMLDivElement>(null)
  const syncing = useRef(false)

  const result = useMemo(
    () => diffSideBySide(left, right, { ignoreCase, ignoreWhitespace }),
    [left, right, ignoreCase, ignoreWhitespace],
  )

  const rows = useMemo(
    () => (hideEqual ? result.rows.filter((r) => r.type !== 'equal') : result.rows),
    [result.rows, hideEqual],
  )

  const loadFile = async (side: 'left' | 'right', file: File | undefined) => {
    if (!file) return
    try {
      const text = await readFileAsText(file)
      if (side === 'left') setLeft(text)
      else setRight(text)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取文件失败')
    }
  }

  const swap = () => {
    setLeft(right)
    setRight(left)
  }

  const syncScroll = (source: 'left' | 'right') => {
    if (syncing.current) return
    const from = source === 'left' ? leftPaneRef.current : rightPaneRef.current
    const to = source === 'left' ? rightPaneRef.current : leftPaneRef.current
    if (!from || !to) return
    syncing.current = true
    to.scrollTop = from.scrollTop
    to.scrollLeft = from.scrollLeft
    requestAnimationFrame(() => {
      syncing.current = false
    })
  }

  useEffect(() => {
    // 结果变化时滚回顶部
    if (leftPaneRef.current) leftPaneRef.current.scrollTop = 0
    if (rightPaneRef.current) rightPaneRef.current.scrollTop = 0
  }, [rows])

  const copyReport = async () => {
    const text = result.rows
      .map((r) => {
        if (r.type === 'equal') return `  ${r.leftText}`
        if (r.type === 'remove') return `- ${r.leftText}`
        if (r.type === 'add') return `+ ${r.rightText}`
        return `- ${r.leftText}\n+ ${r.rightText}`
      })
      .join('\n')
    await navigator.clipboard.writeText(text)
  }

  return (
    <div className="tool-page diff-page">
      <header className="tool-hero">
        <h1>文本对比</h1>
        <p>左右并排对齐，行内做字符级高亮。全部在浏览器本地计算。</p>
      </header>

      <div className="tool-grid">
        <section className="panel span-2">
          <div className="panel-head">
            <h2>输入文本</h2>
            <div className="preset-row">
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setLeft(SAMPLE_LEFT)
                  setRight(SAMPLE_RIGHT)
                  setError('')
                }}
              >
                示例
              </button>
              <button type="button" className="btn ghost" onClick={swap}>
                交换两侧
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setLeft('')
                  setRight('')
                  setError('')
                }}
              >
                清空
              </button>
            </div>
          </div>
          {error && (
            <p className="hint" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
          <div className="diff-editors">
            <div>
              <div className="diff-col-head">
                <span>原文（左）</span>
                <div className="preset-row">
                  <span className="hint">{lineCount(left)} 行</span>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => leftFileRef.current?.click()}
                  >
                    上传文件
                  </button>
                  <input
                    ref={leftFileRef}
                    type="file"
                    hidden
                    onChange={(e) => {
                      void loadFile('left', e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </div>
              </div>
              <textarea
                className="code-area"
                rows={12}
                value={left}
                onChange={(e) => setLeft(e.target.value)}
                spellCheck={false}
                placeholder="粘贴原文…"
              />
            </div>
            <div>
              <div className="diff-col-head">
                <span>对照（右）</span>
                <div className="preset-row">
                  <span className="hint">{lineCount(right)} 行</span>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => rightFileRef.current?.click()}
                  >
                    上传文件
                  </button>
                  <input
                    ref={rightFileRef}
                    type="file"
                    hidden
                    onChange={(e) => {
                      void loadFile('right', e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </div>
              </div>
              <textarea
                className="code-area"
                rows={12}
                value={right}
                onChange={(e) => setRight(e.target.value)}
                spellCheck={false}
                placeholder="粘贴对照文本…"
              />
            </div>
          </div>
        </section>

        <section className="panel span-2">
          <div className="panel-head">
            <h2>并排对比</h2>
            <div className="diff-stats">
              <span className="add">+{result.added}</span>
              <span className="remove">−{result.removed}</span>
              <span className="change">~{result.changed}</span>
              <span className="meta">相同 {result.equal}</span>
              <label className="diff-check">
                <input
                  type="checkbox"
                  checked={ignoreCase}
                  onChange={(e) => setIgnoreCase(e.target.checked)}
                />
                忽略大小写
              </label>
              <label className="diff-check">
                <input
                  type="checkbox"
                  checked={ignoreWhitespace}
                  onChange={(e) => setIgnoreWhitespace(e.target.checked)}
                />
                忽略空白
              </label>
              <label className="diff-check">
                <input
                  type="checkbox"
                  checked={hideEqual}
                  onChange={(e) => setHideEqual(e.target.checked)}
                />
                只看差异
              </label>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void copyReport()}
                disabled={!result.rows.length}
              >
                复制报告
              </button>
            </div>
          </div>

          {rows.length === 0 ? (
            <p className="muted">
              {result.rows.length === 0 ? '两侧皆空时无内容' : '没有差异行（可关闭「只看差异」）'}
            </p>
          ) : (
            <div className="diff-side">
              <div className="diff-side-col">
                <div className="diff-side-label">原文</div>
                <div
                  ref={leftPaneRef}
                  className="diff-pane"
                  onScroll={() => syncScroll('left')}
                >
                  {rows.map((row, idx) => (
                    <SideRow key={`L-${idx}`} row={row} side="left" />
                  ))}
                </div>
              </div>
              <div className="diff-side-col">
                <div className="diff-side-label">对照</div>
                <div
                  ref={rightPaneRef}
                  className="diff-pane"
                  onScroll={() => syncScroll('right')}
                >
                  {rows.map((row, idx) => (
                    <SideRow key={`R-${idx}`} row={row} side="right" />
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function lineCount(text: string): number {
  if (text === '') return 0
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').length
}

function SideRow({ row, side }: { row: SideBySideRow; side: 'left' | 'right' }) {
  const no = side === 'left' ? row.leftNo : row.rightNo
  const segs = side === 'left' ? row.leftSegs : row.rightSegs
  const empty = side === 'left' ? row.type === 'add' : row.type === 'remove'
  const className = [
    'diff-side-row',
    row.type,
    empty ? 'empty' : '',
    side === 'left' && row.type === 'remove' ? 'focus-remove' : '',
    side === 'right' && row.type === 'add' ? 'focus-add' : '',
    row.type === 'change' ? 'focus-change' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      <span className="ln">{no ?? ''}</span>
      <span className="txt">
        {empty ? (
          <span className="diff-placeholder">&nbsp;</span>
        ) : segs.length === 0 ? (
          ' '
        ) : (
          segs.map((seg, i) => <Seg key={i} seg={seg} />)
        )}
      </span>
    </div>
  )
}

function Seg({ seg }: { seg: InlineSeg }) {
  if (seg.op === 'equal') return <span>{seg.text}</span>
  if (seg.op === 'add') return <ins className="diff-ins">{seg.text}</ins>
  return <del className="diff-del">{seg.text}</del>
}
