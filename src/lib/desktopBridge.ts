import { isDesktop } from './platform'
import { openExternal } from './toolNav'

/** Native clipboard and system-browser links. No-op in the website build. */
export function installDesktopIntegration(): void {
  if (!isDesktop()) return
  void installClipboard()
  document.addEventListener('click', onDocumentClick)
}

async function installClipboard(): Promise<void> {
  try {
    const { writeText } = await import('@tauri-apps/plugin-clipboard-manager')
    const clipboard = navigator.clipboard
    if (!clipboard) return
    clipboard.writeText = (text: string) => writeText(text)
  } catch (error) {
    console.error('桌面剪贴板初始化失败', error)
  }
}

function onDocumentClick(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const target = event.target
  if (!(target instanceof Element)) return
  const anchor = target.closest('a')
  if (!anchor) return
  const href = anchor.getAttribute('href')
  if (!href || !/^https?:\/\//i.test(href)) return
  event.preventDefault()
  openExternal(href)
}
