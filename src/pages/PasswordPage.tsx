import { useMemo, useState } from 'react'
import { downloadCsv, stamp } from '../lib/export'
import {
  DEFAULT_PASSWORD_OPTIONS,
  buildCharset,
  estimateStrength,
  generatePassword,
  generatePasswords,
  type PasswordOptions,
} from '../lib/password'
import './tool.css'
import './PasswordPage.css'

const LENGTH_PRESETS = [8, 12, 16, 20, 24, 32] as const

export function PasswordPage() {
  const [options, setOptions] = useState<PasswordOptions>(DEFAULT_PASSWORD_OPTIONS)
  const [customLength, setCustomLength] = useState(String(DEFAULT_PASSWORD_OPTIONS.length))
  const [count, setCount] = useState(1)
  const [password, setPassword] = useState(() => generatePassword(DEFAULT_PASSWORD_OPTIONS))
  const [batch, setBatch] = useState<string[]>([])
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const pool = useMemo(() => buildCharset(options), [options])
  const strength = useMemo(
    () => estimateStrength(password, pool.length || 2, options.mode, options.wordCount),
    [password, pool.length, options.mode, options.wordCount],
  )

  const patch = (partial: Partial<PasswordOptions>) => {
    setOptions((prev) => ({ ...prev, ...partial }))
  }

  const applyLength = (n: number) => {
    const length = Math.min(256, Math.max(4, n))
    patch({ length })
    setCustomLength(String(length))
  }

  const regenerate = () => {
    try {
      setError('')
      const next = generatePassword(options)
      setPassword(next)
      if (count > 1) {
        setBatch(generatePasswords(options, count))
      } else {
        setBatch([])
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '生成失败')
    }
  }

  const copyOne = async (text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  const exportCsv = () => {
    const rows = batch.length ? batch : [password]
    downloadCsv(`passwords-${stamp()}.csv`, [['password'], ...rows.map((p) => [p])])
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>随机密码生成器</h1>
        <p>本地用 Web Crypto 生成；可选大小写、数字、符号，支持排除易混淆字符与批量导出。</p>
      </header>

      <div className="tool-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>选项</h2>
            <button type="button" className="btn primary" onClick={regenerate}>
              生成
            </button>
          </div>

          <div className="field">
            <span>生成模式</span>
            <div className="segment" role="group" aria-label="生成模式">
              <button
                type="button"
                className={options.mode === 'random' ? 'segment-item active' : 'segment-item'}
                onClick={() => patch({ mode: 'random' })}
              >
                随机密码
              </button>
              <button
                type="button"
                className={options.mode === 'passphrase' ? 'segment-item active' : 'segment-item'}
                onClick={() => patch({ mode: 'passphrase' })}
              >
                可读口令
              </button>
            </div>
          </div>

          {options.mode === 'random' ? (
            <>
          <div className="field">
            <span>密码长度</span>
            <div className="pwd-length-row">
              <input
                type="range"
                min={4}
                max={64}
                value={Math.min(64, options.length)}
                onChange={(e) => applyLength(Number(e.target.value))}
              />
              <input
                className="pwd-length-input"
                type="number"
                min={4}
                max={256}
                value={customLength}
                onChange={(e) => setCustomLength(e.target.value)}
                onBlur={() => applyLength(Number(customLength) || 16)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyLength(Number(customLength) || 16)
                }}
              />
            </div>
            <div className="preset-row" style={{ marginTop: '0.55rem' }}>
              {LENGTH_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={options.length === n ? 'btn soft' : 'btn ghost'}
                  onClick={() => applyLength(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span>包含字符</span>
            <div className="pwd-checks" role="group" aria-label="包含字符">
              {(
                [
                  ['upper', '大写字母', 'A-Z'],
                  ['lower', '小写字母', 'a-z'],
                  ['digits', '数字', '0-9'],
                  ['symbols', '符号', '!@#$'],
                ] as const
              ).map(([key, title, sample]) => {
                const checked = options[key]
                return (
                <button
                  key={key}
                  type="button"
                  className={checked ? 'pwd-check-card active' : 'pwd-check-card'}
                  onClick={() => patch({ [key]: !checked })}
                  aria-pressed={checked}
                >
                  <span className="pwd-check-mark" aria-hidden>
                    {checked ? '✓' : ''}
                  </span>
                  <span className="pwd-check-text">
                    <strong>{title}</strong>
                    <em>{sample}</em>
                  </span>
                </button>
                )
              })}
            </div>
            <button
              type="button"
              className={
                options.excludeSimilar ? 'pwd-similar-toggle active' : 'pwd-similar-toggle'
              }
              onClick={() => patch({ excludeSimilar: !options.excludeSimilar })}
              aria-pressed={options.excludeSimilar}
            >
              <span className="pwd-check-mark" aria-hidden>
                {options.excludeSimilar ? '✓' : ''}
              </span>
              <span className="pwd-check-text">
                <strong>排除易混淆字符</strong>
                <em>过滤 0 O I l 1 | ` ' " . , ; :</em>
              </span>
            </button>
          </div>

          <label className="field">
            <span>自定义额外字符（可选）</span>
            <input
              value={options.customExtra}
              onChange={(e) => patch({ customExtra: e.target.value })}
              placeholder="例如补充中文或特殊符号"
            />
          </label>
            </>
          ) : (
            <>
              <label className="field inline">
                <span>单词数量</span>
                <div className="ymd">
                  <input
                    type="number"
                    min={3}
                    max={12}
                    value={options.wordCount}
                    onChange={(e) => patch({ wordCount: Number(e.target.value) || 4 })}
                  />
                  <em>个</em>
                </div>
              </label>
              <label className="field">
                <span>分隔符</span>
                <div className="preset-row">
                  {['-', '_', '.', ' ', ''].map((sep) => (
                    <button
                      key={sep || 'none'}
                      type="button"
                      className={options.separator === sep ? 'btn soft' : 'btn ghost'}
                      onClick={() => patch({ separator: sep })}
                    >
                      {sep === '' ? '无' : sep === ' ' ? '空格' : sep}
                    </button>
                  ))}
                </div>
              </label>
              <div className="pwd-checks" style={{ marginBottom: '0.85rem' }}>
                <button
                  type="button"
                  className={options.capitalize ? 'pwd-check-card active' : 'pwd-check-card'}
                  onClick={() => patch({ capitalize: !options.capitalize })}
                >
                  <span className="pwd-check-mark">{options.capitalize ? '✓' : ''}</span>
                  <span className="pwd-check-text">
                    <strong>首字母大写</strong>
                    <em>Correct-Horse…</em>
                  </span>
                </button>
                <button
                  type="button"
                  className={options.appendNumber ? 'pwd-check-card active' : 'pwd-check-card'}
                  onClick={() => patch({ appendNumber: !options.appendNumber })}
                >
                  <span className="pwd-check-mark">{options.appendNumber ? '✓' : ''}</span>
                  <span className="pwd-check-text">
                    <strong>末尾加数字</strong>
                    <em>…-42</em>
                  </span>
                </button>
              </div>
            </>
          )}

          <label className="field inline">
            <span>一次生成数量</span>
            <div className="ymd">
              <input
                type="number"
                min={1}
                max={100}
                value={count}
                onChange={(e) => setCount(Number(e.target.value) || 1)}
              />
              <em>个</em>
            </div>
          </label>

          <p className="meta">
            {options.mode === 'passphrase'
              ? `口令模式：${options.wordCount} 个单词组成，便于记忆`
              : `当前字符池 ${pool.length} 个${pool ? `：${pool.slice(0, 48)}${pool.length > 48 ? '…' : ''}` : ''}`}
          </p>
          {error && <p className="tag bad">{error}</p>}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>结果</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={exportCsv}>
                导出 CSV
              </button>
              <button type="button" className="btn primary" onClick={() => void copyOne(password)}>
                {copied ? '已复制' : '复制'}
              </button>
            </div>
          </div>

          <div className="pwd-output">
            <code>{password}</code>
          </div>

          <div className="pwd-strength">
            <div className="pwd-strength-bars" data-score={strength.score}>
              {[0, 1, 2, 3, 4].map((i) => (
                <i key={i} className={i <= strength.score ? 'on' : undefined} />
              ))}
            </div>
            <span>
              强度：{strength.label} · 约 {strength.entropy} bit
            </span>
          </div>

          {batch.length > 1 && (
            <>
              <h3 className="pwd-batch-title">批量结果</h3>
              <ul className="result-list">
                {batch.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      className="result-item"
                      onClick={() => void copyOne(item)}
                      title="点击复制"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
