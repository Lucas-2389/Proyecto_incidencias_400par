import { Button } from '@/components/ui/button';
import { Suspense, lazy, useLayoutEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { SessionProvider, hasRole, useSession } from './lib/session';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Welcome from './pages/Welcome';
import Notifications from './components/layout/Notifications';
import AccountMenu from './components/layout/AccountMenu';
import NavigationIcon from './components/layout/NavigationIcon';
import './style.css';
import SectionHeader from './components/layout/SectionHeader';
import { ErrorBoundaryContent } from './components/shared/ui';
import { Toaster } from 'sonner';

const IncidentList = lazy(() => import('./pages/Incidents').then(module => ({default:module.IncidentList})));
const IncidentDetail = lazy(() => import('./pages/Incidents').then(module => ({default:module.IncidentDetail})));
const Organization = lazy(() => import('./pages/Organization'));
const Resources = lazy(() => import('./pages/Resources').then(module => ({default:module.Resources})));
const Directory = lazy(() => import('./pages/Directory'));
const History = lazy(() => import('./pages/History'));
const Profile = lazy(() => import('./pages/Profile'));

const MapView = lazy(() => import('./pages/MapView'));
const operational = ['SuperAdministrador', 'AdministradorInstitucional', 'Operador'];
const administrative = ['SuperAdministrador', 'AdministradorInstitucional'];

function Restricted({ roles, children }) {
  const { session } = useSession();
  if (!session) return <Navigate to="/login" replace />;
  if (!hasRole(session, ...roles)) return <Navigate to="/sin-acceso" replace />;
  if (hasRole(session, 'SuperAdministrador') && ['/personal', '/unidades'].includes(window.location.pathname)) return <Navigate to="/sin-acceso" replace />;
  return children;
}

function Shell({ children }) {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    // New modules start at the top; changing filters/search keeps the reading position.
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    document.querySelector('.main-area')?.scrollTo?.(0, 0);
  }, [pathname]);
  const [collapsed,setCollapsed] = useState(false);
  const [navigationOpen,setNavigationOpen] = useState(false);
  const { session } = useSession();
  const superAdmin = hasRole(session, 'SuperAdministrador');
  const sections = [
    ['SUPERVISIÓN', [['/', 'Dashboard'], ['/incidentes', 'Incidentes'], ['/mapa', 'Mapa'], ['/historial', 'Historial']]],
    ['ADMINISTRACIÓN', [['/instituciones', 'Instituciones'], ['/sedes', 'Sedes'], ['/cuentas', 'Cuentas y accesos'], ['/directorio', 'Contactos de emergencia']]],
    ['SISTEMA', [['/auditoria', 'Auditoría'], ['/configuracion', 'Configuración']]],
  ];
  const links = [
    ['/', '◫', 'Dashboard', operational],
    ['/incidentes', '▤', 'Incidentes', operational],
    ['/mapa', '◎', 'Mapa', operational],
    ['/instituciones', '▣', 'Sedes y accesos', administrative],
    ['/unidades', '▰', 'Unidades', administrative],
    ['/personal', '♙', 'Personal', administrative],
    ['/directorio', '☎', 'Contactos de emergencia', administrative],
    ['/historial', '↺', 'Historial', administrative],
  ];
  const section = '/' + pathname.split('/')[1];
  return <div className="app-shell ops-shell" data-section={section} data-collapsed={collapsed} data-nav-open={navigationOpen} onKeyDown={event=>{if(event.key==='Escape'){setNavigationOpen(false);event.currentTarget.querySelector('.admin-nav-toggle')?.focus();}}}><a className="admin-skip-link" href="#admin-main">Ir al contenido</a><aside id="admin-navigation" className="sidebar" onClick={event=>{if(event.target.closest('a'))setNavigationOpen(false);}}><Link className="brand" to="/"><span className="brand-symbol"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" /></span><span><strong>Centro de<br />operaciones</strong><small>Gestión de incidencias</small></span></Link>
    {superAdmin ? sections.map(([section, items]) => <div key={section}><div className="sidebar-label">{section}</div><nav aria-label={section}>{items.map(([path, label]) => <NavLink key={path} to={path} end={path === '/'} title={label} data-path={path} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><span className="nav-icon"><NavigationIcon path={path} /></span><span className="nav-label">{label}</span></NavLink>)}</nav></div>) : <><div className="sidebar-label">PLATAFORMA</div><nav aria-label="Navegación principal">{links.filter(([, , , roles]) => hasRole(session, ...roles)).map(([path, icon, label]) => <NavLink key={path} to={path} end={path === '/'} title={label} data-path={path} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><span className="nav-icon"><NavigationIcon path={path} /></span><span className="nav-label">{label}</span></NavLink>)}</nav></>}
    <div className="sidebar-footer"><div className="pilot">Gestión de incidencias</div><small>Ayacucho · Acceso institucional</small><small className="academic-pilot">Piloto académico. No reemplaza las líneas 105, 106 ni 116.</small></div></aside>
    {navigationOpen && <Button type="button" className="admin-nav-backdrop" aria-label="Cerrar navegación" onClick={()=>setNavigationOpen(false)}/>}
    <div className="main-area"><header className="topbar"><span className="topbar-signature" aria-hidden="true"/><Button type="button" variant="outline" size="lg" className="admin-nav-toggle" aria-label={navigationOpen ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={navigationOpen} aria-controls="admin-navigation" onClick={()=>setNavigationOpen(!navigationOpen)}><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>Menú</Button><SectionHeader institutionsLabel={superAdmin ? 'Instituciones' : 'Sedes y accesos'} collapsed={collapsed} onToggle={()=>setCollapsed(!collapsed)}/><div className="topbar-actions"><Notifications /><AccountMenu /></div></header><main id="admin-main" tabIndex={-1}>{children}</main></div>
    <Toaster position="top-right" richColors closeButton duration={3500} />
  </div>;
}

