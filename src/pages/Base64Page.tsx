import { useMemo, useRef, useState } from 'react'
import {
  decodeBytes,
  decodeText,
  encodeText,
  fileToBase64,
  formatBytes,
  guessExt,
  stripDataUrl,
  toDataUrl,
  downloadBytes,
} from '../lib/base64'
import { stamp } from '../lib/export'
import './tool.css'
import './Base64Page.css'

type Tab = 'text' | 'image' | 'file'

export function Base64Page() {
  const [tab, setTab] = useState<Tab>('text')

  return (
    <div className="tool-page b64-page">
      <header className="tool-hero b64-hero">
        <div>
          <h1>Base64 互转</h1>
          <p>字符串 / 图片 / 任意文件 ↔ Base64，浏览器本地处理。</p>
        </div>
        <div className="b64-tabs" role="tablist" aria-label="互转类型">
          {(
            [
              ['text', '字符串'],
              ['image', '图片'],
              ['file', '文件'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'b64-tab active' : 'b64-tab'}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="b64-body">
        {tab === 'text' && <TextPanel />}
        {tab === 'image' && <ImagePanel />}
        {tab === 'file' && <FilePanel />}
      </div>
    </div>
  )
}

function TextPanel() {
  const [plain, setPlain] = useState('Hello, ToolHub! 你好')
  const [b64, setB64] = useState(() => encodeText('Hello, ToolHub! 你好'))
  const [error, setError] = useState('')
  const [urlSafe, setUrlSafe] = useState(false)

  const toB64 = () => {
    try {
      let out = encodeText(plain)
      if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      setB64(out)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '编码失败')
    }
  }

  const toPlain = () => {
    try {
      let raw = b64.trim()
      if (urlSafe) {
        raw = raw.replace(/-/g, '+').replace(/_/g, '/')
        while (raw.length % 4) raw += '='
      }
      setPlain(decodeText(raw))
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '解码失败')
    }
  }

  return (
    <section className="panel b64-panel">
      <div className="panel-head">
        <h2>字符串 ↔ Base64</h2>
        <label className="b64-check">
          <input
            type="checkbox"
            checked={urlSafe}
            onChange={(e) => setUrlSafe(e.target.checked)}
          />
          URL Safe
        </label>
      </div>
      {error && <p className="b64-error">{error}</p>}
      <div className="b64-split">
        <div className="b64-col">
          <div className="b64-col-head">
            <span>原文</span>
            <span className="hint">{plain.length} 字符</span>
          </div>
          <textarea
            className="b64-area"
            value={plain}
            onChange={(e) => setPlain(e.target.value)}
            spellCheck={false}
            placeholder="输入或粘贴文本"
          />
        </div>
        <div className="b64-actions">
          <button type="button" className="btn primary" onClick={toB64}>
            编码 →
          </button>
          <button type="button" className="btn soft" onClick={toPlain}>
            ← 解码
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => void navigator.clipboard.writeText(b64)}
          >
            复制 Base64
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => void navigator.clipboard.writeText(plain)}
          >
            复制原文
          </button>
        </div>
        <div className="b64-col">
          <div className="b64-col-head">
            <span>Base64</span>
            <span className="hint">{b64.length} 字符</span>
          </div>
          <textarea
            className="b64-area"
            value={b64}
            onChange={(e) => setB64(e.target.value)}
            spellCheck={false}
            placeholder="Base64 结果"
          />
        </div>
      </div>
    </section>
  )
}

function ImagePanel() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [b64, setB64] = useState('')
  const [withPrefix, setWithPrefix] = useState(true)
  const [mime, setMime] = useState('image/png')
  const [name, setName] = useState('')
  const [size, setSize] = useState(0)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const previewUrl = useMemo(() => {
    if (!b64.trim()) return ''
    try {
      const { mime: m, data } = stripDataUrl(b64)
      if (!data) return ''
      return toDataUrl(m || mime || 'image/png', data)
    } catch {
      return ''
    }
  }, [b64, mime])

  const onFile = async (file: File | null) => {
    if (!file) return
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(file.name)) {
      setError('请选择图片文件')
      return
    }
    try {
      const res = await fileToBase64(file)
      setMime(res.mime)
      setName(res.name)
      setSize(res.size)
      setB64(withPrefix ? res.dataUrl : res.base64)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败')
    }
  }

  const downloadImage = () => {
    try {
      const bytes = decodeBytes(b64)
      const { mime: m } = stripDataUrl(b64)
      const ext = guessExt(m || mime)
      downloadBytes(name || `image-${stamp()}.${ext}`, bytes, m || mime)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '下载失败')
    }
  }

  return (
    <section className="panel b64-panel">
      <div className="panel-head">
        <h2>图片 ↔ Base64</h2>
        <div className="b64-head-actions">
          <label className="b64-check">
            <input
              type="checkbox"
              checked={withPrefix}
              onChange={(e) => {
                const next = e.target.checked
                setWithPrefix(next)
                if (!b64.trim()) return
                const { mime: m, data } = stripDataUrl(b64)
                setB64(next ? toDataUrl(m || mime, data) : data)
              }}
            />
            Data URL 前缀
          </label>
          <button type="button" className="btn soft" onClick={() => inputRef.current?.click()}>
            选择图片
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={!b64}
            onClick={() => void navigator.clipboard.writeText(b64)}
          >
            复制
          </button>
          <button type="button" className="btn ghost" disabled={!b64} onClick={downloadImage}>
            下载图片
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setB64('')
              setName('')
              setSize(0)
              setError('')
            }}
          >
            清空
          </button>
        </div>
      </div>
      {error && <p className="b64-error">{error}</p>}
      {(name || size > 0) && (
        <div className="b64-meta">
          {name && <span className="b64-chip">{name}</span>}
          {size > 0 && <span className="b64-chip">{formatBytes(size)}</span>}
          <span className="b64-chip">{mime}</span>
        </div>
      )}
      <div className="b64-image-grid">
        <div className="b64-col">
          <div className="b64-col-head">
            <span>图片预览</span>
            <span className="hint">点击 / 拖入上传</span>
          </div>
          <div
            className={dragging ? 'b64-drop dragging' : 'b64-drop'}
            onClick={() => inputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              void onFile(e.dataTransfer.files?.[0] ?? null)
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
            />
            {previewUrl ? (
              <img src={previewUrl} alt="预览" className="b64-preview" />
            ) : (
              <div className="b64-drop-hint">
                <strong>{dragging ? '松开以上传' : '点击或拖入图片'}</strong>
                <span>支持 PNG / JPG / WebP / GIF / SVG</span>
              </div>
            )}
          </div>
        </div>
        <div className="b64-col">
          <div className="b64-col-head">
            <span>Base64 / Data URL</span>
            <span className="hint">{b64.length} 字符</span>
          </div>
          <textarea
            className="b64-area fill"
            value={b64}
            onChange={(e) => {
              setB64(e.target.value)
              const { mime: m } = stripDataUrl(e.target.value)
              if (m) setMime(m)
            }}
            spellCheck={false}
            placeholder="粘贴图片 Base64 或 data:image/...;base64,..."
          />
        </div>
      </div>
    </section>
  )
}

