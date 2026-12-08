import { useMemo, useState } from 'react'
import { formatJwtClaims, parseJwt } from '../lib/jwt'
import './tool.css'

const SAMPLE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IuW8oOS4iSIsImlhdCI6MTUxNjIzOTAyMiwiZXhwIjoxOTE2MjM5MDIyfQ.example'

export function JwtPage() {
  const [token, setToken] = useState(SAMPLE)
  const result = useMemo(() => parseJwt(token), [token])
  const claims = useMemo(() => formatJwtClaims(result.payload.json), [result.payload.json])

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>JWT 解析</h1>
        <p>仅解码 Header / Payload，不验证签名。适合联调查看声明，勿粘贴生产密钥材料。</p>
      </header>

      <div className="tool-grid">
        <section className="panel span-2">
          <div className="panel-head">
            <h2>Token</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={() => setToken(SAMPLE)}>
                示例
              </button>
              <button type="button" className="btn ghost" onClick={() => setToken('')}>
                清空
              </button>
            </div>
          </div>
          <textarea
            className="code-area"
            rows={5}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            spellCheck={false}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...."
          />
          {result.error && <p className="hint">{result.error}</p>}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Header</h2>
            <button
              type="button"
              className="btn ghost"
              disabled={!result.header.text}
              onClick={() => void navigator.clipboard.writeText(result.header.text)}
            >
              复制
            </button>
          </div>
          {result.header.error && (
            <p className="hint" style={{ color: 'var(--danger)' }}>
              {result.header.error}
            </p>
          )}
          <pre className="code-area" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
            {result.header.text || '—'}
          </pre>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Payload</h2>
            <button
              type="button"
              className="btn ghost"
              disabled={!result.payload.text}
              onClick={() => void navigator.clipboard.writeText(result.payload.text)}
            >
              复制
            </button>
          </div>
          {result.payload.error && (
            <p className="hint" style={{ color: 'var(--danger)' }}>
              {result.payload.error}
            </p>
          )}
          <pre className="code-area" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
            {result.payload.text || '—'}
          </pre>
          {claims.length > 0 && (
            <div className="quick-result" style={{ marginTop: '0.75rem' }}>
              {claims.map((c) => (
                <p key={c.key} className="meta">
                  <strong>{c.key}</strong> {c.value}
                </p>
              ))}
            </div>
          )}
        </section>

        <section className="panel span-2">
          <div className="panel-head">
            <h2>Signature</h2>
            <button
              type="button"
              className="btn ghost"
              disabled={!result.signature}
              onClick={() => void navigator.clipboard.writeText(result.signature)}
            >
              复制
            </button>
          </div>
          <p className="mono" style={{ wordBreak: 'break-all', margin: 0 }}>
            {result.signature || '（无签名段）'}
          </p>
          <p className="hint" style={{ marginTop: '0.5rem' }}>
            本工具不校验签名真伪，请勿据此判断 Token 是否可信。
          </p>
        </section>
      </div>
    </div>
  )
}
