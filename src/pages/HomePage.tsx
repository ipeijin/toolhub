import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TOOLS, filterTools } from '../data/tools'
import { isExternalTool, openTool } from '../lib/toolNav'
import './HomePage.css'

export function HomePage() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const results = useMemo(() => filterTools(query), [query])

  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        inputRef.current?.focus()
        return
      }

      if (/^[1-9]$/.test(e.key)) {
        const tool = TOOLS.find((t) => t.shortcut === e.key)
        if (tool) {
          e.preventDefault()
          openTool(tool, navigate)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <div className="home">
      <section className="home-hero">
        <p className="eyebrow">本地优先 · 打开即用</p>
        <h1>ToolHub</h1>
        <p className="lead">
          可搜索的工具目录。按 <kbd>/</kbd> 聚焦搜索，数字键直达，或 <kbd>⌘/Ctrl+K</kbd> 全局唤起。
        </p>
      </section>

      <div className="home-search">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索工具名称、分类或关键词…"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(i - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              const tool = results[active]
              if (tool) openTool(tool, navigate)
            }
          }}
        />
        <span className="home-search-meta">
          {results.length}/{TOOLS.length}
        </span>
      </div>

      <section className="home-cards">
        {results.map((t, index) => {
          const className = index === active ? 'home-card active' : 'home-card'
          const body = (
            <>
              <div className="home-card-top">
                <h2>{t.title}</h2>
                {t.external ? <kbd>外链</kbd> : t.shortcut ? <kbd>{t.shortcut}</kbd> : null}
              </div>
              <p>{t.desc}</p>
              <span className="home-card-cat">{t.category}</span>
            </>
          )
          if (isExternalTool(t)) {
            return (
              <a
                key={t.id}
                href={t.to}
                className={className}
                target="_blank"
                rel="noopener noreferrer"
                onMouseEnter={() => setActive(index)}
              >
                {body}
              </a>
            )
          }
          return (
            <Link
              key={t.id}
              to={t.to}
              className={className}
              onMouseEnter={() => setActive(index)}
            >
              {body}
            </Link>
          )
        })}
      </section>

      {results.length === 0 && <p className="muted">没有匹配的工具，试试「json」「校验」「二维码」</p>}
    </div>
  )
}
