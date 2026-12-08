import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import binCode from '../data/bin_code.json'
import {
  QUICK_BANKS,
  generateBankNumbers,
  getBinInfo,
  listBanks,
  type BankBinMap,
  type CardType,
} from '../lib/bankNumber'
import { downloadCsv, stamp } from '../lib/export'
import './tool.css'

const binMap = binCode as BankBinMap

export function BankNumberPage() {
  const banks = useMemo(() => listBanks(binMap), [])
  const [bankName, setBankName] = useState('工商银行')
  const [cardType, setCardType] = useState<CardType>('借记卡')
  const [results, setResults] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [binMeta, setBinMeta] = useState({ bin: '', cn: '', cardName: '' })

  const generate = (name: string, type: CardType) => {
    setBankName(name)
    setCardType(type)
    const info = getBinInfo(binMap, name, type)
    if (!info) {
      setResults([])
      setBinMeta({ bin: '', cn: '', cardName: '' })
      setMessage(`目前尚未收录「${name}」的「${type}」BIN，库会持续更新。`)
      return
    }
    const list = generateBankNumbers(info.bin, Number(info.cn), 14)
    setResults(list)
    setBinMeta({ bin: info.bin, cn: info.cn, cardName: info.card_name || '标准卡' })
    setMessage(`${name} · ${type} · ${info.card_name || '标准卡'} · BIN ${info.bin} · 长度 ${info.cn}`)
  }

  const copyAll = async () => {
    if (!results.length) return
    await navigator.clipboard.writeText(results.join('\n'))
  }

  const exportCsv = () => {
    if (!results.length) return
    downloadCsv(`bank-numbers-${stamp()}.csv`, [
      ['卡号', '银行', '类型', 'BIN', '卡名'],
      ...results.map((n) => [n, bankName, cardType, binMeta.bin, binMeta.cardName]),
    ])
  }

  return (
    <div className="tool-page">
      <header className="tool-hero">
        <h1>银行卡号生成器</h1>
        <p>基于银行 BIN + Luhn 算法生成测试卡号，覆盖常用银行借记卡 / 贷记卡。</p>
      </header>

      <div className="tool-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>常用银行</h2>
          </div>
          <div className="quick-banks">
            {QUICK_BANKS.map((name) => (
              <button
                key={name}
                type="button"
                className="btn outline"
                onClick={() => generate(name, '借记卡')}
              >
                {name}
              </button>
            ))}
          </div>
          <p className="hint">点击常用银行默认生成借记卡号</p>
        </section>

        <section className="panel results-panel tall">
          <div className="panel-head">
            <h2>结果列表</h2>
            <div className="preset-row">
              <button type="button" className="btn ghost" onClick={exportCsv} disabled={!results.length}>
                导出 CSV
              </button>
              <button type="button" className="btn ghost" onClick={copyAll} disabled={!results.length}>
                复制全部
              </button>
            </div>
          </div>
          <p className="meta">{message || '选择银行后生成'}</p>
          <ul className="result-list">
            {results.length === 0 && <li className="muted">暂无结果</li>}
            {results.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  className="result-item"
                  onClick={() => navigator.clipboard.writeText(item)}
                  title="点击复制"
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>银行信息</h2>
            <button
              type="button"
              className="btn primary"
              onClick={() => generate(bankName, cardType)}
            >
              生成
            </button>
          </div>
          <label className="field">
            <span>银行</span>
            <select value={bankName} onChange={(e) => setBankName(e.target.value)}>
              {banks.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>卡片类型</span>
            <div className="segment" role="group" aria-label="卡片类型">
              <button
                type="button"
                className={cardType === '借记卡' ? 'segment-item active' : 'segment-item'}
                onClick={() => setCardType('借记卡')}
              >
                借记卡
              </button>
              <button
                type="button"
                className={cardType === '贷记卡' ? 'segment-item active' : 'segment-item'}
                onClick={() => setCardType('贷记卡')}
              >
                贷记卡
              </button>
            </div>
          </label>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>更多</h2>
          </div>
          <p className="muted">单号 / 批量 Luhn 校验，以及国际 IBAN 测试号。</p>
          <div className="preset-row" style={{ marginTop: '0.75rem' }}>
            <Link to="/bank-verify" className="btn soft">
              银行卡校验
            </Link>
            <Link to="/iban" className="btn soft">
              IBAN 生成 / 校验
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
