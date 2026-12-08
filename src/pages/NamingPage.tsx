import { useMemo, useState } from 'react'
import {
  analyzeBaZi,
  analyzeName,
  generateNames,
  type BaZiProfile,
  type Gender,
  type GeneratedName,
  type NameAnalysis,
  type NameForm,
  type WuXing,
} from '../lib/naming'
import './tool.css'
import './NamingPage.css'

const WISH_PRESETS = ['健康', '聪明', '吉祥', '博学', '文雅', '大气', '诗意', '安康', '坚毅', '清雅']
const WUXING_ALL: WuXing[] = ['木', '火', '土', '金', '水']

const WUXING_COLOR: Record<WuXing, string> = {
  木: '#3ecf8e',
  火: '#f07178',
  土: '#d4a574',
  金: '#e6c35c',
  水: '#3d9cf0',
}

function ScoreRing({ score }: { score: number }) {
  const r = 34
  const c = 2 * Math.PI * r
  const offset = c - (Math.min(100, Math.max(0, score)) / 100) * c
  const tone = score >= 85 ? 'var(--ok)' : score >= 70 ? 'var(--accent)' : '#e6c35c'
  return (
    <div className="nm-ring" style={{ ['--ring' as string]: tone }}>
      <svg viewBox="0 0 80 80" aria-hidden>
        <circle className="nm-ring-track" cx="40" cy="40" r={r} />
        <circle
          className="nm-ring-value"
          cx="40"
          cy="40"
          r={r}
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="nm-ring-label">
        <strong>{score}</strong>
        <span>分</span>
      </div>
    </div>
  )
}