function FilePanel() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [b64, setB64] = useState('')
  const [withPrefix, setWithPrefix] = useState(false)
  const [mime, setMime] = useState('application/octet-stream')
  const [name, setName] = useState('')
  const [size, setSize] = useState(0)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const onFile = async (file: File | null) => {
    if (!file) return
    try {
      const res = await fileToBase64(file)
      setMime(res.mime)
      setName(res.name)
      setSize(res.size)
      setB64(withPrefix ? res.dataUrl : res.base64)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败')
    }
  }

  const downloadFile = () => {
    try {
      const bytes = decodeBytes(b64)
      const { mime: m } = stripDataUrl(b64)
      const useMime = m || mime
      const ext = guessExt(useMime)
      downloadBytes(name || `file-${stamp()}.${ext}`, bytes, useMime)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : '下载失败')
    }
  }

  return (
    <section className="panel b64-panel">
      <div className="panel-head">
        <h2>文件 ↔ Base64</h2>
        <div className="b64-head-actions">
          <label className="b64-check">
            <input
              type="checkbox"
              checked={withPrefix}
              onChange={(e) => {
                const next = e.target.checked
                setWithPrefix(next)
                if (!b64.trim()) return
                const { mime: m, data } = stripDataUrl(b64)
                setB64(next ? toDataUrl(m || mime, data) : data)
              }}
            />
            Data URL 前缀
          </label>
          <button type="button" className="btn soft" onClick={() => inputRef.current?.click()}>
            选择文件
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={!b64}
            onClick={() => void navigator.clipboard.writeText(b64)}
          >
            复制
          </button>
          <button type="button" className="btn primary" disabled={!b64} onClick={downloadFile}>
            下载为文件
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setB64('')
              setName('')
              setSize(0)
              setError('')
            }}
          >
            清空
          </button>
        </div>
      </div>
      {error && <p className="b64-error">{error}</p>}
      <div className="b64-file-grid">
        <div className="b64-col">
          <div className="b64-col-head">
            <span>文件</span>
            <span className="hint">点击 / 拖入上传</span>
          </div>
          <div
            className={dragging ? 'b64-drop dragging' : 'b64-drop'}
            onClick={() => inputRef.current?.click()}
            onDragEnter={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              void onFile(e.dataTransfer.files?.[0] ?? null)
            }}
          >
            <input
              ref={inputRef}
              type="file"
              hidden
              onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
            />
            <div className="b64-drop-hint">
              <strong>{dragging ? '松开以上传' : name || '点击或拖入任意文件'}</strong>
              <span>
                {size > 0 ? `${formatBytes(size)} · ${mime}` : '编码后可复制 Base64 或反向下载'}
              </span>
            </div>
          </div>
          <label className="field">
            <span>文件名</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="example.bin" />
          </label>
          <label className="field">
            <span>MIME</span>
            <input
              value={mime}
              onChange={(e) => setMime(e.target.value)}
              placeholder="application/octet-stream"
            />
          </label>
        </div>
        <div className="b64-col">
          <div className="b64-col-head">
            <span>Base64</span>
            <span className="hint">{b64.length} 字符</span>
          </div>
          <textarea
            className="b64-area fill"
            value={b64}
            onChange={(e) => {
              setB64(e.target.value)
              const { mime: m } = stripDataUrl(e.target.value)
              if (m) setMime(m)
            }}
            spellCheck={false}
            placeholder="粘贴文件 Base64，可带 data:...;base64, 前缀"
          />
        </div>
      </div>
    </section>
  )
}
