import type { Options as QrStylingOptions } from 'qr-code-styling'

export type DotType = NonNullable<NonNullable<QrStylingOptions['dotsOptions']>['type']>
export type CornerSquareType = NonNullable<
  NonNullable<QrStylingOptions['cornersSquareOptions']>['type']
>
export type CornerDotType = NonNullable<
  NonNullable<QrStylingOptions['cornersDotOptions']>['type']
>
export type ErrorLevel = 'L' | 'M' | 'Q' | 'H'

export interface BeautifyOptions {
  size: number
  margin: number
  dark: string
  light: string
  dotType: DotType
  cornerSquareType: CornerSquareType
  cornerDotType: CornerDotType
  errorLevel: ErrorLevel
  logoMargin: number
  logoSize: number
}

export const DOT_TYPES: { value: DotType; label: string }[] = [
  { value: 'square', label: '方块' },
  { value: 'dots', label: '圆点' },
  { value: 'rounded', label: '圆角' },
  { value: 'classy', label: '典雅' },
  { value: 'classy-rounded', label: '典雅圆角' },
  { value: 'extra-rounded', label: '超圆角' },
]

export const CORNER_SQUARE_TYPES: { value: CornerSquareType; label: string }[] = [
  { value: 'square', label: '方框' },
  { value: 'dot', label: '圆点' },
  { value: 'extra-rounded', label: '圆角' },
]

export const CORNER_DOT_TYPES: { value: CornerDotType; label: string }[] = [
  { value: 'square', label: '方块' },
  { value: 'dot', label: '圆点' },
]

export const DEFAULT_BEAUTIFY: BeautifyOptions = {
  size: 280,
  margin: 8,
  dark: '#0f1419',
  light: '#ffffff',
  dotType: 'rounded',
  cornerSquareType: 'extra-rounded',
  cornerDotType: 'dot',
  errorLevel: 'H',
  logoMargin: 4,
  logoSize: 0.35,
}

export interface StylePreset {
  id: string
  name: string
  desc: string
  options: BeautifyOptions
}

/** 一键套用的常用美化模板 */
export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'classic',
    name: '经典黑白',
    desc: '方块码点，适合印刷',
    options: {
      ...DEFAULT_BEAUTIFY,
      dark: '#111111',
      light: '#ffffff',
      dotType: 'square',
      cornerSquareType: 'square',
      cornerDotType: 'square',
    },
  },
  {
    id: 'soft',
    name: '圆角蓝',
    desc: '圆角码点，商务蓝',
    options: {
      ...DEFAULT_BEAUTIFY,
      dark: '#1d4ed8',
      light: '#eff6ff',
      dotType: 'rounded',
      cornerSquareType: 'extra-rounded',
      cornerDotType: 'dot',
    },
  },
  {
    id: 'ink',
    name: '水墨青',
    desc: '圆点码眼，清爽青',
    options: {
      ...DEFAULT_BEAUTIFY,
      dark: '#0f766e',
      light: '#f0fdfa',
      dotType: 'dots',
      cornerSquareType: 'dot',
      cornerDotType: 'dot',
    },
  },
  {
    id: 'sunset',
    name: '落日橙',
    desc: '典雅码点，暖色调',
    options: {
      ...DEFAULT_BEAUTIFY,
      dark: '#c2410c',
      light: '#fff7ed',
      dotType: 'classy-rounded',
      cornerSquareType: 'extra-rounded',
      cornerDotType: 'dot',
    },
  },
  {
    id: 'violet',
    name: '极光紫',
    desc: '超圆角，科技感',
    options: {
      ...DEFAULT_BEAUTIFY,
      dark: '#6d28d9',
      light: '#f5f3ff',
      dotType: 'extra-rounded',
      cornerSquareType: 'extra-rounded',
      cornerDotType: 'dot',
    },
  },
  {
    id: 'mono',
    name: '炭黑灰底',
    desc: '深色场景反色可读',
    options: {
      ...DEFAULT_BEAUTIFY,
      dark: '#e5e7eb',
      light: '#111827',
      dotType: 'rounded',
      cornerSquareType: 'extra-rounded',
      cornerDotType: 'square',
    },
  },
]

export function buildStylingOptions(
  data: string,
  options: BeautifyOptions,
  logoDataUrl?: string | null,
): QrStylingOptions {
  return {
    width: options.size,
    height: options.size,
    type: 'canvas',
    data,
    margin: options.margin,
    qrOptions: {
      errorCorrectionLevel: logoDataUrl ? 'H' : options.errorLevel,
    },
    image: logoDataUrl || undefined,
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: options.logoSize,
      margin: options.logoMargin,
      crossOrigin: 'anonymous',
    },
    dotsOptions: {
      color: options.dark,
      type: options.dotType,
    },
    backgroundOptions: {
      color: options.light,
    },
    cornersSquareOptions: {
      color: options.dark,
      type: options.cornerSquareType,
    },
    cornersDotOptions: {
      color: options.dark,
      type: options.cornerDotType,
    },
  }
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(',')
  const mime = meta?.match(/:(.*?);/)?.[1] ?? 'image/png'
  const binary = atob(b64 ?? '')
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

export function safeFilename(text: string, index: number): string {
  const base = text
    .trim()
    .slice(0, 40)
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '-')
  return `qr-${String(index + 1).padStart(3, '0')}-${base || 'item'}.png`
}

export async function fileToImageData(file: Blob): Promise<ImageData> {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 不可用')
  ctx.drawImage(bitmap, 0, 0)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

export async function urlToImageData(url: string): Promise<ImageData> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`图片下载失败：${res.status}`)
  const blob = await res.blob()
  return fileToImageData(blob)
}
