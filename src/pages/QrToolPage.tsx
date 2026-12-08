import { useEffect, useMemo, useRef, useState } from 'react'
import type { ClipboardEvent } from 'react'
import JSZip from 'jszip'
import jsQR from 'jsqr'
import QRCodeStyling from 'qr-code-styling'
import { downloadBlob, downloadCsv, stamp } from '../lib/export'
import { isDesktop } from '../lib/platform'
import {
  CORNER_DOT_TYPES,
  CORNER_SQUARE_TYPES,
  DEFAULT_BEAUTIFY,
  DOT_TYPES,
  STYLE_PRESETS,
  buildStylingOptions,
  dataUrlToBlob,
  fileToImageData,
  safeFilename,
  urlToImageData,
  type BeautifyOptions,
} from '../lib/qr'
import { ColorField } from '../components/ColorField'
import './tool.css'
import './QrToolPage.css'

type Tab = 'beautify' | 'batch' | 'decode'

interface DecodeRow {
  name: string
  text: string
  ok: boolean
  error?: string
}

export function QrToolPage() {
  const [tab, setTab] = useState<Tab>('beautify')
  const [text, setText] = useState('https://example.com')
  const [batchText, setBatchText] = useState(
    'https://example.com\nhttps://toolhub.local/json\nHello ToolHub',
  )
  const [options, setOptions] = useState<BeautifyOptions>(
    () => STYLE_PRESETS.find((p) => p.id === 'soft')?.options ?? DEFAULT_BEAUTIFY,
  )
  const [activePreset, setActivePreset] = useState<string | null>('soft')
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [batchItems, setBatchItems] = useState<{ text: string; url: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const previewRef = useRef<HTMLDivElement>(null)
  const qrRef = useRef<QRCodeStyling | null>(null)

  const [decodeRows, setDecodeRows] = useState<DecodeRow[]>([])
  const [imageUrl, setImageUrl] = useState('')
  const [cameraOn, setCameraOn] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const cameraTimer = useRef<number | null>(null)

  const patch = (partial: Partial<BeautifyOptions>) => {
    setActivePreset(null)
    setOptions((prev) => ({ ...prev, ...partial }))
  }

  const applyPreset = (id: string) => {
    const preset = STYLE_PRESETS.find((p) => p.id === id)
    if (!preset) return
    setActivePreset(id)
    setOptions({ ...preset.options, size: options.size, margin: options.margin })
  }

  const stylingOptions = useMemo(
    () => buildStylingOptions(text.trim() || ' ', options, logoDataUrl),
    [text, options, logoDataUrl],
  )

  useEffect(() => {
    if (tab !== 'beautify') return
    if (!previewRef.current) return
    if (!qrRef.current) {
      qrRef.current = new QRCodeStyling(stylingOptions)
      previewRef.current.innerHTML = ''
      qrRef.current.append(previewRef.current)
    } else {
      qrRef.current.update(stylingOptions)
    }
  }, [tab, stylingOptions])

  useEffect(() => {
    return () => stopCamera()
  }, [])

  const onLogoFile = (file: File | null) => {
    if (!file) {
      setLogoDataUrl(null)
      return
    }
    if (!file.type.startsWith('image/')) {
      setError('请选择图片作为 Logo')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setLogoDataUrl(String(reader.result))
    reader.readAsDataURL(file)
  }

  const downloadCurrent = async (ext: 'png' | 'svg' | 'jpeg' = 'png') => {
    if (!qrRef.current) return
    if (!isDesktop()) {
      await qrRef.current.download({ name: `qrcode-${stamp()}`, extension: ext })
      return
    }
    const raw = await qrRef.current.getRawData(ext)
    if (!(raw instanceof Blob)) return
    await downloadBlob(`qrcode-${stamp()}.${ext}`, raw)
  }

  const renderOneDataUrl = async (content: string) => {
    const qr = new QRCodeStyling(buildStylingOptions(content, options, logoDataUrl))
    const raw = await qr.getRawData('png')
    if (!raw) throw new Error('生成失败')
    const blob = new Blob([raw as BlobPart], { type: 'image/png' })
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('读取失败'))
      reader.readAsDataURL(blob)
    })
  }

  const generateBatch = async () => {
    const lines = batchText
      .split(/\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (!lines.length) {
      setError('请输入至少一行内容')
      return
    }
    setBusy(true)
    setError('')
    try {
      const items: { text: string; url: string }[] = []
      for (const line of lines) {
        items.push({ text: line, url: await renderOneDataUrl(line) })
      }
      setBatchItems(items)
    } catch (e) {
      setError(e instanceof Error ? e.message : '批量生成失败')
    } finally {
      setBusy(false)
    }
  }

  const downloadZip = async () => {
    if (!batchItems.length) return
    setBusy(true)
    try {
      const zip = new JSZip()
      batchItems.forEach((item, i) => {
        zip.file(safeFilename(item.text, i), dataUrlToBlob(item.url))
      })
      const blob = await zip.generateAsync({ type: 'blob' })
      await downloadBlob(`qrcodes-${stamp()}.zip`, blob)
    } finally {
      setBusy(false)
    }
  }

  const decodeImageData = (imageData: ImageData, name: string): DecodeRow => {
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    })
    if (!code?.data) {
      return { name, text: '', ok: false, error: '未识别到二维码' }
    }
    return { name, text: code.data, ok: true }
  }

  const decodeFiles = async (files: FileList | File[]) => {
    const list = Array.from(files)
    if (!list.length) return
    setBusy(true)
    setError('')
    try {
      const rows: DecodeRow[] = []
      for (const file of list) {
        try {
          const imageData = await fileToImageData(file)
          rows.push(decodeImageData(imageData, file.name))
        } catch (e) {
          rows.push({
            name: file.name,
            text: '',
            ok: false,
            error: e instanceof Error ? e.message : '解码失败',
          })
        }
      }
      setDecodeRows((prev) => [...rows, ...prev])
    } finally {
      setBusy(false)
    }
  }

  const decodeFromUrl = async () => {
    if (!imageUrl.trim()) return
    setBusy(true)
    setError('')
    try {
      const imageData = await urlToImageData(imageUrl.trim())
      setDecodeRows((prev) => [decodeImageData(imageData, imageUrl.trim()), ...prev])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'URL 解码失败（可能被跨域限制）')
    } finally {
      setBusy(false)
    }
  }

  const stopCamera = () => {
    if (cameraTimer.current) {
      window.clearInterval(cameraTimer.current)
      cameraTimer.current = null
    }
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCameraOn(false)
  }

  const startCamera = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      setCameraOn(true)
      await new Promise((r) => setTimeout(r, 50))
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      cameraTimer.current = window.setInterval(() => {
        const video = videoRef.current
        if (!video || video.readyState < 2) return
        const canvas = document.createElement('canvas')
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(video, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        })
        if (code?.data) {
          setDecodeRows((prev) => {
            if (prev[0]?.text === code.data) return prev
            return [
              { name: `摄像头 ${new Date().toLocaleTimeString()}`, text: code.data, ok: true },
              ...prev,
            ]
          })
        }
      }, 700)
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法打开摄像头')
      stopCamera()
    }
  }

  const onPasteDecode = async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items
    if (!items) return
    const files: File[] = []
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) files.push(file)
      }
    }
    if (files.length) {
      e.preventDefault()
      await decodeFiles(files)
    }
  }

  const exportDecodeCsv = () => {
    if (!decodeRows.length) return
    downloadCsv(`qr-decode-${stamp()}.csv`, [
      ['来源', '结果', '内容', '说明'],
      ...decodeRows.map((r) => [r.name, r.ok ? '成功' : '失败', r.text, r.error ?? '']),
    ])
  }

  return (
    <div className="tool-page qr-page" onPaste={(e) => void onPasteDecode(e)}>
      <header className="tool-hero">
        <h1>二维码美化 / 解码</h1>
        <p>
          参考草料风格：码点/码眼样式、Logo、颜色美化；支持图片/粘贴/URL/摄像头解码与批量导出。
        </p>
      </header>

      <div className="preset-row">
        <button
          type="button"
          className={tab === 'beautify' ? 'btn soft' : 'btn ghost'}
          onClick={() => setTab('beautify')}
        >
          美化生成
        </button>
        <button
          type="button"
          className={tab === 'batch' ? 'btn soft' : 'btn ghost'}
          onClick={() => setTab('batch')}
        >
          批量生成
        </button>
        <button
          type="button"
          className={tab === 'decode' ? 'btn soft' : 'btn ghost'}
          onClick={() => {
            setTab('decode')
            stopCamera()
          }}
        >
          解码
        </button>
      </div>

      {error && <p className="tag bad">{error}</p>}

      {tab !== 'decode' && (
        <div className="tool-grid">
          <section className="panel">
            <div className="panel-head">
              <h2>{tab === 'beautify' ? '内容与美化' : '批量内容与美化'}</h2>
            </div>

            {tab === 'beautify' ? (
              <label className="field">
                <span>文本 / URL</span>
                <textarea
                  className="code-area"
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </label>
            ) : (
              <label className="field">
                <span>每行一条</span>
                <textarea
                  className="code-area"
                  rows={7}
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                />
              </label>
            )}

            <label className="field">
              <span>底部文字</span>
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="例如：扫码访问官网"
              />
            </label>

            <div className="field">
              <span>美化预设</span>
              <div className="qr-presets">
                {STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={
                      activePreset === preset.id ? 'qr-preset-card active' : 'qr-preset-card'
                    }
                    onClick={() => applyPreset(preset.id)}
                  >
                    <span
                      className="qr-preset-preview"
                      style={{
                        background: `linear-gradient(135deg, ${preset.options.dark} 48%, ${preset.options.light} 52%)`,
                      }}
                    />
                    <strong>{preset.name}</strong>
                    <em>{preset.desc}</em>
                  </button>
                ))}
              </div>
            </div>

            <div className="qr-style-grid">
              <label className="field">
                <span>码点样式</span>
                <select
                  value={options.dotType}
                  onChange={(e) => patch({ dotType: e.target.value as BeautifyOptions['dotType'] })}
                >
                  {DOT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>码眼外框</span>
                <select
                  value={options.cornerSquareType}
                  onChange={(e) =>
                    patch({
                      cornerSquareType: e.target.value as BeautifyOptions['cornerSquareType'],
                    })
                  }
                >
                  {CORNER_SQUARE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>码眼圆心</span>
                <select
                  value={options.cornerDotType}
                  onChange={(e) =>
                    patch({ cornerDotType: e.target.value as BeautifyOptions['cornerDotType'] })
                  }
                >
                  {CORNER_DOT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>容错率</span>
                <select
                  value={options.errorLevel}
                  onChange={(e) =>
                    patch({ errorLevel: e.target.value as BeautifyOptions['errorLevel'] })
                  }
                >
                  <option value="L">L（7%）</option>
                  <option value="M">M（15%）</option>
                  <option value="Q">Q（25%）</option>
                  <option value="H">H（30%）</option>
                </select>
              </label>
            </div>

            <div className="qr-color-row">
              <ColorField
                label="前景色（码点）"
                value={options.dark}
                onChange={(hex) => patch({ dark: hex })}
              />
              <ColorField
                label="背景色"
                value={options.light}
                onChange={(hex) => patch({ light: hex })}
              />
            </div>

            <div className="color-combo-preview" aria-hidden>
              <span>效果预览</span>
              <div
                className="color-combo-box"
                style={{ background: options.light, borderColor: options.dark }}
              >
                <i style={{ background: options.dark }} />
                <i style={{ background: options.dark }} />
                <i style={{ background: options.dark }} />
              </div>
              <code>
                {options.dark} / {options.light}
              </code>
            </div>

            <div className="qr-style-grid">
              <label className="field inline">
                <span>尺寸</span>
                <div className="ymd">
                  <input
                    type="number"
                    min={160}
                    max={1024}
                    step={8}
                    value={options.size}
                    onChange={(e) => patch({ size: Number(e.target.value) })}
                  />
                  <em>px</em>
                </div>
              </label>
              <label className="field inline">
                <span>边距</span>
                <div className="ymd">
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={options.margin}
                    onChange={(e) => patch({ margin: Number(e.target.value) })}
                  />
                </div>
              </label>
            </div>

            <label className="field">
              <span>中心 Logo</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onLogoFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {logoDataUrl && (
              <div className="logo-chip">
                <img src={logoDataUrl} alt="logo" />
                <button type="button" className="btn ghost" onClick={() => setLogoDataUrl(null)}>
                  移除 Logo
                </button>
              </div>
            )}

            {tab === 'batch' && (
              <button
                type="button"
                className="btn primary"
                style={{ marginTop: '0.5rem' }}
                disabled={busy}
                onClick={() => void generateBatch()}
              >
                {busy ? '生成中…' : '批量生成'}
              </button>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>{tab === 'beautify' ? '预览' : `批量结果（${batchItems.length}）`}</h2>
              {tab === 'beautify' ? (
                <div className="preset-row">
                  <button type="button" className="btn ghost" onClick={() => void downloadCurrent('svg')}>
                    SVG
                  </button>
                  <button type="button" className="btn primary" onClick={() => void downloadCurrent('png')}>
                    下载 PNG
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn primary"
                  disabled={!batchItems.length || busy}
                  onClick={() => void downloadZip()}
                >
                  下载 ZIP
                </button>
              )}
            </div>

            {tab === 'beautify' ? (
              <div className="qr-preview-wrap">
                <div className="qr-preview" ref={previewRef} />
                {caption && <p className="qr-caption">{caption}</p>}
              </div>
            ) : batchItems.length ? (
              <div className="qr-batch-grid">
                {batchItems.map((item, i) => (
                  <figure key={item.text + i} className="qr-batch-item">
                    <img src={item.url} alt={item.text} />
                    <figcaption title={item.text}>{item.text}</figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="muted">填写多行后点击「批量生成」</p>
            )}
          </section>
        </div>
      )}

      {tab === 'decode' && (
        <div className="tool-grid">
          <section className="panel">
            <div className="panel-head">
              <h2>图片解码</h2>
            </div>
            <div
              className="qr-dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                if (e.dataTransfer.files?.length) void decodeFiles(e.dataTransfer.files)
              }}
            >
              <p>拖拽图片到此处，或点击上传；也支持 Ctrl+V 粘贴截图</p>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  if (e.target.files?.length) void decodeFiles(e.target.files)
                }}
              />
            </div>
            <label className="field" style={{ marginTop: '0.85rem' }}>
              <span>图片 URL 解码</span>
              <div className="ymd" style={{ width: '100%' }}>
                <input
                  style={{ flex: 1, width: '100%', minWidth: 0 }}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/qr.png"
                />
                <button type="button" className="btn soft" onClick={() => void decodeFromUrl()}>
                  解码
                </button>
              </div>
            </label>
            <div className="preset-row" style={{ marginTop: '0.75rem' }}>
              {!cameraOn ? (
                <button type="button" className="btn primary" onClick={() => void startCamera()}>
                  打开摄像头解码
                </button>
              ) : (
                <button type="button" className="btn ghost" onClick={stopCamera}>
                  关闭摄像头
                </button>
              )}
            </div>
            {cameraOn && (
              <div className="qr-camera">
                <video ref={videoRef} muted playsInline />
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>解码结果（{decodeRows.length}）</h2>
              <div className="preset-row">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setDecodeRows([])}
                  disabled={!decodeRows.length}
                >
                  清空
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={exportDecodeCsv}
                  disabled={!decodeRows.length}
                >
                  导出 CSV
                </button>
              </div>
            </div>
            {decodeRows.length === 0 ? (
              <p className="muted">上传 / 粘贴 / 摄像头扫描后显示结果</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>来源</th>
                      <th>结果</th>
                      <th>内容</th>
                    </tr>
                  </thead>
                  <tbody>
                    {decodeRows.map((r, i) => (
                      <tr key={r.name + i}>
                        <td>{r.name}</td>
                        <td>
                          <span className={r.ok ? 'tag ok' : 'tag bad'}>
                            {r.ok ? '成功' : '失败'}
                          </span>
                        </td>
                        <td>
                          {r.ok ? (
                            <button
                              type="button"
                              className="result-item"
                              onClick={() => navigator.clipboard.writeText(r.text)}
                              title="点击复制"
                            >
                              {r.text}
                            </button>
                          ) : (
                            <span className="muted">{r.error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
