import { useMemo, useState } from 'react'
import { downloadCsv, stamp } from '../lib/export'
import {
  NANOID_ALPHABET,
  SnowflakeGenerator,
  type IdKind,
  generateIds,
  parseSnowflake,
} from '../lib/idGen'
import './tool.css'

export function IdGenPage() {
  const [kind, setKind] = useState<IdKind>('uuid-v4')
  const [count, setCount] = useState(10)
  const [nanoidSize, setNanoidSize] = useState(21)
  const [alphabet, setAlphabet] = useState(NANOID_ALPHABET)
  const [dc, setDc] = useState(1)
  const [worker, setWorker] = useState(1)
  const [results, setResults] = useState<string[]>(() => generateIds('uuid-v4', 10))
  const [parseInput, setParseInput] = useState('')
  const [error, setError] = useState('')

  const flake = useMemo(
    () => new SnowflakeGenerator({ datacenterId: dc, workerId: worker }),
    [dc, worker],
  )

  const parsed = useMemo(() => {
    const t = parseInput.trim()
    if (!t) return null
    return parseSnowflake(t)
  }, [parseInput])

  const generate = () => {
    try {
      setError('')
      setResults(
        generateIds(kind, count, {
          nanoidSize,
          alphabet,
          snowflake: flake,
        }),
      )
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
    downloadCsv(`ids-${kind}-${stamp()}.csv`, [['id'], ...results.map((id) => [id])])
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>UUID / NanoID / 雪花 ID</h1>
        <p>本地生成常用唯一 ID；雪花 ID 可解析时间戳与机房/机器位。</p>
      </header>

      <div className="tool-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>选项</h2>
            <button type="button" className="btn primary" onClick={generate}>
              生成
            </button>
          </div>
          {error && (
            <p className="hint" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
          <div className="field">
            <span>类型</span>
            <div className="segment" role="group">
              {(
                [
                  ['uuid-v4', 'UUID v4'],
                  ['nanoid', 'NanoID'],
                  ['snowflake', '雪花'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={kind === id ? 'segment-item active' : 'segment-item'}
                  onClick={() => setKind(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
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
          {kind === 'nanoid' && (
            <>
              <label className="field">
                <span>长度（4–128）</span>
                <input
                  type="number"
                  min={4}
                  max={128}
                  value={nanoidSize}
                  onChange={(e) => setNanoidSize(Number(e.target.value) || 21)}
                />
              </label>
              <label className="field">
                <span>字母表</span>
                <input value={alphabet} onChange={(e) => setAlphabet(e.target.value)} />
              </label>
            </>
          )}
          {kind === 'snowflake' && (
            <>
              <label className="field">
                <span>机房 ID（0–31）</span>
                <input
                  type="number"
                  min={0}
                  max={31}
                  value={dc}
                  onChange={(e) => setDc(Number(e.target.value) || 0)}
                />
              </label>
              <label className="field">
                <span>机器 ID（0–31）</span>
                <input
                  type="number"
                  min={0}
                  max={31}
                  value={worker}
                  onChange={(e) => setWorker(Number(e.target.value) || 0)}
                />
              </label>
              <p className="hint">纪元固定为 2020-01-01 UTC，与常见业务雪花实现一致以便测试。</p>
            </>
          )}
        </section>

        <section className="panel results-panel tall">
          <div className="panel-head">
            <h2>结果</h2>
            <div className="preset-row">
              <span className="meta">{results.length ? `共 ${results.length}` : ''}</span>
              <button type="button" className="btn ghost" onClick={exportCsv} disabled={!results.length}>
                导出 CSV
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void copyAll()}
                disabled={!results.length}
              >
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

        {kind === 'snowflake' && (
          <section className="panel span-2">
            <div className="panel-head">
              <h2>解析雪花 ID</h2>
            </div>
            <label className="field">
              <span>粘贴雪花数字 ID</span>
              <input
                value={parseInput}
                onChange={(e) => setParseInput(e.target.value)}
                placeholder="例如从上表复制一条"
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
            {parseInput.trim() && !parsed && (
              <p className="hint" style={{ color: 'var(--danger)' }}>
                无法解析
              </p>
            )}
            {parsed && (
              <div className="quick-result">
                <p className="meta">
                  时间 {parsed.iso}（{parsed.timestamp}）
                </p>
                <p className="meta">
                  机房 {parsed.datacenterId} · 机器 {parsed.workerId} · 序列 {parsed.sequence}
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
