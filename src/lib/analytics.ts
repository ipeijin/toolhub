import { isDesktop } from './platform'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

/** 只接受构建时传入的 Measurement ID。仓库里不写默认值，未配置则不请求统计服务。 */
const MEASUREMENT_ID = normalizeMeasurementId(import.meta.env.VITE_GA_MEASUREMENT_ID)

let initialized = false

function normalizeMeasurementId(value: unknown): string {
  if (typeof value !== 'string') return ''
  const id = value.trim()
  return /^G-[A-Z0-9]+$/i.test(id) ? id : ''
}

/** 加载 gtag。桌面端、以及未配置合法 Measurement ID 时为空操作。 */
export function initAnalytics() {
  if (isDesktop() || initialized || !MEASUREMENT_ID || typeof window === 'undefined') return
  if ('__TAURI_INTERNALS__' in window) return
  initialized = true

  window.dataLayer = window.dataLayer ?? []
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args)
  }
  window.gtag('js', new Date())
  window.gtag('config', MEASUREMENT_ID, { send_page_view: false })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
  document.head.appendChild(script)
}

/** SPA 路由切换时上报 page_view */
export function trackPageView(path: string, title?: string) {
  if (!MEASUREMENT_ID || !window.gtag) return
  window.gtag('event', 'page_view', {
    page_path: path,
    page_title: title ?? document.title,
    page_location: window.location.href,
  })
}

export function isAnalyticsEnabled() {
  return Boolean(MEASUREMENT_ID) && !isDesktop()
}
