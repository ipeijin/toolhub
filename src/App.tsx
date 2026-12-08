import { Suspense, lazy } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { isDesktop } from './lib/platform'
import { Analytics } from './components/Analytics'
import { Layout } from './components/Layout'

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
)
const IdNumberPage = lazy(() =>
  import('./pages/IdNumberPage').then((m) => ({ default: m.IdNumberPage })),
)
const IdVerifyPage = lazy(() =>
  import('./pages/IdVerifyPage').then((m) => ({ default: m.IdVerifyPage })),
)
const BankNumberPage = lazy(() =>
  import('./pages/BankNumberPage').then((m) => ({ default: m.BankNumberPage })),
)
const BankVerifyPage = lazy(() =>
  import('./pages/BankVerifyPage').then((m) => ({ default: m.BankVerifyPage })),
)
const JsonToolPage = lazy(() =>
  import('./pages/JsonToolPage').then((m) => ({ default: m.JsonToolPage })),
)
const QrToolPage = lazy(() =>
  import('./pages/QrToolPage').then((m) => ({ default: m.QrToolPage })),
)
const PasswordPage = lazy(() =>
  import('./pages/PasswordPage').then((m) => ({ default: m.PasswordPage })),
)
const XmlToolPage = lazy(() =>
  import('./pages/XmlToolPage').then((m) => ({ default: m.XmlToolPage })),
)
const Base64Page = lazy(() =>
  import('./pages/Base64Page').then((m) => ({ default: m.Base64Page })),
)
const DiffPage = lazy(() =>
  import('./pages/DiffPage').then((m) => ({ default: m.DiffPage })),
)
const TimestampPage = lazy(() =>
  import('./pages/TimestampPage').then((m) => ({ default: m.TimestampPage })),
)
const UrlToolPage = lazy(() =>
  import('./pages/UrlToolPage').then((m) => ({ default: m.UrlToolPage })),
)
const MobilePage = lazy(() =>
  import('./pages/MobilePage').then((m) => ({ default: m.MobilePage })),
)
const UsccPage = lazy(() =>
  import('./pages/UsccPage').then((m) => ({ default: m.UsccPage })),
)
const HashPage = lazy(() =>
  import('./pages/HashPage').then((m) => ({ default: m.HashPage })),
)
const JwtPage = lazy(() =>
  import('./pages/JwtPage').then((m) => ({ default: m.JwtPage })),
)
const IdGenPage = lazy(() =>
  import('./pages/IdGenPage').then((m) => ({ default: m.IdGenPage })),
)
const RegexPage = lazy(() =>
  import('./pages/RegexPage').then((m) => ({ default: m.RegexPage })),
)
const YamlJsonPage = lazy(() =>
  import('./pages/YamlJsonPage').then((m) => ({ default: m.YamlJsonPage })),
)
const InterestCalculatorPage = lazy(() =>
  import('./pages/InterestCalculatorPage').then((m) => ({
    default: m.InterestCalculatorPage,
  })),
)
const NamingPage = lazy(() =>
  import('./pages/NamingPage').then((m) => ({ default: m.NamingPage })),
)
const IbanPage = lazy(() =>
  import('./pages/IbanPage').then((m) => ({ default: m.IbanPage })),
)

function PageFallback() {
  return <p className="muted" style={{ padding: '2rem 0' }}>加载工具中…</p>
}

const Router = isDesktop() ? HashRouter : BrowserRouter

export default function App() {
  return (
    <Router>
      <Analytics />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="id-number" element={<IdNumberPage />} />
            <Route path="id-verify" element={<IdVerifyPage />} />
            <Route path="bank-number" element={<BankNumberPage />} />
            <Route path="bank-verify" element={<BankVerifyPage />} />
            <Route path="iban" element={<IbanPage />} />
            <Route path="json" element={<JsonToolPage />} />
            <Route path="xml" element={<XmlToolPage />} />
            <Route path="base64" element={<Base64Page />} />
            <Route path="qrcode" element={<QrToolPage />} />
            <Route path="password" element={<PasswordPage />} />
            <Route path="diff" element={<DiffPage />} />
            <Route path="timestamp" element={<TimestampPage />} />
            <Route path="url" element={<UrlToolPage />} />
            <Route path="mobile" element={<MobilePage />} />
            <Route path="uscc" element={<UsccPage />} />
            <Route path="hash" element={<HashPage />} />
            <Route path="jwt" element={<JwtPage />} />
            <Route path="id-gen" element={<IdGenPage />} />
            <Route path="regex" element={<RegexPage />} />
            <Route path="yaml" element={<YamlJsonPage />} />
            <Route path="interest-calc" element={<InterestCalculatorPage />} />
            <Route path="naming" element={<NamingPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </Router>
  )
}
