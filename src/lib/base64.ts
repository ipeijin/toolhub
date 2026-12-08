import { downloadBlob } from './export'

/** Base64 编解码（浏览器本地，UTF-8 安全） */

export function stripDataUrl(input: string): { mime: string | null; data: string } {
  const trimmed = input.trim().replace(/\s+/g, '')
  const m = trimmed.match(/^data:([^;,]+)?(?:;charset=[^;,]+)?;base64,(.+)$/i)
  if (m) return { mime: m[1] || null, data: m[2]! }
  return { mime: null, data: trimmed }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const { data } = stripDataUrl(b64)
  if (!data) throw new Error('Base64 内容为空')
  try {
    const binary = atob(data)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return bytes
  } catch {
    throw new Error('Base64 解码失败：内容不是合法 Base64')
  }
}

export function encodeText(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text))
}

export function decodeText(b64: string): string {
  return new TextDecoder().decode(base64ToBytes(b64))
}

export function encodeBytes(bytes: Uint8Array): string {
  return bytesToBase64(bytes)
}

export function decodeBytes(b64: string): Uint8Array {
  return base64ToBytes(b64)
}

export function toDataUrl(mime: string, b64: string): string {
  const { data } = stripDataUrl(b64)
  return `data:${mime || 'application/octet-stream'};base64,${data}`
}

export function fileToBase64(file: File): Promise<{
  base64: string
  dataUrl: string
  mime: string
  name: string
  size: number
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '')
      const { mime, data } = stripDataUrl(dataUrl)
      resolve({
        base64: data,
        dataUrl,
        mime: mime || file.type || 'application/octet-stream',
        name: file.name,
        size: file.size,
      })
    }
    reader.readAsDataURL(file)
  })
}

export function downloadBytes(filename: string, bytes: Uint8Array, mime = 'application/octet-stream') {
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: mime,
  })
  void downloadBlob(filename, blob)
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

export function guessExt(mime: string): string {
  const map: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
    'application/pdf': 'pdf',
    'text/plain': 'txt',
    'application/json': 'json',
    'application/xml': 'xml',
    'text/xml': 'xml',
    'application/zip': 'zip',
  }
  return map[mime] || 'bin'
}
