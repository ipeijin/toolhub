import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { initAnalytics, isAnalyticsEnabled, trackPageView } from '../lib/analytics'

/** 在路由器内挂载，自动跟踪路由 page_view。桌面端不加载统计。 */
export function Analytics() {
  const location = useLocation()

  useEffect(() => {
    initAnalytics()
  }, [])

  useEffect(() => {
    if (!isAnalyticsEnabled()) return
    const path = `${location.pathname}${location.search}${location.hash}`
    trackPageView(path)
  }, [location.pathname, location.search, location.hash])

  return null
}
