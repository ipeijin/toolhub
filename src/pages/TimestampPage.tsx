import { useEffect, useMemo, useState } from 'react'
import {
  TIMEZONES,
  type TimestampUnit,
  type TimezoneId,
  formatInZone,
  formatIso,
  nowParts,
  parseTimestampInput,
  parseWallTime,
  relativeFromNow,
  toUnix,
} from '../lib/timestamp'
import './tool.css'

export function TimestampPage() {
  const [tz, setTz] = useState<TimezoneId>('Asia/Shanghai')
  const [now, setNow] = useState(() => nowParts('Asia/Shanghai'))
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)))
  const [unit, setUnit] = useState<TimestampUnit>('s')
  const [wall, setWall] = useState(() => formatInZone(Date.now(), 'Asia/Shanghai').slice(0, 19).replace(' ', 'T'))

  useEffect(() => {
    const id = window.setInterval(() => setNow(nowParts(tz)), 250)
    return () => window.clearInterval(id)
  }, [tz])

  const parsed = useMemo(() => parseTimestampInput(tsInput), [tsInput])

  const fromTs = useMemo(() => {
    if (!parsed) return null
    const ms = unit === 's' ? Math.round(Number(tsInput.trim()) * 1000) : Math.round(Number(tsInput.trim()))
    if (!Number.isFinite(ms)) return null
    return {
      ms,
      sec: toUnix(ms, 's'),
      msExact: toUnix(ms, 'ms'),
      iso: formatIso(ms),
      wall: formatInZone(ms, tz),
      relative: relativeFromNow(ms),
    }
  }, [parsed, tsInput, unit, tz])

  const fromWall = useMemo(() => {
    const ms = parseWallTime(wall, tz)
    if (ms == null) return null
    return {
      ms,
      sec: toUnix(ms, 's'),
      msExact: toUnix(ms, 'ms'),
      iso: formatIso(ms),
      wall: formatInZone(ms, tz),
      relative: relativeFromNow(ms),
    }
  }, [wall, tz])

  const applyDetectedUnit = () => {
    if (!parsed) return
    setUnit(parsed.unit)
  }

  const useNowAsTs = () => {
    const ms = Date.now()
    setTsInput(unit === 's' ? String(Math.floor(ms / 1000)) : String(ms))
  }

  const useNowAsWall = () => {
    setWall(formatInZone(Date.now(), tz).slice(0, 19).replace(' ', 'T'))
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>时间戳 / 时区</h1>
        <p>Unix 秒 / 毫秒与日期互转，支持多时区墙钟时间。数据不出浏览器。</p>
      </header>

      <div className="tool-grid">
        <section className="panel span-2">
          <div className="panel-head">
            <h2>当前时间</h2>
            <label className="field" style={{ margin: 0, minWidth: 220 }}>
              <span className="hint">显示时区</span>
              <select value={tz} onChange={(e) => setTz(e.target.value as TimezoneId)}>
                {TIMEZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="quick-result">
            <p>
              <strong className="mono">{now.wall}</strong>
            </p>
            <p className="meta">
              秒 <span className="mono">{now.sec}</span>
              {' · '}
              毫秒 <span className="mono">{now.ms}</span>
              {' · '}
              ISO <span className="mono">{now.iso}</span>
            </p>
            <div className="preset-row" style={{ marginTop: '0.35rem' }}>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void navigator.clipboard.writeText(String(now.sec))}
              >
                复制秒
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void navigator.clipboard.writeText(String(now.ms))}
              >
                复制毫秒
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void navigator.clipboard.writeText(now.iso)}
              >
                复制 ISO
              </button>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>时间戳 → 日期</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={useNowAsTs}>
                填入当前
              </button>
              <button type="button" className="btn ghost" onClick={applyDetectedUnit} disabled={!parsed}>
                自动识别单位
              </button>
            </div>
          </div>
          <label className="field">
            <span>Unix 时间戳</span>
            <input
              value={tsInput}
              onChange={(e) => setTsInput(e.target.value)}
              placeholder="1710000000 或 1710000000000"
              className="mono"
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
          <div className="field">
            <span>单位</span>
            <div className="segment" role="group" aria-label="时间戳单位">
              <button
                type="button"
                className={unit === 's' ? 'segment-item active' : 'segment-item'}
                onClick={() => setUnit('s')}
              >
                秒
              </button>
              <button
                type="button"
                className={unit === 'ms' ? 'segment-item active' : 'segment-item'}
                onClick={() => setUnit('ms')}
              >
                毫秒
              </button>
            </div>
          </div>
          {!parsed ? (
            <p className="muted">输入数字时间戳</p>
          ) : fromTs ? (
            <div className="quick-result">
              <p>
                墙钟：<strong className="mono">{fromTs.wall}</strong>
              </p>
              <p className="meta">ISO {fromTs.iso}</p>
              <p className="meta">
                秒 {fromTs.sec} · 毫秒 {fromTs.msExact} · {fromTs.relative}
              </p>
            </div>
          ) : (
            <p className="hint" style={{ color: 'var(--danger)' }}>
              无效时间戳
            </p>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>日期 → 时间戳</h2>
            <button type="button" className="btn ghost" onClick={useNowAsWall}>
              填入当前
            </button>
          </div>
          <label className="field">
            <span>墙钟时间（按上方所选时区解读）</span>
            <input
              type="datetime-local"
              step="1"
              value={wall.length >= 16 ? wall.slice(0, 19) : wall}
              onChange={(e) => setWall(e.target.value)}
              style={{
                border: '1px solid var(--line)',
                background: 'var(--bg)',
                color: 'var(--text)',
                borderRadius: 10,
                padding: '0.55rem 0.7rem',
                width: '100%',
              }}
            />
          </label>
          <label className="field">
            <span>或手动输入 YYYY-MM-DDTHH:mm:ss</span>
            <input
              value={wall}
              onChange={(e) => setWall(e.target.value)}
              placeholder="2026-07-16T10:30:00"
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
          {!fromWall ? (
            <p className="hint" style={{ color: 'var(--danger)' }}>
              无法解析该时间
            </p>
          ) : (
            <div className="quick-result">
              <p>
                秒：<strong className="mono">{fromWall.sec}</strong>
              </p>
              <p>
                毫秒：<strong className="mono">{fromWall.msExact}</strong>
              </p>
              <p className="meta">
                ISO {fromWall.iso} · {fromWall.relative}
              </p>
              <div className="preset-row">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => void navigator.clipboard.writeText(String(fromWall.sec))}
                >
                  复制秒
                </button>
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => void navigator.clipboard.writeText(String(fromWall.msExact))}
                >
                  复制毫秒
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
