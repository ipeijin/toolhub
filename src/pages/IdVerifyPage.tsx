import { useMemo, useState } from 'react'
import cityCode from '../data/city_code.json'
import { buildAreaNameMap, lookupAreaName } from '../lib/areaLookup'
import { describeBirth } from '../lib/birthInfo'
import { downloadCsv, stamp } from '../lib/export'
import { parseIdNumber, verifyIdNumber } from '../lib/idNumber'
import type { RegionNode } from '../lib/types'
import './tool.css'

const regions = cityCode as RegionNode[]

export interface VerifyRow {
  raw: string
  valid: boolean
  areaCode?: string
  areaName?: string
  birthday?: string
  sex?: string
  birthDetail?: string
  reason?: string
}

function splitLines(text: string): string[] {
  return text
    .split(/[\n,，;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export async function verifyMany(
  text: string,
  areaMap: Map<string, string>,
): Promise<VerifyRow[]> {
  const lines = splitLines(text)
  const rows: VerifyRow[] = []
  for (const raw of lines) {
    const parsed = parseIdNumber(raw)
    if (!parsed) {
      rows.push({ raw, valid: false, reason: '格式不正确（应为 18 位，末位可为 X）' })
      continue
    }
    if (!parsed.valid) {
      rows.push({
        raw: raw.trim().toUpperCase(),
        valid: false,
        areaCode: parsed.areaCode,
        areaName: lookupAreaName(areaMap, parsed.areaCode),
        birthday: parsed.birthday,
        sex: parsed.sex,
        reason: '校验位错误',
      })
      continue
    }
    const [y, m, d] = parsed.birthday.split('-').map(Number)
    const birth = await describeBirth(y!, m!, d!)
    rows.push({
      raw: raw.trim().toUpperCase(),
      valid: true,
      areaCode: parsed.areaCode,
      areaName: lookupAreaName(areaMap, parsed.areaCode),
      birthday: parsed.birthday,
      sex: parsed.sex,
      birthDetail: birth.detail,
    })
  }
  return rows
}

export function IdVerifyPage() {
  const areaMap = useMemo(() => buildAreaNameMap(regions), [])
  const [input, setInput] = useState('')
  const [rows, setRows] = useState<VerifyRow[]>([])
  const [busy, setBusy] = useState(false)

  const stats = useMemo(() => {
    const total = rows.length
    const ok = rows.filter((r) => r.valid).length
    return { total, ok, bad: total - ok }
  }, [rows])

  const run = async () => {
    setBusy(true)
    try {
      setRows(await verifyMany(input, areaMap))
    } finally {
      setBusy(false)
    }
  }

  const copyReport = async () => {
    if (!rows.length) return
    const text = rows
      .map((r) =>
        r.valid
          ? `${r.raw}\t通过\t${r.areaName}\t${r.birthday}\t${r.sex}`
          : `${r.raw}\t失败\t${r.reason ?? ''}`,
      )
      .join('\n')
    await navigator.clipboard.writeText(text)
  }

  const exportCsv = () => {
    if (!rows.length) return
    downloadCsv(`id-verify-${stamp()}.csv`, [
      ['号码', '结果', '地区', '生日', '性别', '说明'],
      ...rows.map((r) => [
        r.raw,
        r.valid ? '通过' : '失败',
        r.areaName ?? '',
        r.birthday ?? '',
        r.sex ?? '',
        r.valid ? (r.birthDetail ?? '') : (r.reason ?? ''),
      ]),
    ])
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>身份证校验 / 解析</h1>
        <p>
          支持单个或批量校验（换行、逗号、空格分隔）。解析地区、生日、性别，并给出农历生辰说明。
        </p>
      </header>

      <div className="tool-grid">
        <section className="panel span-2">
          <div className="panel-head">
            <h2>输入号码</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={() => setInput('')}>
                清空
              </button>
              <button type="button" className="btn primary" onClick={() => void run()} disabled={busy}>
                {busy ? '校验中…' : '批量校验'}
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
              placeholder={'110101199004271234\n410326199507103197'}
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
            <p className="muted">粘贴号码后点击「批量校验」</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>号码</th>
                    <th>结果</th>
                    <th>地区</th>
                    <th>生日</th>
                    <th>性别</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.raw + (r.reason ?? '')}>
                      <td className="mono">{r.raw}</td>
                      <td>
                        <span className={r.valid ? 'tag ok' : 'tag bad'}>
                          {r.valid ? '通过' : '失败'}
                        </span>
                      </td>
                      <td>{r.areaName ?? '—'}</td>
                      <td>{r.birthday ?? '—'}</td>
                      <td>{r.sex ?? '—'}</td>
                      <td className="muted">{r.valid ? r.birthDetail : r.reason}</td>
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
          <QuickSingle areaMap={areaMap} />
        </section>
      </div>
    </div>
  )
}

function QuickSingle({ areaMap }: { areaMap: Map<string, string> }) {
  const [id, setId] = useState('')
  const [result, setResult] = useState<VerifyRow | null>(null)

  const onChange = (value: string) => {
    setId(value)
    if (!value.trim()) {
      setResult(null)
      return
    }
    void verifyMany(value, areaMap).then((rows) => setResult(rows[0] ?? null))
  }

  return (
    <div>
      <label className="field">
        <span>输入即解析（无需点按钮）</span>
        <input
          value={id}
          onChange={(e) => onChange(e.target.value)}
          placeholder="输入 18 位身份证号"
        />
      </label>
      {result && (
        <div className="quick-result">
          <p>
            <span className={result.valid ? 'tag ok' : 'tag bad'}>
              {result.valid ? '校验通过' : '校验失败'}
            </span>
            {verifyIdNumber(id) ? '' : result.reason ? ` · ${result.reason}` : ''}
          </p>
          {result.areaName && (
            <p>
              地区：{result.areaName}（{result.areaCode}）
            </p>
          )}
          {result.birthday && (
            <p>
              生日：{result.birthday} · {result.sex}
            </p>
          )}
          {result.birthDetail && <p className="birth-detail">{result.birthDetail}</p>}
        </div>
      )}
    </div>
  )
}
