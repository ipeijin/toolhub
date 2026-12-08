import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  TOOLS,
  findToolByPath,
  getPinnedTools,
  getToolsByCategory,
  type ToolItem,
} from '../data/tools'
import { isDesktop } from '../lib/platform'
import { isExternalTool, openTool } from '../lib/toolNav'
import { CommandPalette } from './CommandPalette'
import './Layout.css'

function isMac(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform)
}

export function Layout() {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const pinned = getPinnedTools()
  const groups = getToolsByCategory()
  const current = findToolByPath(location.pathname)
  const modKey = isMac() ? '⌘' : 'Ctrl'

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const go = (tool: ToolItem) => {
    openTool(tool, navigate)
    setMenuOpen(false)
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink to="/" className="brand" title="回首页">
          ToolHub
        </NavLink>

        <button
          type="button"
          className="search-trigger"
          onClick={() => {
            setPaletteOpen(true)
            setMenuOpen(false)
          }}
          aria-label="搜索工具"
        >
          <span className="search-trigger-icon" aria-hidden>
            ⌕
          </span>
          <span className="search-trigger-label">搜索工具…</span>
          <kbd>
            {modKey}K
          </kbd>
        </button>

        <div className="header-actions">
          <nav className="nav-pinned" aria-label="常用工具">
            {pinned.map((tool) =>
              isExternalTool(tool) ? (
                <a
                  key={tool.id}
                  href={tool.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nav-pill"
                  title={tool.desc}
                >
                  {shortLabel(tool)}
                </a>
              ) : (
                <NavLink
                  key={tool.id}
                  to={tool.to}
                  className={({ isActive }) => (isActive ? 'nav-pill active' : 'nav-pill')}
                  title={tool.desc}
                >
                  {shortLabel(tool)}
                </NavLink>
              ),
            )}
          </nav>

          <div className="nav-menu" ref={menuRef}>
            <button
              type="button"
              className={menuOpen ? 'nav-menu-btn active' : 'nav-menu-btn'}
              aria-expanded={menuOpen}
              aria-haspopup="true"
              onClick={() => setMenuOpen((v) => !v)}
            >
              全部工具
              <span className="nav-menu-caret" aria-hidden>
                ▾
              </span>
            </button>
            {menuOpen && (
              <div className="nav-dropdown" role="menu">
                <div className="nav-dropdown-head">
                  <strong>共 {TOOLS.length} 个工具</strong>
                  <button
                    type="button"
                    className="nav-dropdown-search"
                    onClick={() => {
                      setMenuOpen(false)
                      setPaletteOpen(true)
                    }}
                  >
                    搜索 {modKey}K
                  </button>
                </div>
                <div className="nav-dropdown-grid">
                  {groups.map((g) => (
                    <section key={g.category} className="nav-dropdown-group">
                      <h3>{g.category}</h3>
                      <ul>
                        {g.tools.map((tool) => {
                          const active = current?.id === tool.id
                          return (
                            <li key={tool.id}>
                              {isExternalTool(tool) ? (
                                <a
                                  href={tool.to}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="nav-dropdown-item"
                                  role="menuitem"
                                >
                                  <span>{tool.title}</span>
                                  <em>外链</em>
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  className={
                                    active ? 'nav-dropdown-item active' : 'nav-dropdown-item'
                                  }
                                  role="menuitem"
                                  onClick={() => go(tool)}
                                >
                                  <span>{tool.title}</span>
                                  {tool.shortcut ? <kbd>{tool.shortcut}</kbd> : null}
                                </button>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        仅供软件测试与开发联调，禁止用于任何违法用途。
        {isDesktop() ? '数据均在本机本地处理，不会上传。' : '数据均在浏览器本地生成。'}
      </footer>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}

function shortLabel(tool: ToolItem): string {
  const map: Record<string, string> = {
    'id-number': '身份证',
    json: 'JSON',
    qrcode: '二维码',
    hash: 'Hash',
    diff: 'Diff',
    password: '密码',
  }
  return map[tool.id] ?? tool.title
}
