import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { JsonTreeView } from '../components/JsonTreeView'
import { downloadTextFile, stamp } from '../lib/export'
import {
  collectStats,
  escapeJsonText,
  minifyJson,
  prettyJson,
  sortJsonKeys,
  tryParseJson,
  unescapeJsonText,
  type JsonValue,
} from '../lib/jsonTool'
import { jsonTextToXml, xmlToJsonText } from '../lib/xmlJson'
import './JsonToolPage.css'

type LayoutMode = 'split' | 'stack'
type OutputMode = 'text' | 'tree'

const SAMPLE = `{
  "name": "ToolHub",
  "ok": true,
  "count": 3,
  "tags": ["json", "local", "tools"],
  "meta": { "version": "0.1.0" }
}`

const SAMPLE_OUTPUT = prettyJson(JSON.parse(SAMPLE) as JsonValue, 2)

export function JsonToolPage() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [error, setError] = useState('')
  const [layout, setLayout] = useState<LayoutMode>('split')
  const [outputMode, setOutputMode] = useState<OutputMode>('text')
  const [fontSize, setFontSize] = useState(14)
  const [indent, setIndent] = useState(2)
  const [expandAll, setExpandAll] = useState(true)
  const [treeKey, setTreeKey] = useState(0)
  const [leftRatio, setLeftRatio] = useState(() => {
    try {
      const saved = localStorage.getItem('toolhub.json.leftRatio')
      const n = saved ? Number(saved) : 0.5
      return Number.isFinite(n) ? Math.min(0.75, Math.max(0.25, n)) : 0.5
    } catch {
      return 0.5
    }
  })
  const dragRef = useRef<{ startX: number; startRatio: number } | null>(null)

  const parsed = useMemo(() => (output.trim() ? tryParseJson(output) : null), [output])
  const treeValue = parsed?.ok ? parsed.value : null
  const stats = useMemo(
    () => collectStats(output, treeValue),
    [output, treeValue],
  )

  const applyValue = (value: JsonValue, asText?: string) => {
    setError('')
    setOutput(asText ?? prettyJson(value, indent))
  }

  const format = () => {
    const res = tryParseJson(input)
    if (!res.ok) {
      setError(res.error)
      return
    }
    applyValue(res.value, prettyJson(res.value, indent))
    setOutputMode('text')
  }

  const compress = () => {
    const res = tryParseJson(input)
    if (!res.ok) {
      setError(res.error)
      return
    }
    applyValue(res.value, minifyJson(res.value))
    setOutputMode('text')
  }

  const escapeText = () => {
    try {
      setError('')
      setOutput(escapeJsonText(input))
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : '转义失败')
    }
  }

  const unescapeText = () => {
    try {
      const text = unescapeJsonText(input)
      setError('')
      setOutput(text)
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : '去转义失败')
    }
  }

  const sortKeys = () => {
    const res = tryParseJson(input)
    if (!res.ok) {
      setError(res.error)
      return
    }
    const sorted = sortJsonKeys(res.value)
    applyValue(sorted, prettyJson(sorted, indent))
  }

  const toXml = () => {
    try {
      const xml = jsonTextToXml(input, indent)
      setError('')
      setOutput(xml)
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : '转 XML 失败')
    }
  }

  const fromXml = () => {
    try {
      const json = xmlToJsonText(input, indent)
      setError('')
      setOutput(json)
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'XML 转 JSON 失败')
    }
  }

  const toggleFold = () => {
    const res = tryParseJson(output.trim() ? output : input)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setError('')
    setOutput(prettyJson(res.value, indent))
    setOutputMode('tree')
    setExpandAll((v) => !v)
    setTreeKey((k) => k + 1)
  }

  const copyOut = async () => {
    if (!output) return
    await navigator.clipboard.writeText(output)
  }

  const download = () => {
    if (!output) return
    const isXml = output.trimStart().startsWith('<')
    downloadTextFile(
      isXml ? `json-to-xml-${stamp()}.xml` : `json-${stamp()}.json`,
      output,
      isXml ? 'application/xml;charset=utf-8' : 'application/json;charset=utf-8',
    )
  }

  const useOutputAsInput = () => setInput(output)

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return
      const panel = document.getElementById('json-workbench')
      if (!panel) return
      const rect = panel.getBoundingClientRect()
      const ratio = Math.min(0.75, Math.max(0.25, (e.clientX - rect.left) / rect.width))
      setLeftRatio(ratio)
    }
    const onUp = () => {
      if (dragRef.current) {
        setLeftRatio((ratio) => {
          try {
            localStorage.setItem('toolhub.json.leftRatio', String(ratio))
          } catch {
            /* ignore */
          }
          return ratio
        })
      }
      dragRef.current = null
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  return (
    <div className="json-page">
      <header className="json-toolbar">
        <div className="json-toolbar-left">
          <strong className="json-brand">JSON 工具</strong>
          <button type="button" className="json-btn" onClick={format}>
            格式化
          </button>
          <button type="button" className="json-btn" onClick={compress}>
            压缩
          </button>
          <button type="button" className="json-btn" onClick={escapeText}>
            转义
          </button>
          <button type="button" className="json-btn" onClick={unescapeText}>
            去转义
          </button>
          <button type="button" className="json-btn" onClick={sortKeys}>
            排序
          </button>
          <button type="button" className="json-btn" onClick={toXml}>
            转 XML
          </button>
          <button type="button" className="json-btn" onClick={fromXml}>
            XML→JSON
          </button>
          <button type="button" className="json-btn" onClick={toggleFold}>
            {expandAll ? '全部折叠' : '全部展开'}
          </button>
          <button
            type="button"
            className={outputMode === 'tree' ? 'json-btn active' : 'json-btn'}
            onClick={() => setOutputMode((m) => (m === 'tree' ? 'text' : 'tree'))}
          >
            {outputMode === 'tree' ? '文本视图' : '树视图'}
          </button>
          <button type="button" className="json-btn" onClick={download}>
            下载 JSON
          </button>
          <button type="button" className="json-btn" onClick={copyOut}>
            复制结果
          </button>
          <button type="button" className="json-btn" onClick={useOutputAsInput}>
            结果回填
          </button>
        </div>
        <div className="json-toolbar-right">
          <label>
            缩进
            <input
              type="number"
              min={0}
              max={8}
              value={indent}
              onChange={(e) => setIndent(Number(e.target.value))}
            />
          </label>
          <label>
            字号
            <input
              type="number"
              min={12}
              max={22}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
            />
          </label>
          <button
            type="button"
            className="json-btn"
            onClick={() => setLayout((m) => (m === 'split' ? 'stack' : 'split'))}
          >
            布局开关
          </button>
        </div>
      </header>

      {error && <div className="json-error">{error}</div>}

      <div
        id="json-workbench"
        className={layout === 'split' ? 'json-workbench split' : 'json-workbench stack'}
        style={
          layout === 'split'
            ? ({ ['--left-ratio']: String(leftRatio) } as CSSProperties)
            : undefined
        }
      >
        <section className="json-pane">
          <div className="json-pane-head">
            <span className="json-pane-title">输入</span>
            <div className="json-pane-actions">
              <button type="button" className="json-btn ghost" onClick={() => setInput('')}>
                清空
              </button>
            </div>
          </div>
          <textarea
            className="json-editor"
            style={{ fontSize }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            placeholder={SAMPLE}
          />
        </section>

        {layout === 'split' && (
          <div
            className="json-resizer"
            onMouseDown={(e) => {
              dragRef.current = { startX: e.clientX, startRatio: leftRatio }
            }}
          />
        )}

        <section className="json-pane">
          <div className="json-pane-head">
            <span className="json-pane-title">输出</span>
            <div className="json-pane-actions">
              <span className="json-stats">
                行 {stats.lines} · 字符 {stats.chars} · {stats.bytes} B
                {treeValue !== null ? ` · 键 ${stats.keys} · 深度 ${stats.depth}` : ''}
              </span>
            </div>
          </div>
          {outputMode === 'tree' && treeValue !== null ? (
            <div className="json-tree-wrap" style={{ fontSize }}>
              <JsonTreeView
                key={treeKey}
                value={treeValue}
                expandAll={expandAll}
                syncKey={treeKey}
                fontSize={fontSize}
              />
            </div>
          ) : (
            <textarea
              className="json-editor"
              style={{ fontSize }}
              value={output}
              onChange={(e) => setOutput(e.target.value)}
              spellCheck={false}
              placeholder={SAMPLE_OUTPUT}
            />
          )}
        </section>
      </div>
    </div>
  )
}
