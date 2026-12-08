import { useState } from 'react'
import { jsonToYaml, yamlToJson } from '../lib/yamlJson'
import './tool.css'

const SAMPLE_JSON = `{
  "name": "ToolHub",
  "tags": ["local", "devtools"],
  "meta": {
    "version": 1,
    "enabled": true
  }
}`

export function YamlJsonPage() {
  const [jsonText, setJsonText] = useState(SAMPLE_JSON)
  const [yamlText, setYamlText] = useState(() => {
    try {
      return jsonToYaml(SAMPLE_JSON)
    } catch {
      return ''
    }
  })
  const [error, setError] = useState('')

  const toYaml = () => {
    try {
      setYamlText(jsonToYaml(jsonText))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '转换失败')
    }
  }

  const toJson = () => {
    try {
      setJsonText(yamlToJson(yamlText, true))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '转换失败')
    }
  }

  const compressJson = () => {
    try {
      setJsonText(JSON.stringify(JSON.parse(jsonText)))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '压缩失败')
    }
  }

  const prettyJson = () => {
    try {
      setJsonText(JSON.stringify(JSON.parse(jsonText), null, 2))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '格式化失败')
    }
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>YAML ↔ JSON</h1>
        <p>本地互转。YAML 使用 JSON Schema 子集解析，避免任意类型带来的歧义。</p>
      </header>

      {error && (
        <p className="hint" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}

      <div className="tool-grid" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
        <section className="panel" style={{ margin: 0 }}>
          <div className="panel-head">
            <h2>JSON</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={prettyJson}>
                格式化
              </button>
              <button type="button" className="btn ghost" onClick={compressJson}>
                压缩
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void navigator.clipboard.writeText(jsonText)}
                disabled={!jsonText}
              >
                复制
              </button>
            </div>
          </div>
          <textarea
            className="code-area"
            rows={18}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
          />
        </section>

        <div
          style={{
            display: 'grid',
            gap: '0.5rem',
            alignContent: 'center',
            justifyItems: 'center',
          }}
        >
          <button type="button" className="btn primary" onClick={toYaml}>
            → YAML
          </button>
          <button type="button" className="btn ghost" onClick={toJson}>
            ← JSON
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setJsonText(SAMPLE_JSON)
              try {
                setYamlText(jsonToYaml(SAMPLE_JSON))
                setError('')
              } catch (e) {
                setError(e instanceof Error ? e.message : '示例加载失败')
              }
            }}
          >
            示例
          </button>
        </div>

        <section className="panel" style={{ margin: 0 }}>
          <div className="panel-head">
            <h2>YAML</h2>
            <button
              type="button"
              className="btn ghost"
              onClick={() => void navigator.clipboard.writeText(yamlText)}
              disabled={!yamlText}
            >
              复制
            </button>
          </div>
          <textarea
            className="code-area"
            rows={18}
            value={yamlText}
            onChange={(e) => setYamlText(e.target.value)}
            spellCheck={false}
          />
        </section>
      </div>
    </div>
  )
}
