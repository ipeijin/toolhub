import type { NavigateFunction } from 'react-router-dom'
import type { ToolItem } from '../data/tools'
import { isDesktop } from './platform'

export function isExternalTool(tool: ToolItem): boolean {
  return Boolean(tool.external) || /^https?:\/\//i.test(tool.to)
}

/** 网页新开标签；桌面端交给系统浏览器。 */
export function openExternal(url: string): void {
  if (isDesktop()) {
    void import('@tauri-apps/plugin-opener')
      .then(({ openUrl }) => openUrl(url))
      .catch((error: unknown) => {
        console.error('打开外部链接失败', error)
      })
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

/** 站内路由 navigate；外链离开应用。 */
export function openTool(tool: ToolItem, navigate: NavigateFunction) {
  if (isExternalTool(tool)) {
    openExternal(tool.to)
    return
  }
  navigate(tool.to)
}
