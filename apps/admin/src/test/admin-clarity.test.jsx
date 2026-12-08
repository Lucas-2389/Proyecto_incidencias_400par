import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import History from '../pages/History';
import Organization from '../pages/Organization';
import Directory from '../pages/Directory';
import Dashboard from '../pages/Dashboard';
import { IncidentList } from '../pages/Incidents';

const { api, session } = vi.hoisted(() => ({ api: { request: vi.fn() }, session: { user: { roles: ['SuperAdministrador'] } } }));
vi.mock('../lib/session', () => ({ useSession: () => ({ api, session }) }));
const districts = ['Ayacucho', 'Carmen Alto', 'San Juan Bautista', 'Jesús Nazareno', 'Andrés Avelino Cáceres Dorregaray']
  .map((name, index) => ({ id: index + 1, name }));
const event = { id: 100, action: 'directory.update', recordType: 'directory', entityName: 'Central de emergencias',
  actorName: 'María Operadora', institutionName: 'Municipalidad', siteName: 'Base central', districtName: 'Ayacucho',
  createdAt: '2026-11-17T12:00:00Z', beforeData: { phone: '066111111' }, afterData: { phone: '066222222' } };
let sites;
let users;
let contacts;
let referralCenters;
let failUser;
let routingIncidents;

beforeEach(() => {
  session.user.roles = ['SuperAdministrador'];
  sites = []; users = []; contacts = []; referralCenters = [];
  failUser = false;
  routingIncidents = null;
  api.request.mockReset().mockImplementation(async (path, options = {}) => {
    const uri = new URL(path, 'http://test');
    if (uri.pathname === '/territory/districts') return districts;
    if (uri.pathname === '/territory/ayacucho/reference-boundaries') return { features: [] };
    if (uri.pathname === '/admin/institutions') return [{ id: 'institution', name: 'Municipalidad', type: 'municipalidad', active: true }];
    if (uri.pathname === '/admin/sites') {
      if (options.method === 'POST') {
        const body = JSON.parse(options.body);
        const site = { ...body, id: 'created-site', districtName: 'Ayacucho', active: true, territoryStatus: 'resolved' };
        sites.push(site); return site;
      }
      return structuredClone(sites);
    }
    if (uri.pathname === '/admin/referral-centers') {
      if (options.method === 'POST') { referralCenters.push({ ...JSON.parse(options.body), id: 'center-1', institutionId: 'institution', siteName: 'Central prueba', districtName: 'Ayacucho' }); return referralCenters.at(-1); }
      return structuredClone(referralCenters);
    }
    if (uri.pathname.startsWith('/admin/referral-centers/')) {
      const center = referralCenters[0];
      Object.assign(center, JSON.parse(options.body));
      return center;
    }
    if (uri.pathname === '/admin/users') {
      if (options.method === 'POST') {
        if (failUser) throw Object.assign(new Error('Correo ya registrado'), { status: 409 });
        const { password, ...body } = JSON.parse(options.body);
        users.push({ ...body, id: 'new-user', status: 'active' });
        return users.at(-1);
      }
      return structuredClone(users);
    }
    if (uri.pathname.startsWith('/admin/directory')) {
      if (options.method) return { id: 'contact', ...JSON.parse(options.body ?? '{}') };
      return contacts;
    }
    if (uri.pathname === '/admin/audit') {
      options.onResponse?.({ headers: new Headers({ 'X-Audit-Snapshot': '100', 'X-Has-More': 'true' }) });
      return [event];
    }
    if (uri.pathname === '/ops/stats') return { total: 2, averageAssignmentMinutes: 3.5 };
    if (uri.pathname === '/ops/incidents') return routingIncidents ?? Array.from({ length: 7 }, (_, index) => ({
      id: `recent-${index}`, categoryName: `Prueba reciente ${index}`, reference: `INC-${index}`, status: 'reported', priority: 'normal',
    }));
    if (uri.pathname === '/territory/districts' || uri.pathname === '/catalog/categories' || uri.pathname === '/admin/sites' || uri.pathname === '/admin/institutions') return [];
    throw new Error(`Ruta inesperada ${path}`);
  });
});
afterEach(cleanup);

