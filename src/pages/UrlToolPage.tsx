import { useMemo, useState } from 'react'
import {
  type QueryPair,
  type UrlEncodeMode,
  buildQuery,
  decodeUrl,
  encodeUrl,
  parseQuery,
  parseUrl,
} from '../lib/urlTool'
import './tool.css'

type Tab = 'encode' | 'query' | 'parts'

export function UrlToolPage() {
  const [tab, setTab] = useState<Tab>('encode')

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'flex-end', width: '100%' }}>
          <div>
            <h1>URL 编解码</h1>
            <p>百分号编码 / 解码、Query 解析拼装、URL 结构拆解。本地处理。</p>
          </div>
          <div className="segment" role="tablist" aria-label="功能">
            {(
              [
                ['encode', '编解码'],
                ['query', 'Query'],
                ['parts', 'URL 结构'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? 'segment-item active' : 'segment-item'}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {tab === 'encode' && <EncodePanel />}
      {tab === 'query' && <QueryPanel />}
      {tab === 'parts' && <PartsPanel />}
    </div>
  )
}

function EncodePanel() {
  const [plain, setPlain] = useState('你好 ToolHub & a=1')
  const [encoded, setEncoded] = useState(() => encodeUrl('你好 ToolHub & a=1'))
  const [mode, setMode] = useState<UrlEncodeMode>('component')
  const [error, setError] = useState('')

  const toEncoded = () => {
    try {
      setEncoded(encodeUrl(plain, mode))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '编码失败')
    }
  }

  const toPlain = () => {
    try {
      setPlain(decodeUrl(encoded, mode))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '解码失败')
    }
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>字符串 ↔ 百分号编码</h2>
        <div className="segment" role="group" aria-label="编码模式">
          <button
            type="button"
            className={mode === 'component' ? 'segment-item active' : 'segment-item'}
            onClick={() => setMode('component')}
          >
            encodeURIComponent
          </button>
          <button
            type="button"
            className={mode === 'uri' ? 'segment-item active' : 'segment-item'}
            onClick={() => setMode('uri')}
          >
            encodeURI
          </button>
        </div>
      </div>
      {error && <p className="hint" style={{ color: 'var(--danger)' }}>{error}</p>}
      <div className="tool-grid" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
        <label className="field" style={{ margin: 0 }}>
          <span>原文</span>
          <textarea
            className="code-area"
            rows={10}
            value={plain}
            onChange={(e) => setPlain(e.target.value)}
            spellCheck={false}
          />
        </label>
        <div style={{ display: 'grid', gap: '0.5rem', alignContent: 'center' }}>
          <button type="button" className="btn primary" onClick={toEncoded}>
            编码 →
          </button>
          <button type="button" className="btn ghost" onClick={toPlain}>
            ← 解码
          </button>
        </div>
        <label className="field" style={{ margin: 0 }}>
          <span>编码结果</span>
          <textarea
            className="code-area"
            rows={10}
            value={encoded}
            onChange={(e) => setEncoded(e.target.value)}
            spellCheck={false}
          />
        </label>
      </div>
      <div className="preset-row" style={{ marginTop: '0.75rem' }}>
        <button
          type="button"
          className="btn ghost"
          onClick={() => void navigator.clipboard.writeText(encoded)}
          disabled={!encoded}
        >
          复制编码
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => void navigator.clipboard.writeText(plain)}
          disabled={!plain}
        >
          复制原文
        </button>
      </div>
    </section>
  )
}

function QueryPanel() {
  const [input, setInput] = useState('https://example.com/path?name=%E5%BC%A0%E4%B8%89&age=18&debug=1')
  const [pairs, setPairs] = useState<QueryPair[]>(() => parseQuery(input))
  const [encodeOut, setEncodeOut] = useState(true)

  const built = useMemo(() => buildQuery(pairs, encodeOut), [pairs, encodeOut])

  const runParse = () => setPairs(parseQuery(input))

  const updatePair = (index: number, patch: Partial<QueryPair>) => {
    setPairs((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)))
  }

  return (
    <div className="tool-grid">
      <section className="panel span-2">
        <div className="panel-head">
          <h2>解析 Query</h2>
          <div className="preset-row">
            <button type="button" className="btn ghost" onClick={() => setInput('')}>
              清空
            </button>
            <button type="button" className="btn primary" onClick={runParse}>
              解析
            </button>
          </div>
        </div>
        <label className="field">
          <span>完整 URL 或 query 字符串</span>
          <textarea
            className="code-area"
            rows={4}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
          />
        </label>
      </section>

      <section className="panel span-2">
        <div className="panel-head">
          <h2>键值对</h2>
          <div className="preset-row">
            <label className="hint" style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={encodeOut}
                onChange={(e) => setEncodeOut(e.target.checked)}
              />
              输出时编码
            </label>
            <button
              type="button"
              className="btn ghost"
              onClick={() => setPairs((p) => [...p, { key: '', value: '' }])}
            >
              添加行
            </button>
          </div>
        </div>
        {pairs.length === 0 ? (
          <p className="muted">暂无参数，点击解析或添加行</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Value</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pairs.map((p, i) => (
                  <tr key={i}>
                    <td>
                      <input
                        value={p.key}
                        onChange={(e) => updatePair(i, { key: e.target.value })}
                        style={{
                          width: '100%',
                          border: '1px solid var(--line)',
                          background: 'var(--bg)',
                          color: 'var(--text)',
                          borderRadius: 8,
                          padding: '0.35rem 0.5rem',
                          fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
                        }}
                      />
                    </td>
                    <td>
                      <input
                        value={p.value}
                        onChange={(e) => updatePair(i, { value: e.target.value })}
                        style={{
                          width: '100%',
                          border: '1px solid var(--line)',
                          background: 'var(--bg)',
                          color: 'var(--text)',
                          borderRadius: 8,
                          padding: '0.35rem 0.5rem',
                          fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
                        }}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => setPairs((prev) => prev.filter((_, j) => j !== i))}
                      >
                        删
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <label className="field" style={{ marginTop: '0.85rem' }}>
          <span>拼装结果</span>
          <textarea className="code-area" rows={3} value={built} readOnly spellCheck={false} />
        </label>
        <div className="preset-row">
          <button
            type="button"
            className="btn ghost"
            onClick={() => void navigator.clipboard.writeText(built)}
            disabled={!built}
          >
            复制 Query
          </button>
        </div>
      </section>
    </div>
  )
}

function PartsPanel() {
  const [input, setInput] = useState('https://user:pass@example.com:8443/path/to?x=1#hash')
  const parts = useMemo(() => parseUrl(input), [input])

  const rows = parts
    ? [
        ['href', parts.href],
        ['origin', parts.origin],
        ['protocol', parts.protocol],
        ['host', parts.host],
        ['hostname', parts.hostname],
        ['port', parts.port || '(默认)'],
        ['pathname', parts.pathname],
        ['search', parts.search || '(空)'],
        ['hash', parts.hash || '(空)'],
      ]
    : []

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>URL 结构</h2>
      </div>
      <label className="field">
        <span>输入 URL（可省略协议，默认按 https 解析）</span>
        <textarea
          className="code-area"
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
        />
      </label>
      {!parts ? (
        <p className="hint" style={{ color: 'var(--danger)' }}>
          无法解析为 URL
        </p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>字段</th>
                <th>值</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td className="mono">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
