import { useEffect, useState } from 'react'
import { HASH_ALGOS, type HashAlgo, type HashResult, hashAll, hashBytes } from '../lib/hash'
import './tool.css'

type Tab = 'text' | 'file'

export function HashPage() {
  const [tab, setTab] = useState<Tab>('text')
  const [text, setText] = useState('Hello, ToolHub!')
  const [fileName, setFileName] = useState('')
  const [results, setResults] = useState<HashResult[]>([])
  const [error, setError] = useState('')
  const [encoding, setEncoding] = useState<'hex' | 'base64'>('hex')
  const [selected, setSelected] = useState<HashAlgo[]>([...HASH_ALGOS])

  useEffect(() => {
    if (tab !== 'text') return
    let cancelled = false
    void (async () => {
      try {
        const list = await hashAll(text, selected.length ? selected : HASH_ALGOS)
        if (!cancelled) {
          setResults(list)
          setError('')
        }
      } catch (e) {
        if (!cancelled) {
          setResults([])
          setError(e instanceof Error ? e.message : '哈希失败')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [text, selected, tab])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setFileName(file.name)
    setTab('file')
    try {
      const buf = await file.arrayBuffer()
      const list = await Promise.all(
        (selected.length ? selected : HASH_ALGOS).map((a) => hashBytes(buf, a)),
      )
      setResults(list)
      setError('')
    } catch (e) {
      setResults([])
      setError(e instanceof Error ? e.message : '读取或哈希失败')
    }
  }

  const toggleAlgo = (algo: HashAlgo) => {
    setSelected((prev) =>
      prev.includes(algo) ? prev.filter((a) => a !== algo) : [...prev, algo],
    )
  }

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
            <h1>Hash 摘要</h1>
            <p>MD5 / SHA-1 / SHA-256 / SHA-384 / SHA-512。文本即时计算，文件本地摘要。</p>
          </div>
          <div className="segment" role="tablist">
            <button
              type="button"
              className={tab === 'text' ? 'segment-item active' : 'segment-item'}
              onClick={() => setTab('text')}
            >
              文本
            </button>
            <button
              type="button"
              className={tab === 'file' ? 'segment-item active' : 'segment-item'}
              onClick={() => setTab('file')}
            >
              文件
            </button>
          </div>
        </div>
      </header>

      <div className="tool-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>{tab === 'text' ? '输入文本' : '选择文件'}</h2>
            <div className="segment" role="group" aria-label="输出编码">
              <button
                type="button"
                className={encoding === 'hex' ? 'segment-item active' : 'segment-item'}
                onClick={() => setEncoding('hex')}
              >
                Hex
              </button>
              <button
                type="button"
                className={encoding === 'base64' ? 'segment-item active' : 'segment-item'}
                onClick={() => setEncoding('base64')}
              >
                Base64
              </button>
            </div>
          </div>
          {tab === 'text' ? (
            <textarea
              className="code-area"
              rows={12}
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              placeholder="输入要计算摘要的文本…"
            />
          ) : (
            <div className="field">
              <span>{fileName || '尚未选择文件'}</span>
              <input
                type="file"
                onChange={(e) => {
                  void onFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <p className="hint">文件不会上传，仅在浏览器内计算摘要。</p>
            </div>
          )}
          <div className="field" style={{ marginTop: '0.85rem' }}>
            <span>算法</span>
            <div className="preset-row">
              {HASH_ALGOS.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={selected.includes(a) ? 'btn soft' : 'btn ghost'}
                  onClick={() => toggleAlgo(a)}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          {error && (
            <p className="hint" style={{ color: 'var(--danger)' }}>
              {error}
            </p>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>结果</h2>
          </div>
          {results.length === 0 ? (
            <p className="muted">等待计算…</p>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 'none' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>算法</th>
                    <th>摘要</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => {
                    const value = encoding === 'hex' ? r.hex : r.base64
                    return (
                      <tr key={r.algo}>
                        <td>{r.algo}</td>
                        <td className="mono" style={{ wordBreak: 'break-all', whiteSpace: 'normal' }}>
                          {value}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn ghost"
                            onClick={() => void navigator.clipboard.writeText(value)}
                          >
                            复制
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