it('historial muestra persona, registro, diferencias y conserva la instantánea al paginar', async () => {
  render(<MemoryRouter><History /></MemoryRouter>);
  await screen.findByText(/María Operadora/);
  fireEvent.click(screen.getByText('Ver cambio'));
  expect(screen.getByText('066111111')).toBeInTheDocument();
  expect(screen.getByText(/066222222/)).toBeInTheDocument();
  expect(screen.getByText('3.5 min')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  await waitFor(() => expect(api.request.mock.calls.some(([path]) => path.includes('offset=25') && path.includes('snapshotId=100'))).toBe(true));
  fireEvent.change(screen.getByLabelText('Buscar en eventos'), { target: { value: 'María' } });
  await waitFor(() => expect(api.request.mock.calls.some(([path]) => path.includes('q=Mar%C3%ADa') && path.includes('offset=0') && !path.includes('snapshotId'))).toBe(true));
});

it('crear usuario se recupera sobre la sede confirmada sin crear otra sede', async () => {
  render(<MemoryRouter><Organization /></MemoryRouter>);
  await screen.findAllByRole('option', { name: 'Ayacucho' });
  fireEvent.click(screen.getByRole('button', { name: 'Registrar sede' }));
  fireEvent.change(screen.getByLabelText('Institución'), { target: { value: 'institution' } });
  fireEvent.change(screen.getByLabelText('Nombre de sede'), { target: { value: 'Base nueva' } });
  fireEvent.change(screen.getByLabelText('Latitud'), { target: { value: '-13.16' } });
  fireEvent.change(screen.getByLabelText('Longitud'), { target: { value: '-74.22' } });
  fireEvent.click(screen.getByRole('button', { name: 'Agregar sede' }));
  await screen.findByRole('heading', { name: /Usuarios con acceso · Base nueva/ });
  fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta para esta sede' }));
  fireEvent.change(screen.getByLabelText('Nombre del usuario'), { target: { value: 'Operadora nueva' } });
  fireEvent.change(screen.getByLabelText('Correo de acceso'), { target: { value: 'nueva@example.invalid' } });
  fireEvent.change(screen.getByLabelText(/Contraseña inicial/), { target: { value: 'password-test-long' } });
  failUser = true;
  fireEvent.click(screen.getByRole('button', { name: 'Crear usuario para esta sede' }));
  await screen.findByText(/Sede creada. Usuario pendiente/);
  failUser = false;
  fireEvent.click(screen.getByRole('button', { name: 'Crear usuario para esta sede' }));
  await screen.findByText('Operadora nueva');
  expect(api.request.mock.calls.filter(([path, options]) => path === '/admin/sites' && options?.method === 'POST')).toHaveLength(1);
  const writes = api.request.mock.calls.filter(([path, options]) => path === '/admin/users' && options?.method === 'POST');
  expect(JSON.parse(writes.at(-1)[1].body)).toMatchObject({ siteId: 'created-site', institutionId: 'institution', role: 'AdministradorInstitucional' });
});

it('superadministrador configura una sede activa como central para un distrito', async () => {
  sites = [{ id: 'site-central', institutionId: 'institution', name: 'Central operativa', districtId: 1,
    districtName: 'Ayacucho', active: true, territoryStatus: 'resolved' }];
  render(<MemoryRouter><Organization mode="sites" /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Ver sede Central operativa' }));
  fireEvent.click(screen.getByRole('button', { name: 'Central de derivación' }));
  fireEvent.click(screen.getByText(/Central de derivación ·/));
  fireEvent.click(screen.getByRole('checkbox', { name: /Central principal en este distrito/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Agregar ámbito de derivación' }));
  await screen.findByText(/Central configurada/);
  expect(api.request.mock.calls.some(([path, options]) => path === '/admin/referral-centers' && options?.method === 'POST'
    && JSON.parse(options.body).isPrimary === true && JSON.parse(options.body).districtId === 1)).toBe(true);
});

it('contactos permiten corregir los datos publicados desde el formulario', async () => {
  contacts = [{ id: 'contact', name: 'Base local', phone: '066111111', scope: 'local', districtId: 1,
    institutionId: 'institution', districtName: 'Ayacucho', active: true }];
  render(<MemoryRouter><Directory /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Editar contacto' }));
  fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: '066333333' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  await screen.findByText('Contacto actualizado.');
  expect(api.request.mock.calls.some(([path, options]) => path === '/admin/directory/contact' && options?.method === 'PATCH' && JSON.parse(options.body).phone === '066333333')).toBe(true);
});

it('una respuesta anterior no sustituye los resultados del filtro actual', async () => {
  let resolveOld;
  const original = api.request.getMockImplementation();
  api.request.mockImplementation((path, options) => {
    if (path.startsWith('/admin/audit') && !path.includes('q=')) return new Promise((resolve) => { resolveOld = resolve; });
    return original(path, options);
  });
  render(<MemoryRouter><History /></MemoryRouter>);
  await screen.findByRole('option', { name: 'Andrés Avelino Cáceres Dorregaray' });
  fireEvent.change(screen.getByLabelText('Buscar en eventos'), { target: { value: 'María' } });
  await screen.findByText(/María Operadora/);
  await act(async () => resolveOld([{ ...event, actorName: 'Respuesta anterior' }]));
  expect(screen.queryByText(/Respuesta anterior/)).not.toBeInTheDocument();
});

it('Dashboard aplica el mismo distrito a métricas y a seis incidentes recientes', async () => {
  render(<MemoryRouter><Dashboard /></MemoryRouter>);
  await screen.findByText('Prueba reciente 0');
  expect(screen.queryByText('Prueba reciente 6')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Distrito'), { target: { value: '3' } });
  await waitFor(() => {
    expect(api.request.mock.calls.some(([path]) => path.startsWith('/ops/stats?') && path.includes('districtId=3'))).toBe(true);
    expect(api.request.mock.calls.some(([path]) => path.startsWith('/ops/incidents?') && path.includes('districtId=3'))).toBe(true);
  });
});

it('el superadministrador filtra incidentes sin receptor y ve el motivo', async () => {
  routingIncidents = [{ id: 'unrouted', categoryName: 'Incendio', reference: 'INC-SIN-RECEPTOR', status: 'reported', priority: 'high',
    exception: true, routingStatus: 'unrouted', exceptionReason: 'no_authorized_personnel' }];
  render(<MemoryRouter><IncidentList /></MemoryRouter>);
  await screen.findByText('INC-SIN-RECEPTOR');
  expect(screen.getByText(/falta personal institucional activo autorizado/)).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('Sin receptor institucional'));
  await waitFor(() => expect(api.request.mock.calls.some(([path]) => path.includes('/ops/incidents?') && path.includes('exception=true'))).toBe(true));
});

it('el administrador institucional administra operadores desde su sede', async () => {
  session.user.roles = ['AdministradorInstitucional'];
  sites = [{ id: 'existing-site', institutionId: 'institution', name: 'Base central', districtId: 1,
    districtName: 'Ayacucho', territoryStatus: 'resolved', active: true, location: { latitude: -13.16, longitude: -74.22 } }];
  render(<MemoryRouter initialEntries={['/instituciones?siteId=existing-site']}><Organization /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Crear cuenta para esta sede' }));
  await screen.findByRole('button', { name: 'Crear usuario para esta sede' });
  expect(screen.getByText('Distrito confirmado por ubicación · Activa')).toBeInTheDocument();
  expect(screen.getByLabelText('Rol').options).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Agregar institución' })).not.toBeInTheDocument();
});

it('una confirmación de usuario perdida se recupera sin duplicar el alta', async () => {
  sites = [{ id: 'existing-site', institutionId: 'institution', name: 'Base central', districtId: 1,
    active: true, location: { latitude: -13.16, longitude: -74.22 } }];
  const original = api.request.getMockImplementation();
  api.request.mockImplementation(async (path, options = {}) => {
    const result = await original(path, options);
    if (path === '/admin/users' && options.method === 'POST') throw new TypeError('Respuesta perdida');
    return result;
  });
  render(<MemoryRouter initialEntries={['/instituciones?siteId=existing-site']}><Organization /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Crear cuenta para esta sede' }));
  await screen.findByRole('button', { name: 'Crear usuario para esta sede' });
  fireEvent.change(screen.getByLabelText('Nombre del usuario'), { target: { value: 'Operadora recuperada' } });
  fireEvent.change(screen.getByLabelText('Correo de acceso'), { target: { value: 'recuperada@example.invalid' } });
  fireEvent.change(screen.getByLabelText(/Contraseña inicial/), { target: { value: 'password-test-long' } });
  fireEvent.click(screen.getByRole('button', { name: 'Crear usuario para esta sede' }));
  fireEvent.click(screen.getByRole('button', { name: /Creando usuario/ }));
  await screen.findByText('Usuario creado. Se recuperó la confirmación del servidor.');
  expect(api.request.mock.calls.filter(([path, options]) => path === '/admin/users' && options?.method === 'POST')).toHaveLength(1);
});

 it('directorio de sedes pagina, filtra y abre detalle sin formularios masivos', async () => {
 sites = Array.from({length:12},(_,i)=>({id:`s-${i}`,institutionId:'institution',name:`Sede ${i}`,districtId:1,districtName:'Ayacucho',active:true}));
 render(<MemoryRouter><Organization mode="sites" /></MemoryRouter>);
 await screen.findByRole('button',{name:'Ver sede Sede 0'});
 expect(screen.queryByRole('button',{name:'Guardar sede'})).not.toBeInTheDocument();
 expect(screen.getByText('12 sedes · Página 1 de 2')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Siguiente'}));
 expect(screen.getByRole('button',{name:'Ver sede Sede 11'})).toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Buscar sede'),{target:{value:'Sede 3'}});
 fireEvent.click(screen.getByRole('button',{name:'Ver sede Sede 3'}));
 expect(screen.getByRole('button',{name:'Editar sede'})).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Cobertura'})).toBeInTheDocument();
 });
it('contactos filtra publicaciones por nombre, ámbito y estado sin cargar validación de sedes',async()=>{
 contacts=[{id:'a',name:'Central local',phone:'066111111',scope:'local',institutionId:'institution',active:true},{id:'b',name:'Central nacional',phone:'105',scope:'national',active:true},{id:'c',name:'Contacto retirado',phone:'066222222',scope:'local',active:false}];
 render(<MemoryRouter><Directory/></MemoryRouter>);
 await screen.findByText('Central local');
 expect(screen.queryByText('Contacto retirado')).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Buscar contacto'),{target:{value:'105'}});
 expect(screen.getByText('Central nacional')).toBeInTheDocument();expect(screen.queryByText('Central local')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Restablecer filtros'}));
 fireEvent.change(screen.getByLabelText('Publicación'),{target:{value:'inactive'}});
 expect(screen.getByText('Contacto retirado')).toBeInTheDocument();expect(screen.queryByText('Central nacional')).not.toBeInTheDocument();
 expect(screen.queryByText('Validación de sedes')).not.toBeInTheDocument();
});
it('cancelar la desactivación de una cuenta conserva su acceso sin enviar cambios',async()=>{
 sites=[{id:'existing-site',institutionId:'institution',name:'Base central',districtId:1,active:true}];
 users=[{id:'user-access',name:'Administradora de sede',email:'admin@example.invalid',role:'AdministradorInstitucional',siteName:'Base central',status:'active'}];
 render(<MemoryRouter initialEntries={['/cuentas?siteId=existing-site']}><Organization mode="accounts"/></MemoryRouter>);
 fireEvent.click(await screen.findByRole('button',{name:'Gestionar acceso'}));
 fireEvent.click(await screen.findByRole('button',{name:'Desactivar acceso'}));
 expect(screen.getByRole('dialog',{name:'¿Desactivar este acceso?'})).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Cancelar',exact:true}));
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 expect(api.request.mock.calls.filter(([path,options])=>path==='/admin/users/user-access' && options?.method)).toHaveLength(0);
});
it('Cuentas muestra una tabla de sedes y abre sus accesos en una vista separada',async()=>{
 sites=[{id:'site-table',institutionId:'institution',name:'Base de cuentas',districtName:'Ayacucho',active:true}];
 render(<MemoryRouter><Organization mode="accounts"/></MemoryRouter>);
 expect(await screen.findByRole('table')).toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Crear cuenta para esta sede'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Gestionar cuentas de Base de cuentas'}));
 await screen.findByRole('button',{name:'Crear cuenta para esta sede'});
 expect(screen.queryByRole('table',{name:'Accesos por sede'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Volver a las sedes'}));
 expect(screen.getByRole('table')).toBeInTheDocument();
});
it('contactos vuelve a la primera página al filtrar y conserva resultados', async () => {
  contacts = Array.from({length:25},(_,i)=>({id:`contact-${i}`,name:`Contacto ${String(i).padStart(2,'0')}`,phone:'116',active:true,scope:'national'}));
  render(<MemoryRouter><Directory /></MemoryRouter>);
  await screen.findByText('Contacto 00');
  fireEvent.click(screen.getByRole('button',{name:'Siguiente'}));
  expect(screen.getByText('Contacto 12')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Buscar contacto'),{target:{value:'Contacto 0'}});
  expect(await screen.findByText('Contacto 00')).toBeInTheDocument();
  expect(screen.queryByText('Contacto 12')).not.toBeInTheDocument();
});
it('reintentar llamada idéntica reutiliza clave y bloquea envío simultáneo', async () => {
  session.user.roles=['Operador'];
  const base=api.request.getMockImplementation();
  let rejectSend;const writes=[];
  api.request.mockImplementation((path,options={})=>{
    if(path==='/catalog/categories')return Promise.resolve([{id:1,name:'Incendio'}]);
    if(path==='/admin/sites')return Promise.resolve([{id:'site',institutionId:'institution',name:'Sede prueba'}]);
    if(path==='/ops/incidents/phone'){writes.push(options);return new Promise((resolve,reject)=>{rejectSend=reject;});}
    return base(path,options);
  });
  render(<MemoryRouter><IncidentList /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button',{name:/Registrar llamada/}));
  await screen.findByRole('option',{name:'Incendio'});
  fireEvent.change(screen.getByLabelText('Institución'),{target:{value:'institution'}});
  fireEvent.change(screen.getByLabelText('Sede'),{target:{value:'site'}});
  fireEvent.change(screen.getByLabelText('Categoría'),{target:{value:'1'}});
  fireEvent.change(screen.getByLabelText('Descripción'),{target:{value:'Reporte sintético de prueba'}});
  const form=screen.getByRole('button',{name:'Guardar reporte'}).closest('form');
  fireEvent.submit(form);fireEvent.submit(form);
  expect(writes).toHaveLength(1);
  expect(screen.getByRole('button',{name:'Enviando reporte…'})).toBeDisabled();
  await act(async()=>rejectSend(new Error('Conexión interrumpida')));
  fireEvent.submit(form);expect(writes).toHaveLength(2);
  expect(writes[1].headers['Idempotency-Key']).toBe(writes[0].headers['Idempotency-Key']);
  expect(writes[1].body).toBe(writes[0].body);
  expect(writes[1].headers['Idempotency-Key'].length).toBeLessThanOrEqual(128);
  await act(async()=>rejectSend(new Error('Conexión interrumpida')));
});