function DimensionBars({ analysis }: { analysis: NameAnalysis }) {
  return (
    <div className="nm-dims">
      {analysis.dimensions.map((d) => (
        <div key={d.key} className="nm-dim">
          <div className="nm-dim-head">
            <span>{d.label}</span>
            <em>{d.score}</em>
          </div>
          <div className="nm-dim-track">
            <i style={{ width: `${d.score}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function BaZiPanel({ profile }: { profile: BaZiProfile }) {
  const max = Math.max(...WUXING_ALL.map((w) => profile.counts[w]), 1)
  return (
    <div className="nm-bazi">
      <div className="nm-bazi-pillars">
        {(
          [
            ['年柱', profile.pillars.year],
            ['月柱', profile.pillars.month],
            ['日柱', profile.pillars.day],
            ['时柱', profile.pillars.time],
          ] as const
        ).map(([label, p]) => (
          <div key={label} className="nm-pillar">
            <span>{label}</span>
            <strong>{p.ganZhi}</strong>
            <em>{p.naYin}</em>
            <small>{p.shiShen}</small>
          </div>
        ))}
      </div>
      <p className="nm-bazi-summary">{profile.summary}</p>
      <p className="muted nm-bazi-lunar">
        {profile.lunarText} · 属{profile.shengXiao}
      </p>
      <div className="nm-wx-bars">
        {WUXING_ALL.map((w) => (
          <div key={w} className="nm-wx-bar">
            <span style={{ color: WUXING_COLOR[w] }}>{w}</span>
            <div className="nm-wx-track">
              <i
                style={{
                  width: `${(profile.counts[w] / max) * 100}%`,
                  background: WUXING_COLOR[w],
                }}
              />
            </div>
            <em>{profile.counts[w]}</em>
          </div>
        ))}
      </div>
    </div>
  )
}

function AnalysisDetail({ analysis }: { analysis: NameAnalysis }) {
  return (
    <div className="nm-detail">
      <div className="nm-detail-top">
        <ScoreRing score={analysis.totalScore} />
        <div>
          <h3>{analysis.fullName}</h3>
          <p className="nm-grade">
            综合评级 <strong>{analysis.grade}</strong>
          </p>
          <p className="muted">五行链 {analysis.wuxingChain}</p>
          <p className="muted">阴阳 {analysis.yinYang}</p>
        </div>
      </div>

      <DimensionBars analysis={analysis} />

      <div className="nm-wuge-grid">
        {analysis.wuge.map((g) => (
          <div key={g.name} className={`nm-wuge luck-${g.luck}`}>
            <span>{g.name}</span>
            <strong>
              {g.value}
              <small>{g.wuXing}</small>
            </strong>
            <em>
              {g.luck} · {g.label}
            </em>
          </div>
        ))}
      </div>

      <div className="nm-sancai">
        <span>三才</span>
        <strong>{analysis.sancai.text}</strong>
        <em className={`luck-${analysis.sancai.luck}`}>{analysis.sancai.luck}</em>
        <p>{analysis.sancai.comment}</p>
      </div>

      <div className="nm-char-cards">
        {analysis.chars.map((c) => (
          <article key={c.char}>
            <header>
              <strong>{c.char}</strong>
              <span style={{ color: WUXING_COLOR[c.wuxing] }}>{c.wuxing}</span>
              <em>{c.stroke}画</em>
            </header>
            <p>{c.meaning}</p>
            {c.pinyin ? (
              <small>
                {c.pinyin}
                {c.tone}
              </small>
            ) : null}
          </article>
        ))}
      </div>

      {analysis.highlights.length ? (
        <ul className="nm-points good">
          {analysis.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      ) : null}
      {analysis.risks.length ? (
        <ul className="nm-points risk">
          {analysis.risks.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export function NamingPage() {
  const [mode, setMode] = useState<'generate' | 'analyze'>('generate')
  const [surname, setSurname] = useState('李')
  const [gender, setGender] = useState<Gender>('男')
  const [form, setForm] = useState<NameForm>('双字')
  const [calendar, setCalendar] = useState<'公历' | '农历'>('公历')
  const [leapMonth, setLeapMonth] = useState(false)
  const [year, setYear] = useState(2026)
  const [month, setMonth] = useState(3)
  const [day, setDay] = useState(15)
  const [hour, setHour] = useState(10)
  const [minute, setMinute] = useState(0)
  const [useBirth, setUseBirth] = useState(true)
  const [wishes, setWishes] = useState<string[]>(['聪明', '文雅'])
  const [wishInput, setWishInput] = useState('')
  const [avoid, setAvoid] = useState('')
  const [manualWx, setManualWx] = useState<WuXing[]>([])
  const [givenInput, setGivenInput] = useState('浩然')

  const [baZi, setBaZi] = useState<BaZiProfile | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [generated, setGenerated] = useState<GeneratedName[]>([])
  const [selected, setSelected] = useState<NameAnalysis | null>(null)
  const [analyzed, setAnalyzed] = useState<NameAnalysis | null>(null)

  const preferredWx = useMemo(() => {
    if (manualWx.length) return manualWx
    return baZi?.preferred ?? []
  }, [manualWx, baZi])

  const toggleWish = (w: string) => {
    setWishes((prev) => (prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w].slice(0, 8)))
  }

  const addWishInput = () => {
    const w = wishInput.trim()
    if (!w) return
    setWishes((prev) => (prev.includes(w) ? prev : [...prev, w].slice(0, 8)))
    setWishInput('')
  }

  const toggleWx = (w: WuXing) => {
    setManualWx((prev) =>
      prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w].slice(0, 3),
    )
  }

  const resolveBaZi = async () => {
    if (!useBirth) {
      setBaZi(null)
      return null
    }
    const profile = await analyzeBaZi({
      calendar,
      year,
      month,
      day,
      hour,
      minute,
      leapMonth: calendar === '农历' ? leapMonth : false,
    })
    setBaZi(profile)
    return profile
  }

  const onGenerate = async () => {
    if (!surname.trim()) {
      setError('请填写姓氏')
      return
    }
    setLoading(true)
    setError('')
    try {
      const profile = await resolveBaZi()
      const list = generateNames({
        surname: surname.trim(),
        gender,
        form,
        preferredWuXing: manualWx.length ? manualWx : profile?.preferred ?? [],
        wishes,
        avoid,
        count: 18,
        baZi: profile,
      })
      setGenerated(list)
      setSelected(list[0]?.analysis ?? null)
      if (!list.length) setError('未生成合适名字，可放宽意愿或避讳后重试')
    } catch (e) {
      setError(e instanceof Error ? e.message : '起名失败，请检查出生时间')
    } finally {
      setLoading(false)
    }
  }

  const onAnalyze = async () => {
    const given = givenInput.trim()
    if (!surname.trim() || !given) {
      setError('请填写姓与名')
      return
    }
    if ([...given].length > 2) {
      setError('当前支持单字名或双字名测评')
      return
    }
    setLoading(true)
    setError('')
    try {
      const profile = await resolveBaZi()
      const result = analyzeName({
        surname: surname.trim(),
        given,
        gender,
        wishes,
        baZi: profile,
      })
      setAnalyzed(result)
      setSelected(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : '测名失败，请检查出生时间')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="tool-page naming-page">
      <header className="tool-hero nm-hero">
        <div>
          <h1>八字起名 / 测名</h1>
          <p>
            以生辰八字为基础，综合阴阳五行、三才五格、数理吉象、音形字义与时代文化，本地智能推荐与测评。内容仅供参考，不作迷信依据。
          </p>
        </div>
        <div className="segment" role="tablist" aria-label="模式">
          <button
            type="button"
            className={mode === 'generate' ? 'segment-item active' : 'segment-item'}
            onClick={() => setMode('generate')}
          >
            智能起名
          </button>
          <button
            type="button"
            className={mode === 'analyze' ? 'segment-item active' : 'segment-item'}
            onClick={() => setMode('analyze')}
          >
            姓名测评
          </button>
        </div>
      </header>

      <div className="nm-principles" aria-label="起名原则">
        {[
          '八字命理',
          '阴阳五行',
          '三才五格',
          '数理吉象',
          '音形意义',
          '时代文化',
        ].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>

      <div className="tool-grid nm-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>基本信息</h2>
            <button
              type="button"
              className="btn primary"
              disabled={loading}
              onClick={() => void (mode === 'generate' ? onGenerate() : onAnalyze())}
            >
              {loading ? '分析中…' : mode === 'generate' ? '开始起名' : '开始测名'}
            </button>
          </div>

          <div className="interest-two-col">
            <label className="field">
              <span>姓氏</span>
              <input
                value={surname}
                maxLength={2}
                onChange={(e) => setSurname(e.target.value)}
                placeholder="如：李 / 欧阳"
              />
            </label>
            <div className="field">
              <span>性别</span>
              <div className="radios">
                {(['男', '女'] as Gender[]).map((g) => (
                  <label key={g}>
                    <input
                      type="radio"
                      checked={gender === g}
                      onChange={() => setGender(g)}
                    />
                    {g}
                  </label>
                ))}
              </div>
            </div>
          </div>

          {mode === 'generate' ? (
            <div className="field">
              <span>名字形式</span>
              <div className="segment">
                {(['单字', '双字', '叠字'] as NameForm[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={form === f ? 'segment-item active' : 'segment-item'}
                    onClick={() => setForm(f)}
                  >
                    {f}名
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <label className="field">
              <span>名字（不含姓）</span>
              <input
                value={givenInput}
                maxLength={2}
                onChange={(e) => setGivenInput(e.target.value)}
                placeholder="如：浩然"
              />
            </label>
          )}

          <div className="field">
            <span className="nm-check-row">
              <label className="interest-check">
                <input
                  type="checkbox"
                  checked={useBirth}
                  onChange={(e) => setUseBirth(e.target.checked)}
                />
                <span>结合出生时间（八字喜用）</span>
              </label>
            </span>
            {useBirth ? (
              <div className="nm-birth">
                <div className="segment">
                  {(['公历', '农历'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={calendar === c ? 'segment-item active' : 'segment-item'}
                      onClick={() => setCalendar(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                {calendar === '农历' ? (
                  <label className="interest-check nm-leap">
                    <input
                      type="checkbox"
                      checked={leapMonth}
                      onChange={(e) => setLeapMonth(e.target.checked)}
                    />
                    <span>闰月</span>
                  </label>
                ) : null}
                <div className="ymd">
                  <input
                    type="number"
                    value={year}
                    min={1901}
                    max={2100}
                    onChange={(e) => setYear(Number(e.target.value))}
                  />
                  <em>年</em>
                  <input
                    type="number"
                    value={month}
                    min={1}
                    max={12}
                    onChange={(e) => setMonth(Number(e.target.value))}
                  />
                  <em>月</em>
                  <input
                    type="number"
                    value={day}
                    min={1}
                    max={31}
                    onChange={(e) => setDay(Number(e.target.value))}
                  />
                  <em>日</em>
                  <input
                    type="number"
                    value={hour}
                    min={0}
                    max={23}
                    onChange={(e) => setHour(Number(e.target.value))}
                  />
                  <em>时</em>
                  <input
                    type="number"
                    value={minute}
                    min={0}
                    max={59}
                    onChange={(e) => setMinute(Number(e.target.value))}
                  />
                  <em>分</em>
                </div>
              </div>
            ) : (
              <p className="hint">不填八字时，将主要依据五格、音义与时代感评分。</p>
            )}
          </div>

          <div className="field">
            <span>个性化意愿</span>
            <div className="nm-chips">
              {WISH_PRESETS.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={wishes.includes(w) ? 'nm-chip active' : 'nm-chip'}
                  onClick={() => toggleWish(w)}
                >
                  {w}
                </button>
              ))}
            </div>
            <div className="nm-wish-add">
              <input
                value={wishInput}
                onChange={(e) => setWishInput(e.target.value)}
                placeholder="自定义关键词或指定用字"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addWishInput()
                  }
                }}
              />
              <button type="button" className="btn soft" onClick={addWishInput}>
                添加
              </button>
            </div>
            {wishes.length ? (
              <div className="nm-chips selected">
                {wishes.map((w) => (
                  <button key={w} type="button" className="nm-chip active" onClick={() => toggleWish(w)}>
                    {w} ×
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="field">
            <span>手动指定补益五行（可选，最多 3 个）</span>
            <div className="nm-chips">
              {WUXING_ALL.map((w) => (
                <button
                  key={w}
                  type="button"
                  className={manualWx.includes(w) ? 'nm-chip active' : 'nm-chip'}
                  style={manualWx.includes(w) ? { borderColor: WUXING_COLOR[w], color: WUXING_COLOR[w] } : undefined}
                  onClick={() => toggleWx(w)}
                >
                  {w}
                </button>
              ))}
            </div>
            {preferredWx.length ? (
              <p className="hint">当前起名偏好五行：{preferredWx.join('、')}</p>
            ) : null}
          </div>

          {mode === 'generate' ? (
            <label className="field">
              <span>避讳字</span>
              <input
                value={avoid}
                onChange={(e) => setAvoid(e.target.value)}
                placeholder="不希望出现的字，如：勇强"
              />
            </label>
          ) : null}

          {error ? <p className="error-text">{error}</p> : null}
        </section>

        <section className="panel nm-side">
          <div className="panel-head">
            <h2>八字概览</h2>
          </div>
          {baZi ? (
            <BaZiPanel profile={baZi} />
          ) : (
            <div className="nm-empty">
              <p>填写出生时间并起名/测名后，这里展示四柱、纳音与五行强弱。</p>
              <ul>
                <li>缺什么，补什么</li>
                <li>日主强弱定喜用</li>
                <li>五格数理再筛选</li>
              </ul>
            </div>
          )}
        </section>

        {mode === 'generate' ? (
          <section className="panel span-2">
            <div className="panel-head">
              <h2>推荐名字</h2>
              <span className="muted">{generated.length ? `${generated.length} 个候选` : '等待生成'}</span>
            </div>
            {generated.length ? (
              <div className="nm-results">
                <div className="nm-name-list">
                  {generated.map((item) => (
                    <button
                      key={item.fullName}
                      type="button"
                      className={
                        selected?.fullName === item.fullName
                          ? 'nm-name-card selected'
                          : 'nm-name-card'
                      }
                      onClick={() => setSelected(item.analysis)}
                    >
                      <strong>{item.fullName}</strong>
                      <span className="nm-score-badge">{item.analysis.totalScore}</span>
                      <em>{item.analysis.grade}</em>
                      <small>{item.analysis.wuxingChain}</small>
                    </button>
                  ))}
                </div>
                <div className="nm-detail-wrap">
                  {selected ? <AnalysisDetail analysis={selected} /> : null}
                </div>
              </div>
            ) : (
              <p className="muted">点击「开始起名」，将按八字喜用与五格吉象生成候选。</p>
            )}
          </section>
        ) : (
          <section className="panel span-2">
            <div className="panel-head">
              <h2>测评报告</h2>
            </div>
            {analyzed ? (
              <AnalysisDetail analysis={analyzed} />
            ) : (
              <p className="muted">输入姓名后点击「开始测名」，查看多维度打分与五格解析。</p>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
