import { useMemo, useState } from 'react'
import {
  MODE_TABS,
  calculateInterest,
  defaultForms,
  formatMoney,
  formatPercent,
  type CalcForm,
  type CashRow,
  type InterestMode,
  type ResultRow,
  type ValueRow,
} from '../lib/interestCalc'
import './tool.css'
import './InterestCalculatorPage.css'

let nextId = 100

function newId() {
  nextId += 1
  return nextId
}

export function InterestCalculatorPage() {
  const [mode, setMode] = useState<InterestMode>('general')
  const [forms, setForms] = useState(defaultForms)
  const [error, setError] = useState('')
  const [rows, setRows] = useState<ResultRow[] | null>(null)

  const form = forms[mode]

  const updateForm = (patch: Partial<CalcForm>) => {
    setForms((prev) => ({ ...prev, [mode]: { ...prev[mode], ...patch } }))
    setError('')
  }

  const updateCashRow = (id: number, patch: Partial<CashRow>) => {
    updateForm({
      cashRows: form.cashRows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    })
  }

  const updateValueRow = (id: number, patch: Partial<ValueRow>) => {
    updateForm({
      valueRows: form.valueRows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    })
  }

  const addCashRow = () => {
    updateForm({
      cashRows: [...form.cashRows, { id: newId(), start: '', end: '', amount: '' }],
    })
  }

  const removeCashRow = (id: number) => {
    if (form.cashRows.length <= 1) return
    updateForm({ cashRows: form.cashRows.filter((row) => row.id !== id) })
  }

  const addValueRow = () => {
    updateForm({
      valueRows: [...form.valueRows, { id: newId(), target: '', value: '' }],
    })
  }

  const removeValueRow = (id: number) => {
    if (form.valueRows.length <= 1) return
    updateForm({ valueRows: form.valueRows.filter((row) => row.id !== id) })
  }

  const resetMode = () => {
    const defaults = defaultForms()
    setForms((prev) => ({ ...prev, [mode]: defaults[mode] }))
    setRows(null)
    setError('')
  }

  const onCalculate = () => {
    const result = calculateInterest(mode, form)
    if (!result.ok) {
      setError(result.error)
      setRows(null)
      return
    }
    setError('')
    setRows(result.rows)
  }

  const primary = rows?.[0]
  const rateTitle =
    mode === 'wholeLife' ? '保单收益率' : mode === 'annuity' ? '生存总利益收益率' : '收益率'
  const hasInferred = Boolean(rows?.some((r) => r.inferred))

  const chartSeries = useMemo(() => {
    if (!rows?.length || !form.showCompound) return null
    const points = [...rows]
      .filter((r) => r.compoundRate != null)
      .sort((a, b) => a.target - b.target)
    if (points.length < 1) return null
    const rates = points.map((p) => p.compoundRate!)
    const min = Math.min(...rates)
    const max = Math.max(...rates)
    const pad = Math.max((max - min) * 0.2, 0.005)
    const lo = min - pad
    const hi = max + pad
    const span = hi - lo || 1
    return points.map((p, i) => ({
      label: p.label,
      rate: p.compoundRate!,
      x: points.length === 1 ? 50 : (i / (points.length - 1)) * 100,
      y: 100 - ((p.compoundRate! - lo) / span) * 100,
    }))
  }, [rows, form.showCompound])

  return (
    <div className="tool-page interest-page">
      <header className="tool-hero">
        <h1>单利 / 复利计算器</h1>
        <p>
          按保险计划书测算保费、领取与现金价值下的单利、复利（IRR）收益率。数据仅在浏览器本地计算。
        </p>
      </header>

      <section className="panel span-2">
        <div className="panel-head">
          <h2>计算模式</h2>
          <button type="button" className="btn ghost" onClick={resetMode}>
            重置本模式
          </button>
        </div>
        <div className="interest-mode-scroll">
          <div className="segment" role="tablist" aria-label="计算模式">
            {MODE_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={mode === tab.value}
                className={mode === tab.value ? 'segment-item active' : 'segment-item'}
                onClick={() => {
                  setMode(tab.value)
                  setRows(null)
                  setError('')
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <p className="meta interest-hint">
          {mode === 'general' && '通用版：按保单年度填写缴费、领取与现金价值。'}
          {mode === 'wholeLife' &&
            '增额寿版：支持多组减保领取；仅填一组现价时会按约 3.2% 推算邻近节点。'}
          {mode === 'annuity' &&
            '年金版：目标时点按年龄；领取区间用周岁填写，需填写投保年龄。'}
        </p>
      </section>

      <div className="tool-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>缴费与方案</h2>
          </div>
          <label className="field">
            <span>方案名称（可选）</span>
            <input
              value={form.planName}
              onChange={(e) => updateForm({ planName: e.target.value })}
              placeholder="例如：某增额寿 5 年交"
            />
          </label>
          <div className="interest-two-col">
            <label className="field">
              <span>缴费期限（年）</span>
              <input
                inputMode="numeric"
                value={form.payPeriod}
                onChange={(e) => updateForm({ payPeriod: e.target.value })}
              />
            </label>
            <label className="field">
              <span>年缴保费（元）</span>
              <input
                inputMode="decimal"
                value={form.annualPremium}
                onChange={(e) => updateForm({ annualPremium: e.target.value })}
              />
            </label>
          </div>
          {mode === 'annuity' && (
            <label className="field">
              <span>投保年龄（岁）</span>
              <input
                inputMode="numeric"
                value={form.entryAge}
                onChange={(e) => updateForm({ entryAge: e.target.value })}
              />
            </label>
          )}
          <div className="interest-two-col">
            <label className="field">
              <span>小数位数</span>
              <select
                value={form.decimals}
                onChange={(e) => updateForm({ decimals: Number(e.target.value) })}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} 位
                  </option>
                ))}
              </select>
            </label>
            <div className="field">
              <span>展示利率</span>
              <div className="interest-checks" role="group" aria-label="展示利率">
                <label className={form.showSimple ? 'interest-check active' : 'interest-check'}>
                  <input
                    type="checkbox"
                    checked={form.showSimple}
                    onChange={(e) => updateForm({ showSimple: e.target.checked })}
                  />
                  <span>单利</span>
                </label>
                <label className={form.showCompound ? 'interest-check active' : 'interest-check'}>
                  <input
                    type="checkbox"
                    checked={form.showCompound}
                    onChange={(e) => updateForm({ showCompound: e.target.checked })}
                  />
                  <span>复利</span>
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>{mode === 'annuity' ? '年金 / 领取' : '减保 / 领取'}</h2>
            <button type="button" className="btn soft" onClick={addCashRow}>
              添加
            </button>
          </div>
          <p className="meta">
            {mode === 'annuity'
              ? '起止填周岁年龄；金额为每年领取（元）。'
              : '起止填保单年度；金额为每年领取（元）。'}
          </p>
          <div className="interest-rows">
            {form.cashRows.map((row) => (
              <div key={row.id} className="interest-row interest-cash-row">
                <label className="interest-cell">
                  <span className="interest-cell-label">起</span>
                  <input
                    inputMode="numeric"
                    placeholder={mode === 'annuity' ? '年龄' : '年度'}
                    value={row.start}
                    onChange={(e) => updateCashRow(row.id, { start: e.target.value })}
                    aria-label="起始"
                  />
                </label>
                <span className="meta interest-range-sep" aria-hidden>
                  ~
                </span>
                <label className="interest-cell">
                  <span className="interest-cell-label">止</span>
                  <input
                    inputMode="numeric"
                    placeholder={mode === 'annuity' ? '年龄' : '年度'}
                    value={row.end}
                    onChange={(e) => updateCashRow(row.id, { end: e.target.value })}
                    aria-label="终止"
                  />
                </label>
                <label className="interest-cell interest-cell-amount">
                  <span className="interest-cell-label">每年金额</span>
                  <input
                    inputMode="decimal"
                    placeholder="元"
                    value={row.amount}
                    onChange={(e) => updateCashRow(row.id, { amount: e.target.value })}
                    aria-label="金额"
                  />
                </label>
                <button
                  type="button"
                  className="btn ghost interest-row-del"
                  disabled={form.cashRows.length <= 1}
                  onClick={() => removeCashRow(row.id)}
                >
                  删
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="panel span-2">
          <div className="panel-head">
            <h2>现金价值节点</h2>
            <button type="button" className="btn soft" onClick={addValueRow}>
              添加
            </button>
          </div>
          <p className="meta">
            {mode === 'annuity'
              ? '目标填周岁；现金价值为该年龄时点可退保金额。'
              : '目标填保单年度；现金价值为该年年末可退保金额。'}
          </p>
          <div className="interest-rows interest-value-rows">
            {form.valueRows.map((row) => (
              <div key={row.id} className="interest-row interest-value-row">
                <label className="interest-cell">
                  <span className="interest-cell-label">
                    {mode === 'annuity' ? '目标年龄' : '目标年度'}
                  </span>
                  <input
                    inputMode="numeric"
                    placeholder={mode === 'annuity' ? '周岁' : '保单年度'}
                    value={row.target}
                    onChange={(e) => updateValueRow(row.id, { target: e.target.value })}
                    aria-label="目标时点"
                  />
                </label>
                <label className="interest-cell interest-cell-amount">
                  <span className="interest-cell-label">现金价值</span>
                  <input
                    inputMode="decimal"
                    placeholder="元"
                    value={row.value}
                    onChange={(e) => updateValueRow(row.id, { value: e.target.value })}
                    aria-label="现金价值"
                  />
                </label>
                <button
                  type="button"
                  className="btn ghost interest-row-del"
                  disabled={form.valueRows.length <= 1}
                  onClick={() => removeValueRow(row.id)}
                >
                  删
                </button>
              </div>
            ))}
          </div>
          <div className="actions interest-actions">
            <button type="button" className="btn primary interest-calc-btn" onClick={onCalculate}>
              开始计算
            </button>
            {error && <span className="interest-error">{error}</span>}
          </div>
        </section>
      </div>

      {rows && primary && (
        <section className="panel span-2 interest-result">
          <div className="panel-head">
            <h2>{form.planName || rateTitle}</h2>
            <span className="meta">
              {MODE_TABS.find((t) => t.value === mode)?.label} · {rows.length} 个时点
            </span>
          </div>

          <div className="interest-summary">
            <div>
              <span className="meta">总保费</span>
              <strong>{formatMoney(primary.totalPremium)} 元</strong>
            </div>
            <div>
              <span className="meta">累计领取</span>
              <strong>{formatMoney(primary.totalIncome)} 元</strong>
            </div>
            <div>
              <span className="meta">现金价值</span>
              <strong>{formatMoney(primary.cashValue)} 元</strong>
            </div>
            <div>
              <span className="meta">总利益</span>
              <strong>{formatMoney(primary.totalBenefit)} 元</strong>
            </div>
            {form.showSimple && (
              <div>
                <span className="meta">单利年化</span>
                <strong className="rate">
                  {formatPercent(primary.simpleRate, form.decimals)}
                </strong>
              </div>
            )}
            {form.showCompound && (
              <div>
                <span className="meta">复利年化（IRR）</span>
                <strong className="rate">
                  {formatPercent(primary.compoundRate, form.decimals)}
                </strong>
              </div>
            )}
          </div>

          {hasInferred && (
            <p className="meta interest-inferred-note">
              标有「推算」的现价节点由单一现价按规则推断，仅供参考，请以计划书为准。
            </p>
          )}

          {chartSeries && chartSeries.length > 0 && (
            <div className="interest-chart" aria-hidden>
              <svg viewBox="0 0 100 56" preserveAspectRatio="none">
                {[0.25, 0.5, 0.75].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y * 56}
                    x2="100"
                    y2={y * 56}
                    className="interest-grid"
                  />
                ))}
                {chartSeries.length > 1 && (
                  <polyline
                    fill="none"
                    className="interest-line"
                    points={chartSeries.map((p) => `${p.x},${(p.y / 100) * 56}`).join(' ')}
                  />
                )}
                {chartSeries.map((p) => (
                  <circle
                    key={p.label}
                    cx={p.x}
                    cy={(p.y / 100) * 56}
                    r="1.6"
                    className="interest-dot"
                  />
                ))}
              </svg>
              <div className="interest-chart-labels">
                {chartSeries.map((p) => (
                  <span key={p.label}>
                    {p.label} {formatPercent(p.rate, form.decimals)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="table-wrap interest-table-wrap">
            <table className="data-table interest-table">
              <thead>
                <tr>
                  <th>时点</th>
                  <th>保费</th>
                  <th>领取</th>
                  <th>现价</th>
                  <th>总利益</th>
                  {form.showSimple && <th>单利</th>}
                  {form.showCompound && <th>复利</th>}
                </tr>
              </thead>
              <tbody>
                {[...rows]
                  .sort((a, b) => a.target - b.target)
                  .map((row) => (
                    <tr key={`${row.target}-${row.cashValue}`}>
                      <td>
                        {row.label}
                        {row.inferred ? <span className="interest-tag">推算</span> : null}
                      </td>
                      <td className="mono">{formatMoney(row.totalPremium)}</td>
                      <td className="mono">{formatMoney(row.totalIncome)}</td>
                      <td className="mono">{formatMoney(row.cashValue)}</td>
                      <td className="mono">{formatMoney(row.totalBenefit)}</td>
                      {form.showSimple && (
                        <td className="mono">{formatPercent(row.simpleRate, form.decimals)}</td>
                      )}
                      {form.showCompound && (
                        <td className="mono">
                          {formatPercent(row.compoundRate, form.decimals)}
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="interest-cards" aria-label="计算结果卡片">
            {[...rows]
              .sort((a, b) => a.target - b.target)
              .map((row) => (
                <article key={`card-${row.target}-${row.cashValue}`} className="interest-card">
                  <header>
                    <strong>
                      {row.label}
                      {row.inferred ? <span className="interest-tag">推算</span> : null}
                    </strong>
                  </header>
                  <dl>
                    <div>
                      <dt>保费</dt>
                      <dd className="mono">{formatMoney(row.totalPremium)}</dd>
                    </div>
                    <div>
                      <dt>领取</dt>
                      <dd className="mono">{formatMoney(row.totalIncome)}</dd>
                    </div>
                    <div>
                      <dt>现价</dt>
                      <dd className="mono">{formatMoney(row.cashValue)}</dd>
                    </div>
                    <div>
                      <dt>总利益</dt>
                      <dd className="mono">{formatMoney(row.totalBenefit)}</dd>
                    </div>
                    {form.showSimple && (
                      <div>
                        <dt>单利</dt>
                        <dd className="mono rate">
                          {formatPercent(row.simpleRate, form.decimals)}
                        </dd>
                      </div>
                    )}
                    {form.showCompound && (
                      <div>
                        <dt>复利</dt>
                        <dd className="mono rate">
                          {formatPercent(row.compoundRate, form.decimals)}
                        </dd>
                      </div>
                    )}
                  </dl>
                </article>
              ))}
          </div>
        </section>
      )}
    </div>
  )
}
