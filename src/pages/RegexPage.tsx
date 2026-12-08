import { useMemo, useState } from 'react'
import {
  REGEX_FLAGS,
  type RegexFlag,
  highlightMatches,
  testRegex,
} from '../lib/regexTool'
import './tool.css'
import './RegexPage.css'

export function RegexPage() {
  const [pattern, setPattern] = useState('\\b(\\w+)@(\\w+\\.\\w+)\\b')
  const [flags, setFlags] = useState<RegexFlag[]>(['g', 'i'])
  const [text, setText] = useState(
    'Contact: alice@example.com\nAlso bob@test.org and not-an-email',
  )
  const [replacement, setReplacement] = useState('$1 at $2')
  const [showReplace, setShowReplace] = useState(false)

  const flagStr = flags.join('')
  const result = useMemo(
    () => testRegex(pattern, flagStr, text, showReplace ? replacement : undefined),
    [pattern, flagStr, text, showReplace, replacement],
  )

  const highlights = useMemo(
    () => (result.ok ? highlightMatches(text, result.matches) : [{ text, hit: false }]),
    [text, result],
  )

  const toggleFlag = (f: RegexFlag) => {
    setFlags((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>正则测试</h1>
        <p>即时匹配高亮、捕获组与替换预览。全部在浏览器本地执行。</p>
      </header>

      <div className="tool-grid">
        <section className="panel span-2">
          <div className="panel-head">
            <h2>表达式</h2>
            <label className="hint" style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={showReplace}
                onChange={(e) => setShowReplace(e.target.checked)}
              />
              替换预览
            </label>
          </div>
          <div className="regex-bar">
            <span className="regex-slash">/</span>
            <input
              className="regex-pattern"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              spellCheck={false}
              placeholder="pattern"
            />
            <span className="regex-slash">/</span>
            <span className="regex-flags-text">{flagStr || '—'}</span>
          </div>
          <div className="preset-row" style={{ marginTop: '0.65rem' }}>
            {REGEX_FLAGS.map((f) => (
              <button
                key={f.flag}
                type="button"
                className={flags.includes(f.flag) ? 'btn soft' : 'btn ghost'}
                onClick={() => toggleFlag(f.flag)}
                title={f.desc}
              >
                {f.label} · {f.desc}
              </button>
            ))}
          </div>
          {showReplace && (
            <label className="field" style={{ marginTop: '0.85rem' }}>
              <span>替换为（支持 $1 / 命名组）</span>
              <input
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
                spellCheck={false}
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
          )}
          {!result.ok && result.error && (
            <p className="hint" style={{ color: 'var(--danger)', marginTop: '0.5rem' }}>
              {result.error}
            </p>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>测试文本</h2>
            <span className="meta">{text.length} 字符</span>
          </div>
          <textarea
            className="code-area"
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
          />
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>高亮预览</h2>
            <span className="meta">
              {result.ok ? `${result.matches.length} 处匹配` : '—'}
            </span>
          </div>
          <div className="regex-preview">
            {highlights.map((p, i) =>
              p.hit ? (
                <mark key={i}>{p.text || '∅'}</mark>
              ) : (
                <span key={i}>{p.text}</span>
              ),
            )}
          </div>
        </section>

        <section className="panel span-2">
          <div className="panel-head">
            <h2>匹配列表</h2>
          </div>
          {!result.ok || result.matches.length === 0 ? (
            <p className="muted">{result.ok ? '无匹配' : '修正表达式后查看结果'}</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>index</th>
                    <th>匹配</th>
                    <th>捕获组</th>
                  </tr>
                </thead>
                <tbody>
                  {result.matches.map((m, i) => (
                    <tr key={`${m.index}-${i}`}>
                      <td>{i + 1}</td>
                      <td className="mono">{m.index}</td>
                      <td className="mono" style={{ whiteSpace: 'pre-wrap' }}>
                        {m.match || '(空)'}
                      </td>
                      <td className="mono" style={{ whiteSpace: 'pre-wrap' }}>
                        {m.groups.length
                          ? m.groups.map((g, gi) => `$${gi + 1}=${g || '(空)'}`).join(' · ')
                          : '—'}
                        {m.named
                          ? ' · ' +
                            Object.entries(m.named)
                              .map(([k, v]) => `<${k}>=${v || '(空)'}`)
                              .join(' · ')
                          : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {showReplace && result.replaced != null && (
            <label className="field" style={{ marginTop: '0.85rem' }}>
              <span>替换结果</span>
              <textarea className="code-area" rows={6} value={result.replaced} readOnly />
              <div className="preset-row" style={{ marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => void navigator.clipboard.writeText(result.replaced ?? '')}
                >
                  复制替换结果
                </button>
              </div>
            </label>
          )}
        </section>
      </div>
    </div>
  )
}
