import { useMemo, useState } from 'react'
import { downloadCsv, stamp } from '../lib/export'
import { verifyBankNumber } from '../lib/bankNumber'
import './tool.css'

interface Row {
  raw: string
  digits: string
  valid: boolean
  length: number
  reason?: string
}

function splitLines(text: string): string[] {
  return text
    .split(/[\n,，;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function verifyMany(text: string): Row[] {
  return splitLines(text).map((raw) => {
    const digits = raw.replace(/\s/g, '')
    if (!/^\d{12,19}$/.test(digits)) {
      return {
        raw,
        digits,
        valid: false,
        length: digits.length,
        reason: '长度需为 12–19 位数字',
      }
    }
    const valid = verifyBankNumber(digits)
    return {
      raw,
      digits,
      valid,
      length: digits.length,
      reason: valid ? undefined : 'Luhn 校验失败',
    }
  })
}

export function BankVerifyPage() {
  const [input, setInput] = useState('')
  const [rows, setRows] = useState<Row[]>([])

  const stats = useMemo(() => {
    const total = rows.length
    const ok = rows.filter((r) => r.valid).length
    return { total, ok, bad: total - ok }
  }, [rows])

  const run = () => setRows(verifyMany(input))

  const copyReport = async () => {
    if (!rows.length) return
    await navigator.clipboard.writeText(
      rows
        .map((r) =>
          r.valid
            ? `${r.digits}\t通过\t长度${r.length}`
            : `${r.digits || r.raw}\t失败\t${r.reason ?? ''}`,
        )
        .join('\n'),
    )
  }

  const exportCsv = () => {
    if (!rows.length) return
    downloadCsv(`bank-verify-${stamp()}.csv`, [
      ['卡号', '结果', '长度', '说明'],
      ...rows.map((r) => [
        r.digits || r.raw,
        r.valid ? '通过' : '失败',
        String(r.length),
        r.reason ?? '',
      ]),
    ])
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>银行卡号校验</h1>
        <p>批量 Luhn 校验。支持换行、逗号、空格分隔；可导出 CSV 报告。</p>
      </header>

      <div className="tool-grid">
        <section className="panel span-2">
          <div className="panel-head">
            <h2>输入卡号</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={() => setInput('')}>
                清空
              </button>
              <button type="button" className="btn primary" onClick={run}>
                批量校验
              </button>
            </div>
          </div>
          <label className="field">
            <span>每行一个，或用逗号 / 空格分隔</span>
            <textarea
              className="code-area"
              rows={8}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={'6222021234567890123\n6217001234567890123'}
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
              <button type="button" className="btn ghost" onClick={copyReport} disabled={!rows.length}>
                复制报告
              </button>
            </div>
          </div>
          {rows.length === 0 ? (
            <p className="muted">粘贴卡号后点击「批量校验」</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>卡号</th>
                    <th>结果</th>
                    <th>长度</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.digits + r.raw}>
                      <td className="mono">{r.digits || r.raw}</td>
                      <td>
                        <span className={r.valid ? 'tag ok' : 'tag bad'}>
                          {r.valid ? '通过' : '失败'}
                        </span>
                      </td>
                      <td>{r.length}</td>
                      <td className="muted">{r.reason ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel span-2">
          <div className="panel-head">
            <h2>快速单号</h2>
          </div>
          <QuickBank />
        </section>
      </div>
    </div>
  )
}

function QuickBank() {
  const [value, setValue] = useState('')
  const digits = value.replace(/\s/g, '')
  const ready = digits.length > 0
  const valid = ready && verifyBankNumber(digits)

  return (
    <div>
      <label className="field">
        <span>输入即校验</span>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="输入银行卡号"
        />
      </label>
      {ready && (
        <p>
          <span className={valid ? 'tag ok' : 'tag bad'}>
            {valid ? 'Luhn 通过' : 'Luhn 失败 / 格式无效'}
          </span>
          <span className="meta"> · 长度 {digits.length}</span>
        </p>
      )}
    </div>
  )
}
