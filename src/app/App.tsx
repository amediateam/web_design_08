import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
// TODO: inferred from build (original routing and lazy loading not verified).
const Home = lazy(() => import('../pages/HomePage'))
const Legal = lazy(() => import('../pages/LegalPage'))
export default function App() {
  return <><aside className="notice">Independent recovery preview · not a live financial service</aside><Suspense fallback={<main role="status">Loading preview…</main>}><Routes><Route path="/" element={<Home/>}/><Route path="/legal" element={<Legal/>}/><Route path="*" element={<main className="shell"><h1>Page not recovered</h1><Link to="/">Home</Link></main>}/></Routes></Suspense></>
}
