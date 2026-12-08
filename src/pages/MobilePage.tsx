import { useMemo, useState } from 'react'
import { downloadCsv, stamp } from '../lib/export'
import {
  CARRIERS,
  type Carrier,
  generateMobiles,
  listPrefixes,
  parseMobile,
} from '../lib/mobileNumber'
import './tool.css'

type Tab = 'generate' | 'verify'

export function MobilePage() {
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
            <h1>手机号生成 / 校验</h1>
            <p>按运营商与号段生成测试手机号；支持批量校验与 CSV 导出。仅供联调。</p>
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
  const [carrier, setCarrier] = useState<Exclude<Carrier, '未知'> | '全部'>('全部')
  const [prefix, setPrefix] = useState('')
  const [count, setCount] = useState(14)
  const [results, setResults] = useState<string[]>([])
  const [error, setError] = useState('')

  const prefixes = useMemo(
    () => listPrefixes(carrier === '全部' ? undefined : carrier),
    [carrier],
  )

  const generate = () => {
    try {
      setError('')
      const list = generateMobiles(
        count,
        carrier === '全部' ? undefined : carrier,
        prefix || undefined,
      )
      setResults(list)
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
    downloadCsv(`mobile-numbers-${stamp()}.csv`, [
      ['手机号', '运营商', '号段'],
      ...results.map((n) => {
        const p = parseMobile(n)
        return [n, p.carrier, p.prefix]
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
        <div className="field">
          <span>运营商</span>
          <div className="segment" role="group" aria-label="运营商">
            <button
              type="button"
              className={carrier === '全部' ? 'segment-item active' : 'segment-item'}
              onClick={() => {
                setCarrier('全部')
                setPrefix('')
              }}
            >
              全部
            </button>
            {CARRIERS.map((c) => (
              <button
                key={c}
                type="button"
                className={carrier === c ? 'segment-item active' : 'segment-item'}
                onClick={() => {
                  setCarrier(c)
                  setPrefix('')
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>号段（可选）</span>
          <select
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
          >
            <option value="">随机号段</option>
            {prefixes.map((p) => (
              <option key={p.prefix} value={p.prefix}>
                {p.prefix} · {p.carrier}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>数量（1–500）</span>
          <input
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Number(e.target.value) || 1)}
          />
        </label>
        <p className="hint">点击结果可复制单条。号段为常用收录，非工信部全量。</p>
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
                <span className="hint" style={{ marginLeft: '0.65rem' }}>
                  {parseMobile(item).carrier}
                </span>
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
  const rows = useMemo(() => {
    const lines = input
      .split(/[\n,，;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    return lines.map(parseMobile)
  }, [input])

  const stats = useMemo(() => {
    const total = rows.length
    const ok = rows.filter((r) => r.valid).length
    return { total, ok, bad: total - ok }
  }, [rows])

  const exportCsv = () => {
    if (!rows.length) return
    downloadCsv(`mobile-verify-${stamp()}.csv`, [
      ['输入', '规范化', '结果', '运营商', '号段', '说明'],
      ...rows.map((r) => [
        r.raw,
        r.digits,
        r.valid ? '通过' : '失败',
        r.carrier,
        r.prefix,
        r.reason ?? '',
      ]),
    ])
  }

  const copyReport = async () => {
    if (!rows.length) return
    await navigator.clipboard.writeText(
      rows
        .map((r) =>
          r.valid
            ? `${r.digits}\t通过\t${r.carrier}`
            : `${r.digits || r.raw}\t失败\t${r.reason ?? ''}`,
        )
        .join('\n'),
    )
  }

  return (
    <div className="tool-grid">
      <section className="panel span-2">
        <div className="panel-head">
          <h2>输入手机号</h2>
          <button type="button" className="btn ghost" onClick={() => setInput('')}>
            清空
          </button>
        </div>
        <label className="field">
          <span>每行一个，或用逗号 / 空格分隔；支持 +86 前缀</span>
          <textarea
            className="code-area"
            rows={8}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={'13800138000\n18612345678'}
          />
        </label>
      </section>

      <section className="panel span-2">
        <div className="panel-head">
          <h2>校验结果</h2>
          <div className="preset-row">
            <span className="meta">
              共 {stats.total} · 通过 {stats.ok} · 失败 {stats.bad}
            </span>
            <button type="button" className="btn ghost" onClick={exportCsv} disabled={!rows.length}>
              导出 CSV
            </button>
            <button type="button" className="btn ghost" onClick={() => void copyReport()} disabled={!rows.length}>
              复制报告
            </button>
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="muted">粘贴号码后即时校验</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>号码</th>
                  <th>结果</th>
                  <th>运营商</th>
                  <th>号段</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.digits}-${i}`}>
                    <td className="mono">{r.digits || r.raw}</td>
                    <td>
                      <span className={r.valid ? 'tag ok' : 'tag bad'}>
                        {r.valid ? '通过' : '失败'}
                      </span>
                    </td>
                    <td>{r.carrier}</td>
                    <td className="mono">{r.prefix}</td>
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
