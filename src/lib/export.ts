import { isDesktop } from './platform'

/** 导出工具：CSV（Excel 可直接打开） */

function triggerBrowserDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** 网页触发浏览器下载；桌面端弹出系统保存对话框。 */
export async function downloadBlob(filename: string, blob: Blob): Promise<void> {
  try {
    if (!isDesktop()) {
      triggerBrowserDownload(filename, blob)
      return
    }
    const { invoke } = await import('@tauri-apps/api/core')
    const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()))
    await invoke('save_download', { filename, bytes })
  } catch (error) {
    console.error(error)
    const message = error instanceof Error ? error.message : String(error)
    window.alert(`保存失败：${message}`)
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  void downloadBlob(filename, blob)
}

/**
 * Excel 打开 CSV 时会把长数字当数值（科学计数法 / 精度丢失），
 * 也会把「年-月-日」自动转成本地日期格式。写成 ="..." 强制按文本显示。
 */
function needsExcelText(cell: string): boolean {
  // 11 位及以上数字（手机号、银行卡、雪花 ID 等），身份证末位可为 X
  if (/^\d{11,}X?$/i.test(cell)) return true
  // 年-月-日
  if (/^\d{4}-\d{2}-\d{2}$/.test(cell)) return true
  return false
}

function escapeCsvCell(cell: string): string {
  if (needsExcelText(cell)) {
    // CSV 中公式文本的标准写法，Excel 显示为原文字符串
    return `"=""${cell.replace(/"/g, '""')}"""`
  }
  if (/[",\n\r]/.test(cell)) return `"${cell.replace(/"/g, '""')}"`
  return cell
}

/** 带 BOM，方便 Excel 正确识别 UTF-8 */
export function downloadCsv(filename: string, rows: string[][]) {
  const body = rows.map((r) => r.map((c) => escapeCsvCell(String(c ?? ''))).join(',')).join('\n')
  downloadTextFile(filename, `\uFEFF${body}`, 'text/csv;charset=utf-8')
}

export function stamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}
