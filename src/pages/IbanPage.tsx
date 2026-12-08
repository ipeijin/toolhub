import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { downloadCsv, downloadTextFile, stamp } from '../lib/export'
import {
  formatIban,
  generateIbans,
  listCountries,
  parseIbanInfo,
  validateIban,
  type IbanValidation,
} from '../lib/iban'
import './tool.css'
import './IbanPage.css'

type Mode = 'generate' | 'validate' | 'info'

export function IbanPage() {
  const countries = useMemo(() => listCountries(), [])
  const [mode, setMode] = useState<Mode>('generate')
  const [country, setCountry] = useState('DE')
  const [count, setCount] = useState(10)
  const [filter, setFilter] = useState('')
  const [results, setResults] = useState<string[]>([])
  const [validateText, setValidateText] = useState('')
  const [rows, setRows] = useState<IbanValidation[]>([])
  const [infoInput, setInfoInput] = useState('DE89370400440532013000')
  const [info, setInfo] = useState<IbanValidation | null>(null)
  const [copied, setCopied] = useState(false)

  const selected = countries.find((c) => c.code === country)

  const filteredCountries = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return countries
    return countries.filter((c) => {
      const hay = `${c.code} ${c.name} ${c.nameZh}`.toLowerCase()
      return hay.includes(q)
    })
  }, [countries, filter])

  const stats = useMemo(() => {
    const total = rows.length
    const ok = rows.filter((r) => r.valid).length
    return { total, ok, bad: total - ok }
  }, [rows])

  const generate = (code = country, n = count) => {
    setCountry(code)
    setResults(generateIbans(code, n))
  }

  const runValidate = () => {
    const parts = validateText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    setRows(parts.map((p) => validateIban(p)))
  }

  const runInfo = () => setInfo(parseIbanInfo(infoInput))

  const copyAll = async () => {
    if (!results.length) return
    await navigator.clipboard.writeText(results.map(formatIban).join('\n'))
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  const exportCsv = () => {
    if (!results.length || !selected) return
    downloadCsv(`iban-${selected.code}-${stamp()}.csv`, [
      ['iban', 'iban_formatted', 'country', 'country_name'],
      ...results.map((iban) => [
        iban,
        formatIban(iban),
        selected.code,
        `${selected.nameZh} / ${selected.name}`,
      ]),
    ])
  }

  const exportTxt = () => {
    if (!results.length) return
    downloadTextFile(`iban-${country}-${stamp()}.txt`, results.map(formatIban).join('\n'))
  }

  const exportJson = () => {
    if (!results.length || !selected) return
    downloadTextFile(
      `iban-${selected.code}-${stamp()}.json`,
      JSON.stringify(
        {
          country: selected.code,
          name: selected.name,
          count: results.length,
          ibans: results.map((iban) => ({ compact: iban, formatted: formatIban(iban) })),
        },
        null,
        2,
      ),
      'application/json;charset=utf-8',
    )
  }

  return (
    <div className="tool-page iban-page">
      <header className="tool-hero iban-hero">
        <div>
          <h1>IBAN 生成 / 校验</h1>
          <p>
            按国家/地区生成符合 ISO 13616 MOD-97 的测试 IBAN，支持批量导出与结构校验。仅供开发测试，不代表真实账户。
          </p>
        </div>
        <div className="segment" role="tablist" aria-label="模式">
          {(
            [
              ['generate', '生成'],
              ['validate', '校验'],
              ['info', '解析'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={mode === id ? 'segment-item active' : 'segment-item'}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {mode === 'generate' ? (
        <div className="tool-grid iban-grid">
          <section className="panel span-2">
            <div className="panel-head">
              <h2>生成选项</h2>
              <button type="button" className="btn primary" onClick={() => generate()}>
                生成 IBAN
              </button>
            </div>

            <div className="iban-options-row">
              <label className="field iban-count-field">
                <span>数量（1–100）</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={count}
                  onChange={(e) => setCount(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                />
              </label>
              <label className="field iban-filter-field">
                <span>筛选国家 / 地区</span>
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="搜索名称或国家码，如 Germany / DE / 德国"
                />
              </label>
            </div>

            <div className="field">
              <span>
                国家 / 地区
                <em className="iban-count-hint">
                  {filteredCountries.length === countries.length
                    ? `共 ${countries.length} 个`
                    : `${filteredCountries.length} / ${countries.length}`}
                </em>
              </span>
              <div className="iban-country-grid" role="listbox" aria-label="国家地区">
                {filteredCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    role="option"
                    aria-selected={country === c.code}
                    className={country === c.code ? 'iban-flag active' : 'iban-flag'}
                    onClick={() => setCountry(c.code)}
                    title={`${c.nameZh} · ${c.name} · ${c.length} 位`}
                  >
                    <strong>{c.code}</strong>
                    <span>{c.name}</span>
                  </button>
                ))}
                {filteredCountries.length === 0 ? (
                  <p className="muted iban-empty-filter">无匹配国家，请调整筛选关键词</p>
                ) : null}
              </div>
            </div>

            {selected ? (
              <div className="iban-meta">
                <p>
                  <strong>
                    {selected.code} · {selected.nameZh}
                  </strong>{' '}
                  / {selected.name}
                </p>
                <p className="muted">
                  总长 {selected.length} · {selected.structure}
                </p>
                <p className="muted">示例 {formatIban(selected.example)}</p>
              </div>
            ) : null}

            <p className="hint">
              国内卡号请用 <Link to="/bank-number">银行卡号生成</Link>。
            </p>
          </section>

          <section className="panel span-2 results-panel tall">
            <div className="panel-head">
              <h2>结果</h2>
              <div className="preset-row">
                <button type="button" className="btn ghost" onClick={exportCsv} disabled={!results.length}>
                  CSV
                </button>
                <button type="button" className="btn ghost" onClick={exportJson} disabled={!results.length}>
                  JSON
                </button>
                <button type="button" className="btn ghost" onClick={exportTxt} disabled={!results.length}>
                  TXT
                </button>
                <button type="button" className="btn soft" onClick={() => void copyAll()} disabled={!results.length}>
                  {copied ? '已复制' : '复制全部'}
                </button>
              </div>
            </div>
            <p className="meta">
              {results.length
                ? `${selected?.name ?? country} · ${results.length} 条 · 点击单行可复制`
                : '选择国家后点击「生成 IBAN」'}
            </p>
            <ul className="result-list iban-result-list">
              {results.length === 0 && <li className="muted">暂无结果</li>}
              {results.map((iban) => (
                <li key={iban}>
                  <button
                    type="button"
                    className="result-item iban-item"
                    onClick={() => void navigator.clipboard.writeText(formatIban(iban))}
                    title="点击复制（带空格分组）"
                  >
                    <span>{formatIban(iban)}</span>
                    <em>{iban}</em>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {mode === 'validate' ? (
        <div className="tool-grid">
          <section className="panel">
            <div className="panel-head">
              <h2>批量校验</h2>
              <button type="button" className="btn primary" onClick={runValidate}>
                校验
              </button>
            </div>
            <label className="field">
              <span>IBAN 列表（换行 / 逗号分隔）</span>
              <textarea
                className="code-area"
                rows={12}
                value={validateText}
                onChange={(e) => setValidateText(e.target.value)}
                placeholder={'DE89 3704 0044 0532 0130 00\nGB29NWBK60161331926819'}
              />
            </label>
          </section>
          <section className="panel results-panel tall">
            <div className="panel-head">
              <h2>校验报告</h2>
              <span className="muted">
                {stats.total
                  ? `共 ${stats.total} · 通过 ${stats.ok} · 失败 ${stats.bad}`
                  : '等待校验'}
              </span>
            </div>
            <ul className="result-list">
              {rows.length === 0 && <li className="muted">暂无结果</li>}
              {rows.map((r, i) => (
                <li key={`${r.iban}-${i}`} className={r.valid ? 'iban-ok' : 'iban-bad'}>
                  <div className="iban-row">
                    <strong>{r.formatted || r.raw}</strong>
                    <span>{r.valid ? '通过' : '失败'}</span>
                  </div>
                  <p className="muted">
                    {r.country
                      ? `${r.country.code} · ${r.country.nameZh}`
                      : r.iban.slice(0, 2) || '—'}
                    {r.reason ? ` · ${r.reason}` : ' · MOD-97 与长度通过'}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {mode === 'info' ? (
        <div className="tool-grid">
          <section className="panel">
            <div className="panel-head">
              <h2>IBAN 解析</h2>
              <button type="button" className="btn primary" onClick={runInfo}>
                解析
              </button>
            </div>
            <label className="field">
              <span>输入 IBAN</span>
              <input
                value={infoInput}
                onChange={(e) => setInfoInput(e.target.value)}
                placeholder="DE89370400440532013000"
              />
            </label>
            <div className="preset-row">
              {['DE89370400440532013000', 'GB29NWBK60161331926819', 'NL91ABNA0417164300'].map(
                (ex) => (
                  <button
                    key={ex}
                    type="button"
                    className="btn ghost"
                    onClick={() => {
                      setInfoInput(ex)
                      setInfo(parseIbanInfo(ex))
                    }}
                  >
                    {ex.slice(0, 2)}
                  </button>
                ),
              )}
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>结构信息</h2>
            </div>
            {info ? (
              <div className="iban-info">
                <p className={`iban-status ${info.valid ? 'ok' : 'bad'}`}>
                  {info.valid ? '结构有效' : '结构无效'}
                  {info.reason ? ` · ${info.reason}` : ''}
                </p>
                <dl>
                  <div>
                    <dt>格式化</dt>
                    <dd>{info.formatted || '—'}</dd>
                  </div>
                  <div>
                    <dt>紧凑形式</dt>
                    <dd>{info.iban || '—'}</dd>
                  </div>
                  <div>
                    <dt>国家</dt>
                    <dd>
                      {info.country
                        ? `${info.country.code} · ${info.country.nameZh} / ${info.country.name}`
                        : info.iban.slice(0, 2) || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt>校验位</dt>
                    <dd>{info.checkDigits || '—'}</dd>
                  </div>
                  <div>
                    <dt>BBAN</dt>
                    <dd className="mono">{info.bban || '—'}</dd>
                  </div>
                  <div>
                    <dt>长度</dt>
                    <dd>
                      {info.iban.length}
                      {info.country ? ` / 标准 ${info.country.length}` : ''}
                    </dd>
                  </div>
                  {info.country ? (
                    <div>
                      <dt>BBAN 结构</dt>
                      <dd>{info.country.structure}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            ) : (
              <p className="muted">输入 IBAN 后查看国家、校验位与 BBAN 拆解。</p>
            )}
          </section>
        </div>
      ) : null}
    </div>
  )
}
