import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TOOLS, filterTools, type ToolItem } from '../data/tools'
import { openTool } from '../lib/toolNav'
import './CommandPalette.css'

interface Props {
  open: boolean
  onClose: () => void
}

export function CommandPalette({ open, onClose }: Props) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const results = useMemo(() => filterTools(query), [query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActive(0)
    const t = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    setActive(0)
  }, [query])

  const go = (tool: ToolItem) => {
    openTool(tool, navigate)
    onClose()
  }

  if (!open) return null

  return (
    <div className="palette-backdrop" onClick={onClose} role="presentation">
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="搜索工具"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          className="palette-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索工具…（↑↓ 选择，Enter 打开，Esc 关闭）"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onClose()
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(i - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              const tool = results[active]
              if (tool) go(tool)
            }
          }}
        />
        <ul className="palette-list">
          {results.length === 0 && <li className="palette-empty">没有匹配的工具</li>}
          {results.map((tool, index) => (
            <li key={tool.id}>
              <button
                type="button"
                className={index === active ? 'palette-item active' : 'palette-item'}
                onMouseEnter={() => setActive(index)}
                onClick={() => go(tool)}
              >
                <span>
                  <strong>{tool.title}</strong>
                  <em>{tool.desc}</em>
                </span>
                <kbd>{tool.category}{tool.shortcut ? ` · ${tool.shortcut}` : ''}</kbd>
              </button>
            </li>
          ))}
        </ul>
        <div className="palette-hint">
          <span>共 {TOOLS.length} 个工具</span>
          <span>
            <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>K</kbd> 打开 · 首页数字键直达
          </span>
        </div>
      </div>
    </div>
  )
}
