import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import cityCode from '../data/city_code.json'
import { RegionCascader } from '../components/RegionCascader'
import { listAreaCodes } from '../lib/areaLookup'
import { describeBirth } from '../lib/birthInfo'
import { generateChineseName } from '../lib/chineseName'
import { downloadCsv, stamp } from '../lib/export'
import { ageToBirthday, generateUniqueIdNumber, type Sex } from '../lib/idNumber'
import type { RegionNode } from '../lib/types'
import './tool.css'
import './PasswordPage.css'

const regions = cityCode as RegionNode[]
const ALL_AREA_CODES = listAreaCodes(regions)
const AGE_PRESETS = [18, 25, 30, 40, 50, 60] as const
/** 每个周岁年龄对应的可区分生日数（与 birthdayFromAgeRange 的 offset 0–364 一致） */
const DAYS_PER_AGE = 365
const SEQ_PER_SEX = 500

type RegionMode = 'random' | 'fixed'
type SexOption = Sex | '随机'
type BirthMode = 'date' | 'age' | 'random'

interface IdResult {
  id: string
  name?: string
  sex: Sex
  year: number
  month: number
  day: number
}

function resolveSex(option: SexOption): Sex {
  if (option === '随机') return Math.random() < 0.5 ? '男' : '女'
  return option
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function randomInt(min: number, max: number) {
  const lo = Math.ceil(min)
  const hi = Math.floor(max)
  return Math.floor(Math.random() * (hi - lo + 1)) + lo
}

function normalizeAgeRange(minAge: number, maxAge: number) {
  const min = clamp(Math.min(minAge, maxAge), 0, 120)
  const max = clamp(Math.max(minAge, maxAge), 0, 120)
  return { min, max }
}

/** 按周岁年龄范围随机一个合法生日 */
function birthdayFromAgeRange(minAge: number, maxAge: number): {
  year: number
  month: number
  day: number
} {
  const { min, max } = normalizeAgeRange(minAge, maxAge)
  const age = randomInt(min, max)
  const offset = randomInt(0, DAYS_PER_AGE - 1)
  return ageToBirthday(age, offset)
}

function countBirthdays(birthMode: BirthMode, ageMin: number, ageMax: number): number {
  if (birthMode === 'date') return 1
  if (birthMode === 'age') {
    const { min, max } = normalizeAgeRange(ageMin, ageMax)
    return (max - min + 1) * DAYS_PER_AGE
  }
  // random：18–60 周岁
  return (60 - 18 + 1) * DAYS_PER_AGE
}

/** 大数字可读化：12345 → 1.2 万 */
function formatCount(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '0'
  if (n >= 1e8) {
    const yi = n / 1e8
    return `${yi >= 100 ? yi.toFixed(0) : yi.toFixed(yi >= 10 ? 1 : 2)} 亿`
  }
  if (n >= 1e4) {
    const wan = n / 1e4
    return `${wan >= 100 ? wan.toFixed(0) : wan.toFixed(wan >= 10 ? 1 : 2)} 万`
  }
  return String(Math.floor(n))
}

export function IdNumberPage() {
  const defaultRegion = useMemo(() => {
    const p = regions[0]
    const c = p?.children?.[0]
    const a = c?.children?.[0]
    return [p?.value ?? '110000', c?.value ?? '110100', a?.value ?? '110101']
  }, [])

  const [regionMode, setRegionMode] = useState<RegionMode>('random')
  const [region, setRegion] = useState<string[]>(defaultRegion)
  const [birthMode, setBirthMode] = useState<BirthMode>('random')
  const [year, setYear] = useState(1990)
  const [month, setMonth] = useState(4)
  const [day, setDay] = useState(27)
  const [ageMin, setAgeMin] = useState(18)
  const [ageMax, setAgeMax] = useState(45)
  const [sexOption, setSexOption] = useState<SexOption>('随机')
  const [count, setCount] = useState(10)
  const [withName, setWithName] = useState(true)
  const [results, setResults] = useState<IdResult[]>([])
  const [birthTitle, setBirthTitle] = useState('')
  const [birthDetail, setBirthDetail] = useState('')
  const [busy, setBusy] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const idTextRefs = useRef<Map<string, HTMLSpanElement>>(new Map())

  const fixedAreaCode = region[2] ?? region[1] ?? region[0] ?? '110101'

  const capacityInfo = useMemo(() => {
    const areaN = regionMode === 'random' ? ALL_AREA_CODES.length : 1
    const birthN = countBirthdays(birthMode, ageMin, ageMax)
    const seqN = sexOption === '随机' ? SEQ_PER_SEX * 2 : SEQ_PER_SEX
    const capacity = areaN * birthN * seqN
    return { areaN, birthN, seqN, capacity: Math.max(1, capacity) }
  }, [regionMode, birthMode, ageMin, ageMax, sexOption])

  const maxCount = capacityInfo.capacity

  useEffect(() => {
    setCount((c) => clamp(Math.floor(Number(c)) || 1, 1, maxCount))
  }, [maxCount])

  const pickBirthday = (): { year: number; month: number; day: number } => {
    if (birthMode === 'date') return { year, month, day }
    if (birthMode === 'age') return birthdayFromAgeRange(ageMin, ageMax)
    return birthdayFromAgeRange(18, 60)
  }

  const pickAreaCode = (): string => {
    if (regionMode === 'fixed') return fixedAreaCode
    return ALL_AREA_CODES[randomInt(0, ALL_AREA_CODES.length - 1)] ?? fixedAreaCode
  }

  const buildList = (): IdResult[] => {
    const n = clamp(Math.floor(Number(count)) || 1, 1, maxCount)
    const list: IdResult[] = []
    const used = new Set<string>()
    const maxAttempts = Math.max(200, n * 4)

    for (let i = 0; i < n; i++) {
      let id: string | null = null
      let sex: Sex = '男'
      let b = { year, month, day }
      let area = fixedAreaCode

      for (let attempt = 0; attempt < maxAttempts && !id; attempt++) {
        sex = resolveSex(sexOption)
        b = pickBirthday()
        area = pickAreaCode()
        id = generateUniqueIdNumber(area, b.year, b.month, b.day, sex, used)
      }

      if (!id) break
      used.add(id)
      list.push({
        id,
        sex,
        year: b.year,
        month: b.month,
        day: b.day,
        name: withName ? generateChineseName(sex) : undefined,
      })
    }
    return list
  }

  const flashCopied = (key: string) => {
    setCopiedKey(key)
    window.setTimeout(() => {
      setCopiedKey((cur) => (cur === key ? null : cur))
    }, 1200)
  }

  const selectIdText = (id: string) => {
    const el = idTextRefs.current.get(id)
    if (!el) return
    const range = document.createRange()
    range.selectNodeContents(el)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }

  const copyText = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text)
    flashCopied(key)
  }

  const generate = async () => {
    const n = clamp(Math.floor(Number(count)) || 1, 1, maxCount)
    if (n !== count) setCount(n)
    const list = buildList()
    if (!list.length) return
    setBusy(true)
    setResults(list)
    setSelectedId(null)
    setCopiedKey(null)
    const first = list[0]!
    try {
      const info = await describeBirth(first.year, first.month, first.day)
      setBirthTitle(
        birthMode === 'date'
          ? info.title
          : `示例（结果中第 1 条）：${info.title}`,
      )
      setBirthDetail(info.detail)
    } finally {
      setBusy(false)
    }
  }

  const copyAll = async () => {
    if (!results.length) return
    const text = results
      .map((r) => (r.name ? `${r.name}\t${r.id}` : r.id))
      .join('\n')
    await copyText(text, 'all')
  }

  const copySelected = async () => {
    const item = results.find((r) => r.id === selectedId)
    if (!item) return
    selectIdText(item.id)
    await copyText(item.id, item.id)
  }

  const exportCsv = () => {
    if (!results.length) return
    downloadCsv(`id-numbers-${stamp()}.csv`, [
      ['姓名', '身份证号', '性别', '生日'],
      ...results.map((r) => [
        r.name ?? '',
        r.id,
        r.sex,
        `${r.year}-${String(r.month).padStart(2, '0')}-${String(r.day).padStart(2, '0')}`,
      ]),
    ])
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>身份证号生成器</h1>
        <p>地区、出生日期、性别默认随机；可生成数量随当前条件组合的穷举上限动态变化。</p>
      </header>

      <div className="tool-grid id-number-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>生成条件</h2>
            <button type="button" className="btn primary" onClick={() => void generate()}>
              生成
            </button>
          </div>

          <div className="field">
            <span>地区</span>
            <div className="segment" role="group" aria-label="地区模式">
              <button
                type="button"
                className={regionMode === 'random' ? 'segment-item active' : 'segment-item'}
                onClick={() => setRegionMode('random')}
              >
                随机
              </button>
              <button
                type="button"
                className={regionMode === 'fixed' ? 'segment-item active' : 'segment-item'}
                onClick={() => setRegionMode('fixed')}
              >
                指定地区
              </button>
            </div>
          </div>

          {regionMode === 'fixed' ? (
            <label className="field">
              <span>选择地区</span>
              <RegionCascader data={regions} value={region} onChange={(codes) => setRegion(codes)} />
            </label>
          ) : (
            <p className="hint">每条结果从收录的 {ALL_AREA_CODES.length} 个区县码中随机。</p>
          )}

          <div className="field">
            <span>出生日期</span>
            <div className="segment" role="group" aria-label="出生日期模式">
              <button
                type="button"
                className={birthMode === 'random' ? 'segment-item active' : 'segment-item'}
                onClick={() => setBirthMode('random')}
              >
                随机
              </button>
              <button
                type="button"
                className={birthMode === 'age' ? 'segment-item active' : 'segment-item'}
                onClick={() => setBirthMode('age')}
              >
                指定年龄
              </button>
              <button
                type="button"
                className={birthMode === 'date' ? 'segment-item active' : 'segment-item'}
                onClick={() => setBirthMode('date')}
              >
                指定日期
              </button>
            </div>
          </div>

          {birthMode === 'date' && (
            <label className="field inline">
              <span>具体日期</span>
              <div className="ymd">
                <input
                  type="number"
                  min={1900}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                />
                <em>年</em>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                />
                <em>月</em>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={day}
                  onChange={(e) => setDay(Number(e.target.value))}
                />
                <em>日</em>
              </div>
            </label>
          )}

          {birthMode === 'age' && (
            <>
              <label className="field inline">
                <span>年龄范围</span>
                <div className="ymd">
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={ageMin}
                    onChange={(e) => setAgeMin(Number(e.target.value))}
                  />
                  <em>至</em>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={ageMax}
                    onChange={(e) => setAgeMax(Number(e.target.value))}
                  />
                  <em>周岁</em>
                </div>
              </label>
              <div className="preset-row" role="group" aria-label="年龄快捷选项">
                {AGE_PRESETS.map((age) => {
                  const selected = ageMin === age && ageMax === age
                  return (
                    <button
                      key={age}
                      type="button"
                      className={selected ? 'btn soft' : 'btn ghost'}
                      aria-pressed={selected}
                      onClick={() => {
                        setAgeMin(age)
                        setAgeMax(age)
                      }}
                    >
                      {age}岁
                    </button>
                  )
                })}
                {(() => {
                  const selected = ageMin === 18 && ageMax === 45
                  return (
                    <button
                      type="button"
                      className={selected ? 'btn soft' : 'btn ghost'}
                      aria-pressed={selected}
                      onClick={() => {
                        setAgeMin(18)
                        setAgeMax(45)
                      }}
                    >
                      18–45
                    </button>
                  )
                })()}
              </div>
            </>
          )}

          {birthMode === 'random' && (
            <p className="hint">每条结果在 18–60 周岁范围内随机生日，互不相同。</p>
          )}

          <div className="field">
            <span>性别</span>
            <div className="segment" role="group" aria-label="性别">
              {(['随机', '男', '女'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={sexOption === item ? 'segment-item active' : 'segment-item'}
                  onClick={() => setSexOption(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <label className="field inline">
            <span>生成数量</span>
            <div className="ymd">
              <input
                type="number"
                min={1}
                max={maxCount}
                value={count}
                onChange={(e) => {
                  const raw = e.target.value
                  if (raw === '') {
                    setCount(1)
                    return
                  }
                  setCount(clamp(Math.floor(Number(raw)) || 1, 1, maxCount))
                }}
              />
              <em>个（1–{formatCount(maxCount)}）</em>
            </div>
          </label>
          <p className="hint id-capacity-hint">
            当前条件穷举上限：{capacityInfo.areaN.toLocaleString('zh-CN')} 地区 ×{' '}
            {capacityInfo.birthN.toLocaleString('zh-CN')} 生日 × {capacityInfo.seqN} 顺序码 ={' '}
            <strong>{maxCount.toLocaleString('zh-CN')}</strong>
            {maxCount >= 10_000 ? `（约 ${formatCount(maxCount)}）` : ''}
          </p>

          <button
            type="button"
            className={withName ? 'pwd-similar-toggle active' : 'pwd-similar-toggle'}
            style={{ marginTop: 0 }}
            onClick={() => setWithName((v) => !v)}
            aria-pressed={withName}
          >
            <span className="pwd-check-mark">{withName ? '✓' : ''}</span>
            <span className="pwd-check-text">
              <strong>同时生成姓名</strong>
              <em>按性别随机中文姓名</em>
            </span>
          </button>
        </section>

        <section className="panel results-panel id-results-panel">
          <div className="panel-head">
            <h2>结果列表{results.length ? ` · ${results.length}` : ''}</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={exportCsv} disabled={!results.length}>
                导出 CSV
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void copySelected()}
                disabled={!selectedId}
              >
                {copiedKey && selectedId && copiedKey === selectedId ? '已复制' : '复制选中'}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void copyAll()}
                disabled={!results.length}
              >
                {copiedKey === 'all' ? '已复制' : '复制全部'}
              </button>
            </div>
          </div>
          <ul className="result-list id-result-list">
            {results.length === 0 && <li className="muted">点击「生成」后显示</li>}
            {results.map((item) => {
              const active = selectedId === item.id
              const justCopied = copiedKey === item.id
              return (
                <li key={item.id}>
                  <div
                    className={
                      active
                        ? 'result-item id-result-item selected'
                        : 'result-item id-result-item'
                    }
                    role="option"
                    aria-selected={active}
                    tabIndex={0}
                    onClick={() => {
                      setSelectedId(item.id)
                      selectIdText(item.id)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedId(item.id)
                        selectIdText(item.id)
                      }
                    }}
                  >
                    {item.name && <span className="id-result-name">{item.name}</span>}
                    <span
                      className="id-result-code"
                      ref={(el) => {
                        if (el) idTextRefs.current.set(item.id, el)
                        else idTextRefs.current.delete(item.id)
                      }}
                      title="点击选中，可手动划选或点右侧复制"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedId(item.id)
                        selectIdText(item.id)
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation()
                        setSelectedId(item.id)
                        selectIdText(item.id)
                        void copyText(item.id, item.id)
                      }}
                    >
                      {item.id}
                    </span>
                    <em>
                      {item.sex} · {item.year}-{String(item.month).padStart(2, '0')}-
                      {String(item.day).padStart(2, '0')}
                    </em>
                    <button
                      type="button"
                      className="btn soft id-copy-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedId(item.id)
                        selectIdText(item.id)
                        void copyText(item.id, item.id)
                      }}
                    >
                      {justCopied ? '已复制' : '复制'}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="panel span-2">
          <div className="panel-head">
            <h2>生辰详情</h2>
            <Link to="/id-verify" className="btn ghost">
              去批量校验
            </Link>
          </div>
          <p className="muted">{busy ? '正在计算农历…' : birthTitle || '生成后显示干支 / 生肖 / 农历'}</p>
          <p className="birth-detail">{birthDetail}</p>
        </section>
      </div>
    </div>
  )
}
