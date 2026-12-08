import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { XmlTreeView } from '../components/XmlTreeView'
import { downloadTextFile, stamp } from '../lib/export'
import { buildXmlTree, xmlToJsonText } from '../lib/xmlJson'
import {
  collectXmlStats,
  formatXml,
  minifyXml,
  tryParseXml,
} from '../lib/xmlTool'
import './JsonToolPage.css'

type LayoutMode = 'split' | 'stack'
type OutputMode = 'text' | 'tree'

const SAMPLE = `<sites>
  <site>
    <name>RUNOOB</name>
    <url>www.runoob.com</url>
  </site>
  <site>
    <name>Google</name>
    <url>www.google.com</url>
  </site>
  <site>
    <name>Facebook</name>
    <url>www.facebook.com</url>
  </site>
</sites>`

const INDENT_PRESETS = [2, 3, 4] as const

export function XmlToolPage() {
  const [input, setInput] = useState(SAMPLE)
  const [output, setOutput] = useState(() => formatXml(SAMPLE, 2))
  const [error, setError] = useState('')
  const [layout, setLayout] = useState<LayoutMode>('split')
  const [outputMode, setOutputMode] = useState<OutputMode>('text')
  const [fontSize, setFontSize] = useState(14)
  const [indent, setIndent] = useState(2)
  const [expandAll, setExpandAll] = useState(true)
  const [treeKey, setTreeKey] = useState(0)
  const [leftRatio, setLeftRatio] = useState(() => {
    try {
      const saved = localStorage.getItem('toolhub.xml.leftRatio')
      const n = saved ? Number(saved) : 0.5
      return Number.isFinite(n) ? Math.min(0.75, Math.max(0.25, n)) : 0.5
    } catch {
      return 0.5
    }
  })
  const fileRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<{ startX: number; startRatio: number } | null>(null)

  const stats = useMemo(() => collectXmlStats(output), [output])

  const treeModel = useMemo(() => {
    const source = outputMode === 'tree' ? (output.trim() ? output : input) : output
    // 校验通过文案不是 XML
    if (source.startsWith('校验通过')) return null
    try {
      return buildXmlTree(source.trim() ? source : input)
    } catch {
      return null
    }
  }, [output, input, outputMode])

  const runFormat = (spaces = indent) => {
    try {
      const text = formatXml(input, spaces)
      setError('')
      setOutput(text)
      setIndent(spaces)
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : '格式化失败')
    }
  }

  const runMinify = () => {
    try {
      setError('')
      setOutput(minifyXml(input))
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : '压缩失败')
    }
  }

  const validate = () => {
    const res = tryParseXml(input)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setError('')
    setOutputMode('text')
    setOutput(`校验通过：根元素 <${res.doc.documentElement.tagName}>`)
  }

  const toJson = () => {
    try {
      const text = xmlToJsonText(input, indent)
      setError('')
      setOutput(text)
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : '转 JSON 失败')
    }
  }

  const toggleFold = () => {
    try {
      const source = output.trim() && !output.startsWith('校验通过') ? output : input
      const formatted = formatXml(source, indent)
      setError('')
      setOutput(formatted)
      setOutputMode('tree')
      setExpandAll((v) => !v)
      setTreeKey((k) => k + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法展开树视图')
    }
  }

  const copyOut = async () => {
    if (!output) return
    await navigator.clipboard.writeText(output)
  }

  const download = () => {
    if (!output || output.startsWith('校验通过')) return
    const isJson = output.trimStart().startsWith('{') || output.trimStart().startsWith('[')
    downloadTextFile(
      isJson ? `xml-to-json-${stamp()}.json` : `xml-${stamp()}.xml`,
      output,
      isJson ? 'application/json;charset=utf-8' : 'application/xml;charset=utf-8',
    )
  }

  const useOutputAsInput = () => {
    if (!output.startsWith('校验通过')) setInput(output)
  }

  const onUpload = async (file: File | null) => {
    if (!file) return
    try {
      const text = await file.text()
      setInput(text)
      setError('')
      setOutput(formatXml(text, indent))
      setOutputMode('text')
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取文件失败')
    }
  }

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return
      const panel = document.getElementById('xml-workbench')
      if (!panel) return
      const rect = panel.getBoundingClientRect()
      const ratio = Math.min(0.75, Math.max(0.25, (e.clientX - rect.left) / rect.width))
      setLeftRatio(ratio)
    }
    const onUp = () => {
      if (dragRef.current) {
        setLeftRatio((ratio) => {
          try {
            localStorage.setItem('toolhub.xml.leftRatio', String(ratio))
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
          <strong className="json-brand">XML 格式化</strong>
          <button type="button" className="json-btn" onClick={() => runFormat()}>
            格式化
          </button>
          <button type="button" className="json-btn" onClick={runMinify}>
            压缩
          </button>
          <button type="button" className="json-btn" onClick={validate}>
            校验
          </button>
          <button type="button" className="json-btn" onClick={toJson}>
            转 JSON
          </button>
          <button type="button" className="json-btn" onClick={toggleFold}>
            {expandAll ? '全部折叠' : '全部展开'}
          </button>
          <button
            type="button"
            className={outputMode === 'tree' ? 'json-btn active' : 'json-btn'}
            onClick={() => {
              if (outputMode === 'tree') {
                setOutputMode('text')
                return
              }
              try {
                const source =
                  output.trim() && !output.startsWith('校验通过') ? output : input
                setOutput(formatXml(source, indent))
                setError('')
                setOutputMode('tree')
                setTreeKey((k) => k + 1)
              } catch (e) {
                setError(e instanceof Error ? e.message : '无法打开树视图')
              }
            }}
          >
            {outputMode === 'tree' ? '文本视图' : '树视图'}
          </button>
          <button type="button" className="json-btn" onClick={() => void copyOut()}>
            复制
          </button>
          {INDENT_PRESETS.map((n) => (
            <button
              key={n}
              type="button"
              className={indent === n ? 'json-btn active' : 'json-btn'}
              onClick={() => runFormat(n)}
            >
              {n} 个空格缩进
            </button>
          ))}
          <button type="button" className="json-btn" onClick={() => fileRef.current?.click()}>
            上传 XML
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".xml,text/xml,application/xml,text/plain"
            hidden
            onChange={(e) => void onUpload(e.target.files?.[0] ?? null)}
          />
          <button type="button" className="json-btn" onClick={download}>
            下载
          </button>
          <button type="button" className="json-btn" onClick={useOutputAsInput}>
            结果回填
          </button>
        </div>
        <div className="json-toolbar-right">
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
        id="xml-workbench"
        className={layout === 'split' ? 'json-workbench split' : 'json-workbench stack'}
        style={
          layout === 'split'
            ? ({ ['--left-ratio']: String(leftRatio) } as CSSProperties)
            : undefined
        }
      >
        <section className="json-pane">
          <div className="json-pane-head">
            <span>输入</span>
            <button type="button" className="json-btn ghost" onClick={() => setInput('')}>
              清空
            </button>
          </div>
          <textarea
            className="json-editor"
            style={{ fontSize }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            placeholder="在这里粘贴需要进行格式化的 XML 代码"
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
            <span>输出</span>
            <span className="json-stats">
              行 {stats.lines} · 字符 {stats.chars} · {stats.bytes} B
            </span>
          </div>
          {outputMode === 'tree' && treeModel ? (
            <div className="json-tree-wrap" style={{ fontSize }}>
              <XmlTreeView
                key={treeKey}
                root={treeModel}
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
              placeholder="格式化 / 压缩 / 转 JSON 结果将显示在这里"
            />
          )}
        </section>
      </div>
    </div>
  )
}
