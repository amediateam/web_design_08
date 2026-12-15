import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { unrecoveredPaths } from '../config/routes'
// TODO: inferred from build (original routing and lazy loading not verified).
const Home = lazy(() => import('../pages/HomePage'))
const Legal = lazy(() => import('../pages/LegalPage'))
const Unrecovered = lazy(() => import('../pages/UnrecoveredPage'))
const SceneLab = lazy(() => import('../recovery/SceneLab'))
const OracleLab = lazy(() => import('../recovery/v4/OracleLab'))
const GeometryLab = lazy(() => import('../recovery/v5/GeometryLab'))
const RuntimeLab = lazy(() => import('../recovery/v6/RuntimeLab'))
const VisualLab = lazy(() => import('../recovery/v7/VisualLab'))
export default function App() {
  return <><aside className="notice">Independent recovery preview · not a live financial service</aside><Suspense fallback={<main role="status">Loading preview…</main>}><Routes><Route path="/" element={<Home/>}/><Route path="/legal" element={<Legal/>}/>{unrecoveredPaths.map(path=><Route key={path} path={path} element={<Unrecovered/>}/>)}<Route path="/__recovery/scene" element={<SceneLab/>}/><Route path="/__recovery/oracle" element={<OracleLab/>}/><Route path="/__recovery/geometry" element={<GeometryLab/>}/><Route path="/__recovery/runtime" element={<RuntimeLab/>}/><Route path="/__recovery/visual" element={<VisualLab/>}/><Route path="*" element={<main className="shell"><h1>Page not recovered</h1><Link to="/">Home</Link></main>}/></Routes></Suspense></>
}
