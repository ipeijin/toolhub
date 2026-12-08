import { useMemo, useState } from 'react'
import { downloadCsv, stamp } from '../lib/export'
import {
  COMMON_AREA_CODES,
  DEPT_CODES,
  ORG_TYPE_CODES,
  generateUsccs,
  parseUscc,
} from '../lib/uscc'
import './tool.css'

type Tab = 'generate' | 'verify'

export function UsccPage() {
  const [tab, setTab] = useState<Tab>('generate')

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            width: '100%',
          }}
        >
          <div>
            <h1>统一社会信用代码</h1>
            <p>按 GB 32100 生成 / 校验 18 位信用代码，解析登记部门与行政区划。仅供测试。</p>
          </div>
          <div className="segment" role="tablist" aria-label="功能">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'generate'}
              className={tab === 'generate' ? 'segment-item active' : 'segment-item'}
              onClick={() => setTab('generate')}
            >
              生成
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'verify'}
              className={tab === 'verify' ? 'segment-item active' : 'segment-item'}
              onClick={() => setTab('verify')}
            >
              校验
            </button>
          </div>
        </div>
      </header>
      {tab === 'generate' ? <GeneratePanel /> : <VerifyPanel />}
    </div>
  )
}

function GeneratePanel() {
  const [deptCode, setDeptCode] = useState('9')
  const [orgTypeCode, setOrgTypeCode] = useState('1')
  const [areaCode, setAreaCode] = useState('110000')
  const [count, setCount] = useState(10)
  const [results, setResults] = useState<string[]>([])
  const [error, setError] = useState('')

  const generate = () => {
    try {
      setError('')
      setResults(generateUsccs(count, { deptCode, orgTypeCode, areaCode }))
    } catch (e) {
      setResults([])
      setError(e instanceof Error ? e.message : '生成失败')
    }
  }

  const copyAll = async () => {
    if (!results.length) return
    await navigator.clipboard.writeText(results.join('\n'))
  }

  const exportCsv = () => {
    if (!results.length) return
    downloadCsv(`uscc-${stamp()}.csv`, [
      ['信用代码', '登记部门', '机构类别', '行政区划'],
      ...results.map((c) => {
        const p = parseUscc(c)
        return [c, p.deptName, p.orgTypeName, p.areaCode]
      }),
    ])
  }

  return (
    <div className="tool-grid">
      <section className="panel">
        <div className="panel-head">
          <h2>选项</h2>
          <button type="button" className="btn primary" onClick={generate}>
            生成
          </button>
        </div>
        {error && <p className="hint" style={{ color: 'var(--danger)' }}>{error}</p>}
        <label className="field">
          <span>登记管理部门</span>
          <select value={deptCode} onChange={(e) => setDeptCode(e.target.value)}>
            {Object.entries(DEPT_CODES).map(([code, name]) => (
              <option key={code} value={code}>
                {code} · {name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>机构类别</span>
          <select value={orgTypeCode} onChange={(e) => setOrgTypeCode(e.target.value)}>
            {Object.entries(ORG_TYPE_CODES).map(([code, name]) => (
              <option key={code} value={code}>
                {code} · {name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>行政区划</span>
          <select value={areaCode} onChange={(e) => setAreaCode(e.target.value)}>
            {COMMON_AREA_CODES.map((a) => (
              <option key={a.code} value={a.code}>
                {a.code} · {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>自定义区划（6 位，优先生效）</span>
          <input
            value={areaCode}
            onChange={(e) => setAreaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="110000"
            maxLength={6}
          />
        </label>
        <label className="field">
          <span>数量（1–200）</span>
          <input
            type="number"
            min={1}
            max={200}
            value={count}
            onChange={(e) => setCount(Number(e.target.value) || 1)}
          />
        </label>
      </section>

      <section className="panel results-panel tall">
        <div className="panel-head">
          <h2>结果列表</h2>
          <div className="preset-row">
            <span className="meta">{results.length ? `共 ${results.length}` : ''}</span>
            <button type="button" className="btn ghost" onClick={exportCsv} disabled={!results.length}>
              导出 CSV
            </button>
            <button type="button" className="btn ghost" onClick={() => void copyAll()} disabled={!results.length}>
              复制全部
            </button>
          </div>
        </div>
        <ul className="result-list">
          {results.length === 0 && <li className="muted">点击生成</li>}
          {results.map((item) => (
            <li key={item}>
              <button
                type="button"
                className="result-item"
                onClick={() => void navigator.clipboard.writeText(item)}
                title="点击复制"
              >
                {item}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function VerifyPanel() {
  const [input, setInput] = useState('')
  const [quick, setQuick] = useState('')

  const quickResult = useMemo(() => {
    const t = quick.trim()
    if (!t) return null
    return parseUscc(t)
  }, [quick])

  const rows = useMemo(() => {
    const lines = input
      .split(/[\n,，;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    return lines.map(parseUscc)
  }, [input])

  const stats = useMemo(() => {
    const total = rows.length
    const ok = rows.filter((r) => r.valid).length
    return { total, ok, bad: total - ok }
  }, [rows])

  const exportCsv = () => {
    if (!rows.length) return
    downloadCsv(`uscc-verify-${stamp()}.csv`, [
      ['代码', '结果', '登记部门', '机构类别', '区划', '主体标识码', '说明'],
      ...rows.map((r) => [
        r.code || r.raw,
        r.valid ? '通过' : '失败',
        r.deptName,
        r.orgTypeName,
        r.areaCode,
        r.orgCode,
        r.reason ?? '',
      ]),
    ])
  }

  return (
    <div className="tool-grid">
      <section className="panel span-2">
        <div className="panel-head">
          <h2>单号解析</h2>
        </div>
        <label className="field">
          <span>输入 18 位信用代码</span>
          <input
            value={quick}
            onChange={(e) => setQuick(e.target.value)}
            placeholder="91110000MA01234567"
            style={{
              fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
              border: '1px solid var(--line)',
              background: 'var(--bg)',
              color: 'var(--text)',
              borderRadius: 10,
              padding: '0.55rem 0.7rem',
              width: '100%',
            }}
          />
        </label>
        {quickResult && (
          <div className="quick-result">
            <p>
              <span className={quickResult.valid ? 'tag ok' : 'tag bad'}>
                {quickResult.valid ? '通过' : '失败'}
              </span>{' '}
              <span className="mono">{quickResult.code}</span>
            </p>
            {quickResult.valid ? (
              <>
                <p className="meta">
                  登记部门 {quickResult.deptCode} · {quickResult.deptName}
                </p>
                <p className="meta">
                  机构类别 {quickResult.orgTypeCode} · {quickResult.orgTypeName}
                </p>
                <p className="meta">行政区划 {quickResult.areaCode}</p>
                <p className="meta">主体标识码 {quickResult.orgCode}</p>
              </>
            ) : (
              <p className="hint" style={{ color: 'var(--danger)' }}>
                {quickResult.reason}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="panel span-2">
        <div className="panel-head">
          <h2>批量校验</h2>
          <div className="preset-row">
            <span className="meta">
              共 {stats.total} · 通过 {stats.ok} · 失败 {stats.bad}
            </span>
            <button type="button" className="btn ghost" onClick={exportCsv} disabled={!rows.length}>
              导出 CSV
            </button>
            <button type="button" className="btn ghost" onClick={() => setInput('')}>
              清空
            </button>
          </div>
        </div>
        <label className="field">
          <span>每行一个</span>
          <textarea
            className="code-area"
            rows={6}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="粘贴信用代码…"
          />
        </label>
        {rows.length > 0 && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>代码</th>
                  <th>结果</th>
                  <th>部门</th>
                  <th>类别</th>
                  <th>区划</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.code}-${i}`}>
                    <td className="mono">{r.code || r.raw}</td>
                    <td>
                      <span className={r.valid ? 'tag ok' : 'tag bad'}>
                        {r.valid ? '通过' : '失败'}
                      </span>
                    </td>
                    <td>{r.deptName || '—'}</td>
                    <td>{r.orgTypeName || '—'}</td>
                    <td className="mono">{r.areaCode || '—'}</td>
                    <td>{r.reason ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