function AppRoutes() {
  const { session } = useSession();
  const secure = (roles, node) => <Restricted roles={roles}><Shell><Suspense fallback={<ErrorBoundaryContent loading />}>{node}</Suspense></Shell></Restricted>;
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/" element={session ? secure(operational, <Dashboard />) : <Welcome />} />
    <Route path="/incidentes" element={secure(operational, <IncidentList />)} />
    <Route path="/perfil" element={secure(operational, <Profile />)} />
    <Route path="/incidentes/:id" element={secure(operational, <IncidentDetail />)} />
    <Route path="/mapa" element={secure(operational, <Suspense fallback={<div className="loading">Cargando mapa…</div>}><MapView /></Suspense>)} />
    <Route path="/instituciones" element={secure(administrative, <Organization mode={hasRole(session, 'SuperAdministrador') ? 'institutions' : 'all'} />)} />
    <Route path="/sedes" element={secure(['SuperAdministrador'], <Organization mode="sites" />)} />
    <Route path="/cuentas" element={secure(['SuperAdministrador'], <Organization mode="accounts" />)} />
    <Route path="/auditoria" element={secure(['SuperAdministrador'], <History key="audit" audit />)} />
    <Route path="/configuracion" element={secure(['SuperAdministrador'], <div className="page-stack"><header className="page-intro"><h1>Configuración</h1><p>Administración del sistema</p></header><section className="configuration-summary"><h2>Configuración técnica</h2><p>Los parámetros de conexión, almacenamiento y seguridad se administran en el servidor. Este panel no permite editarlos.</p><Button asChild variant="outline" size="lg"><Link to="/perfil">Ir a Mi cuenta y seguridad</Link></Button></section></div>)} />
    <Route path="/unidades" element={secure(administrative, <Resources kind="units" />)} />
    <Route path="/personal" element={secure(administrative, <Resources kind="personnel" />)} />
    <Route path="/directorio" element={secure(administrative, <Directory />)} />
    <Route path="/historial" element={secure(administrative, <History key="history" />)} />
    <Route path="/sin-acceso" element={<div className="denied"><h1>Acceso no permitido</h1><p>Tu rol no permite abrir esta sección.</p><Link to="/">Volver al inicio</Link></div>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App({ client, Router = BrowserRouter }) {
  return <SessionProvider client={client}><Router><AppRoutes /></Router></SessionProvider>;
}
