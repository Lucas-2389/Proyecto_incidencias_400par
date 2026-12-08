import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DataTable } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/button';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSession } from '../lib/session';
import { queryString } from '../api/client';
import { Empty, ErrorBoundaryContent, Field, Notice, Panel, Pill, useRemote } from '../components/shared/ui';
import { institutionLabels } from '../lib/incidentLabels';
import DistrictField from '../components/territory/DistrictField';
import SiteReferenceRegistry from '../components/organization/SiteReferenceRegistry';
import SiteManager from '../components/organization/SiteManager';
import RegionalDistrictField from '../components/territory/RegionalDistrictField';
import { ActionPanel, ConfirmationDialog, FilterBar, FormActions, Pagination } from '../components/shared/AdminUI';
const LocationPicker = lazy(() => import('../components/territory/LocationPicker'));

const territorialLabels = { pending: 'Distrito pendiente', resolved: 'Distrito confirmado por ubicación',
  outside_coverage: 'Ubicación fuera de los límites cargados', boundary: 'En límite compartido',
  overlap: 'Ubicación en solapamiento', district_mismatch: 'Revisar distrito y ubicación' };

export function SiteForm({ site, institutions, onSaved, hideMap = false, location, onLocationChange, onCancel, onDirtyChange, section = 'all' }) {
  const { api } = useSession();
  const initial = { institutionId: site?.institutionId ?? '', name: site?.name ?? '', districtId: site?.districtId ?? '', address: site?.address ?? '', contactPhone: site?.contactPhone ?? '', latitude: site?.location?.latitude ?? '', longitude: site?.location?.longitude ?? '' };
  const [fields, setValues] = useState(initial);
  const values = { ...fields, ...location };
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const keys = section === 'information' ? ['name', 'contactPhone'] : section === 'location' ? ['districtId', 'address', 'latitude', 'longitude'] : Object.keys(initial);
  const dirty = keys.some(key => String(values[key] ?? '') !== String(initial[key] ?? ''));
  const valid = section === 'information' ? Boolean(values.name.trim()) : Boolean(values.institutionId && values.name.trim() && values.latitude !== '' && values.longitude !== '' && Number.isFinite(Number(values.latitude)) && Number.isFinite(Number(values.longitude)) && Math.abs(Number(values.latitude)) <= 90 && Math.abs(Number(values.longitude)) <= 180);
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);
  const update = (key, value) => {
    if (onLocationChange && ['latitude', 'longitude'].includes(key)) onLocationChange({ ...location, [key]: value });
    else setValues(current => ({ ...current, [key]: value }));
  };
  async function save(event) {
    event.preventDefault();
    if (saving || !valid || (site && !dirty)) return;
    if (section !== 'information' && (values.latitude === '' || values.longitude === '' || !Number.isFinite(Number(values.latitude)) || !Number.isFinite(Number(values.longitude)))) {
      setError('Selecciona la ubicación de la sede en el mapa o completa sus coordenadas.');
      return;
    }
    setSaving(true); setError('');
    try {
      const payload = section === 'information' ? { name: values.name, contactPhone: values.contactPhone || null } : { districtId: values.districtId ? Number(values.districtId) : null, address: values.address || null, location: { latitude: Number(values.latitude), longitude: Number(values.longitude) } };
      if (section === 'all') Object.assign(payload, { institutionId: values.institutionId, name: values.name, contactPhone: values.contactPhone || null });
      const result = await api.request(`/admin/sites${site ? `/${site.id}` : ''}`, { method: site ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      await onSaved(result);
      if (!site) setValues((current) => ({ ...current, name: '', address: '', contactPhone: '', latitude: '', longitude: '' }));
    } catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  return <form className="site-edit-form" onSubmit={save} aria-busy={saving}>
    <Notice kind="error">{error}</Notice>
    {section !== 'location' && <fieldset disabled={saving}><legend>Institución</legend><div className="site-form-grid">
      <Field label="Institución" hint={site ? 'La sede conserva su institución de origen.' : 'Selecciona la entidad a la que pertenece la sede.'}><span className="site-input-wrap">{site && <LockIcon/>}<select required aria-label="Institución" disabled={Boolean(site)} value={values.institutionId} onChange={event=>update('institutionId',event.target.value)}><option value="">Seleccionar institución</option>{institutions.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></span></Field>
      <Field label="Nombre de sede *"><input aria-label="Nombre de sede" required maxLength={200} placeholder="Ej: Sede central de Serenazgo" value={values.name} onChange={event=>update('name',event.target.value)}/></Field>
    </div></fieldset>}
    {section !== 'information' && <fieldset disabled={saving}><legend>Ubicación geográfica</legend>
      <RegionalDistrictField value={values.districtId} onChange={value=>update('districtId',value)} emptyLabel="Detectar por ubicación"/>
      <Field label="Dirección"><textarea rows={2} maxLength={300} placeholder="Ej: Av. Independencia 355, frente al complejo deportivo" value={values.address} onChange={event=>update('address',event.target.value)}/></Field>
      {!hideMap && <div className="site-location-picker"><p>Selecciona el edificio en el mapa. El punto no define su cobertura operativa.</p><Suspense fallback={<p>Cargando mapa…</p>}><LocationPicker latitude={values.latitude} longitude={values.longitude} onPick={(latitude,longitude)=>setValues(current=>({...current,latitude,longitude}))}/></Suspense></div>}
    </fieldset>}
    {section !== 'location' && <fieldset disabled={saving}><legend>Datos de contacto</legend><div className="site-form-grid">
      <Field label="Teléfono de sede" hint="Incluye el código de área si corresponde."><input type="tel" maxLength={40} placeholder="Ej: 066 234 567" value={values.contactPhone} onChange={event=>update('contactPhone',event.target.value)}/></Field>
    </div></fieldset>}
    {section !== 'information' && <details className="site-coordinate-fields"><summary><svg className="coordinate-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>Ingresar coordenadas manualmente</summary><div className="site-form-grid">
      <Field label="Latitud *" hint="Formato decimal. Ej: -13.160276"><input aria-label="Latitud" required disabled={saving} type="number" step="any" min="-90" max="90" placeholder="-13.160276" value={values.latitude} onChange={event=>update('latitude',event.target.value)}/></Field>
      <Field label="Longitud *" hint="Formato decimal. Ej: -74.224808"><input aria-label="Longitud" required disabled={saving} type="number" step="any" min="-180" max="180" placeholder="-74.224808" value={values.longitude} onChange={event=>update('longitude',event.target.value)}/></Field>
    </div></details>}
    <p className="site-required-note">{section === 'information' ? '* Campo obligatorio.' : '* Campo obligatorio. Puedes completar las coordenadas seleccionando un punto en el mapa.'}</p>
    <div className="site-form-actions">{onCancel && <Button type="button" variant="outline" size="lg" disabled={saving} onClick={onCancel}>Cancelar cambios</Button>}<Button size="lg" disabled={saving || !valid || (Boolean(site) && !dirty)}>{saving ? 'Guardando…' : site ? 'Guardar cambios' : 'Agregar sede'}</Button></div>
  </form>;
}
export function LockIcon() { return <svg className="field-lock" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/></svg>; }

function UserRow({ user, onSaved }) {
  const { api, session } = useSession();
  const [name, setName] = useState(user.name);
  const [pending, setPending] = useState(false);
  const [editingAccount,setEditingAccount] = useState(false);
  const [confirmAccess,setConfirmAccess] = useState(false);
  const [error, setError] = useState('');
  const canEdit = session.user.roles.includes('SuperAdministrador') || user.role === 'Operador';
  async function update(body) {
    if (pending) return;
    setPending(true); setError('');
    try { await api.request(`/admin/users/${user.id}`, { method: 'PATCH', body: JSON.stringify(body) }); await onSaved(); setConfirmAccess(false); }
    catch (issue) { setError(issue.message); }
    finally { setPending(false); }
  }
  return <article className="mini-card">
    <strong>{user.name}</strong><span>{user.email}</span><small>{user.role === 'Operador' ? 'Operador' : 'Administrador institucional'} · {user.siteName}</small>
    <Pill>{user.status === 'active' ? 'Activo' : 'Inactivo'}</Pill>
    {canEdit && <><Button type="button" variant="outline" size="lg" onClick={()=>setEditingAccount(!editingAccount)} aria-expanded={editingAccount}>{editingAccount ? 'Cerrar edición' : 'Editar cuenta'}</Button>{editingAccount && <form onSubmit={(event) => { event.preventDefault(); update({ name }); }}><Field label={`Nombre de ${user.name}`}><input required value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Button variant="ghost" size="sm" disabled={pending || name === user.name}>Guardar nombre</Button></form>}
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => setConfirmAccess(true)}>{user.status === 'active' ? 'Desactivar acceso' : 'Activar acceso'}</Button></>}
    {confirmAccess && <ConfirmationDialog title={user.status==='active'?'¿Desactivar este acceso?':'¿Activar este acceso?'} onClose={()=>setConfirmAccess(false)} onConfirm={()=>update({status:user.status==='active'?'inactive':'active'})} confirmLabel={user.status==='active'?'Desactivar acceso':'Activar acceso'} busy={pending}><p>{user.name} · {user.email}</p><Notice kind="error">{error}</Notice></ConfirmationDialog>}
    <Notice kind="error">{error}</Notice>
  </article>;
}

function SiteUsers({ site, createdNow }) {
  const { api, session } = useSession();
  const users = useRemote(`/admin/users${queryString({ institutionId: site.institutionId, siteId: site.id })}`);
  const [values, setValues] = useState({ name: '', email: '', password: '', role: 'Operador' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedUser,setSelectedUser] = useState(null);
  const [userFormOpen,setUserFormOpen] = useState(false);
  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  async function create(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setError(''); setNotice('');
    const knownEmails = new Set((users.data ?? []).map((user) => user.email));
    try {
      await api.request('/admin/users', { method: 'POST', body: JSON.stringify({ ...values, role: session.user.roles.includes('SuperAdministrador') ? 'AdministradorInstitucional' : values.role, institutionId: site.institutionId, siteId: site.id }) });
      setValues({ name: '', email: '', password: '', role: 'Operador' });
      setUserFormOpen(false); setNotice('Usuario creado. Ya puede iniciar sesión con su correo y contraseña.');
      await users.reload();
    } catch (issue) {
      let recovered = false;
      if (!issue.status) {
        try {
          const current = await api.request(`/admin/users${queryString({ siteId: site.id })}`);
          recovered = current.some((user) => user.email === values.email.trim().toLowerCase() && !knownEmails.has(user.email) && user.name === values.name.trim() && user.role === (session.user.roles.includes('SuperAdministrador') ? 'AdministradorInstitucional' : values.role));
        } catch { recovered = false; }
      }
      if (recovered) { setValues({ name: '', email: '', password: '', role: 'Operador' }); setUserFormOpen(false); setNotice('Usuario creado. Se recuperó la confirmación del servidor.'); await users.reload(); }
      else setError(`${createdNow ? 'Sede creada. Usuario pendiente. ' : ''}${issue.message}`);
    } finally { setSaving(false); }
  }
  return <Panel title={`Usuarios con acceso · ${site.name}`}>
    <Notice kind="error">{error}</Notice><Notice kind="success">{notice}</Notice>
    <ErrorBoundaryContent loading={users.loading} error={users.error}><DataTable label="Usuarios con acceso" rows={users.data??[]} rowKey={row=>`${row.id}-${row.role}`} empty="Esta sede todavía no tiene usuarios con acceso." columns={[
 {key:'name',label:'Usuario',render:user=><><strong>{user.name}</strong><small>{user.email}</small></>},
 {key:'role',label:'Rol',render:user=>user.role==='Operador'?'Operador':'Administrador institucional'},
 {key:'status',label:'Estado',render:user=><Pill tone={user.status==='active'?'success':'warn'}>{user.status==='active'?'Activo':'Inactivo'}</Pill>},
 {key:'actions',label:'Acceso',render:user=><Button variant="outline" size="sm" onClick={()=>setSelectedUser(user)}>Gestionar acceso</Button>}
 ]}/>{selectedUser && <div className="account-edit-detail"><Button variant="ghost" onClick={()=>setSelectedUser(null)}>Volver a usuarios</Button><UserRow user={selectedUser} onSaved={async()=>{await users.reload();setSelectedUser(null);}}/></div>}</ErrorBoundaryContent>
    <ActionPanel title="Registrar cuenta" actionLabel="Crear cuenta para esta sede" open={userFormOpen} onToggle={setUserFormOpen}><form className="form-grid compact" onSubmit={create}>
      <Field label="Nombre del usuario"><input required maxLength={150} value={values.name} onChange={(event) => update('name', event.target.value)} /></Field>
      <Field label="Correo de acceso"><input required type="email" value={values.email} onChange={(event) => update('email', event.target.value)} /></Field>
      <Field label="Contraseña inicial" hint="Entre 12 y 128 caracteres."><input required type="password" autoComplete="new-password" minLength={12} maxLength={128} value={values.password} onChange={(event) => update('password', event.target.value)} /></Field>
      <Field label="Rol"><select value={session.user.roles.includes('SuperAdministrador') ? 'AdministradorInstitucional' : values.role} onChange={(event) => update('role', event.target.value)}>{!session.user.roles.includes('SuperAdministrador') && <option value="Operador">Operador</option>}
        {session.user.roles.includes('SuperAdministrador') && <option value="AdministradorInstitucional">Administrador institucional</option>}
      </select></Field>
      <Button type="button" variant="outline" disabled={saving} onClick={()=>setUserFormOpen(false)}>Cancelar cambios</Button><Button size="lg" disabled={saving || site.active === false}>{saving ? 'Creando usuario…' : 'Crear usuario para esta sede'}</Button>
    </form></ActionPanel>
  </Panel>;
}

export function ReferralCenterSettings({ site, centers, onSaved }) {
  const { api } = useSession();
  const current = (centers ?? []).filter((center) => center.siteId === site.id);
  const [districtId, setDistrictId] = useState(site.districtId ? String(site.districtId) : '');
  const [editDistricts, setEditDistricts] = useState({});
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function create(event) {
    event.preventDefault();
    if (saving || !districtId) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await api.request('/admin/referral-centers', { method: 'POST', body: JSON.stringify({
        siteId: site.id, districtId: Number(districtId), active: true, isPrimary,
      }) });
      setNotice('Central configurada. Los reportes nuevos sin receptor local elegible podrán llegar aquí.');
      setIsPrimary(false);
      await onSaved();
    } catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  async function update(center, patch) {
    if (saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await api.request(`/admin/referral-centers/${center.id}`, { method: 'PATCH', body: JSON.stringify({
        districtId: patch.districtId ?? center.districtId, active: patch.active ?? center.active,
        isPrimary: patch.isPrimary ?? center.isPrimary,
      }) });
      setNotice('Configuración de central actualizada.');
      await onSaved();
    } catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  return <details className="referral-center-settings">
    <summary>Central de derivación · {current.length ? `${current.length} ámbito(s)` : 'No configurada'}</summary>
    <p>La central recibe reportes sin sede local elegible en el distrito autorizado. No cambia la cobertura territorial ni despacha recursos.</p>
    <Notice kind="error">{error}</Notice><Notice kind="success">{notice}</Notice>
    {current.map((center) => <div className="referral-center-row" key={center.id}>
      <div className="referral-center-row-main"><strong>{center.districtName}</strong><small>{center.isPrimary ? 'Principal' : 'Alterna'} · {center.active ? 'Activa' : 'Inactiva'}</small>
        <RegionalDistrictField value={editDistricts[center.id] ?? String(center.districtId)} onChange={(value) => setEditDistricts((currentValue) => ({ ...currentValue, [center.id]: value }))} label="Distrito autorizado" required emptyLabel="Seleccionar distrito" />
      </div>
      <div className="referral-center-actions">
        {(editDistricts[center.id] ?? String(center.districtId)) !== String(center.districtId) && <Button type="button" variant="outline" size="lg" disabled={saving} onClick={() => update(center, { districtId: Number(editDistricts[center.id]) })}>Guardar distrito</Button>}
        {!center.isPrimary && center.active && <Button type="button" variant="outline" size="lg" disabled={saving} onClick={() => update(center, { isPrimary: true })}>Hacer principal</Button>}
        <Button type="button" variant="secondary" size="lg" disabled={saving} onClick={() => { if (window.confirm(center.active ? '¿Retirar este ámbito? Se conservará su historial y se bloqueará si tiene derivaciones pendientes.' : '¿Activar este ámbito de derivación?')) update(center, { active: !center.active }); }}>{center.active ? 'Retirar ámbito' : 'Activar ámbito'}</Button>
      </div>
    </div>)}
    <form className="form-grid compact" onSubmit={create}>
      <RegionalDistrictField value={districtId} onChange={setDistrictId} label="Distrito autorizado" required emptyLabel="Seleccionar distrito" />
      <label className="resource-choice"><input type="checkbox" checked={isPrimary} onChange={(event) => setIsPrimary(event.target.checked)} /> Central principal en este distrito</label>
      <Button variant="outline" size="lg" disabled={saving || !districtId}>{saving ? 'Guardando…' : 'Agregar ámbito de derivación'}</Button>
    </form>
  </details>;
}

function AccountDirectory({ sites, institutions, selectedId, onSelect }) {
  const [search,setSearch]=useState(''); const [institutionId,setInstitutionId]=useState(''); const [page,setPage]=useState(1);
  const selected=(sites.data??[]).find(site=>site.id===selectedId);
  const institutionName=id=>(institutions.data??[]).find(item=>item.id===id)?.name??'Institución no disponible';
  const matching=(sites.data??[]).filter(site=>(!institutionId || site.institutionId===institutionId) && `${site.name} ${site.districtName??''} ${institutionName(site.institutionId)}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const pages=Math.max(1,Math.ceil(matching.length/10));const current=Math.min(page,pages);
  return <div className="page-stack account-directory"><header className="page-intro"><span className="eyebrow">Administración</span><h1>Cuentas y accesos</h1></header>
    <ErrorBoundaryContent loading={(sites.loading&&!sites.data)||(institutions.loading&&!institutions.data)} error={sites.error||institutions.error}>
    {selected ? <><Button type="button" variant="outline" size="lg" className="account-back" onClick={()=>onSelect('')}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m12 5-7 7 7 7M5 12h15"/></svg>Volver a las sedes</Button><div className="admin-selection"><strong>{institutionName(selected.institutionId)}</strong><p>{selected.name} · {selected.districtName||'Distrito pendiente'} · {selected.active?'Sede activa':'Sede inactiva'}</p></div><SiteUsers key={selected.id} site={selected}/></> : <Panel title="Accesos por sede">
      <FilterBar label="Buscar sedes para gestionar cuentas" onReset={()=>{setSearch('');setInstitutionId('');setPage(1);}}><Field label="Buscar sede o institución"><input type="search" placeholder="Nombre de sede, entidad o distrito" value={search} onChange={event=>{setSearch(event.target.value);setPage(1);}}/></Field><Field label="Institución del listado"><select value={institutionId} onChange={event=>{setInstitutionId(event.target.value);setPage(1);}}><option value="">Todas las instituciones</option>{(institutions.data??[]).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field></FilterBar>
      {matching.length ? <div className="table-wrap"><Table><TableHeader><TableRow><TableHead>Sede</TableHead><TableHead>Institución</TableHead><TableHead>Distrito</TableHead><TableHead>Estado</TableHead><TableHead>Accesos</TableHead></TableRow></TableHeader><TableBody>{matching.slice((current-1)*10,current*10).map(site=><TableRow key={site.id}><TableCell><strong>{site.name}</strong></TableCell><TableCell>{institutionName(site.institutionId)}</TableCell><TableCell>{site.districtName||'Pendiente'}</TableCell><TableCell><Pill>{site.active?'Activa':'Inactiva'}</Pill></TableCell><TableCell><Button type="button" variant="outline" size="lg" aria-label={`Gestionar cuentas de ${site.name}`} onClick={()=>onSelect(site.id)}>Gestionar cuentas</Button></TableCell></TableRow>)}</TableBody></Table></div>:<Empty>No hay sedes que coincidan con estos filtros.</Empty>}
      <Pagination page={current} pages={pages} count={matching.length} onChange={setPage} label="sedes"/>
    </Panel>}
    </ErrorBoundaryContent>
  </div>;
}

export default function Organization({ mode = 'all' }) {
  const { api, session } = useSession();
  const [searchParams] = useSearchParams();
  const [search,setSearch] = useState('');
  const [typeFilter,setTypeFilter] = useState('');
  const [siteFormOpen,setSiteFormOpen] = useState(false);
  const [institutionFormOpen,setInstitutionFormOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(searchParams.get('siteId') ?? '');
  const [createdId, setCreatedId] = useState('');
  const [createdSite, setCreatedSite] = useState(null);
  const [districtId, setDistrictId] = useState('');
  const institutions = useRemote('/admin/institutions');
  const sites = useRemote(`/admin/sites${queryString({ districtId })}`);
  const referralCenters = useRemote(mode === 'sites' && session.user.roles.includes('SuperAdministrador') ? '/admin/referral-centers' : null);
  const [name, setName] = useState('');
  const [type, setType] = useState('pnp');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingInstitution, setEditingInstitution] = useState(null);
  const [institutionName, setInstitutionName] = useState('');
  const selected = (sites.data ?? []).find((site) => site.id === selectedId) ?? (createdSite?.id === selectedId ? createdSite : null);
  async function createInstitution(event) {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError('');
    try { await api.request('/admin/institutions', { method: 'POST', body: JSON.stringify({ name, type }) }); setName(''); setInstitutionFormOpen(false); setNotice('Institución creada correctamente. Ahora puedes agregar su sede.'); await institutions.reload(); }
    catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  async function rename(event) {
    event.preventDefault();
    if (saving || !editingInstitution) return;
    setSaving(true); setError('');
    try { await api.request(`/admin/institutions/${editingInstitution}`, { method: 'PATCH', body: JSON.stringify({ name: institutionName }) }); setEditingInstitution(null); setNotice('Nombre de institución actualizado.'); await institutions.reload(); }
    catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  async function siteSaved(site) {
    setSiteFormOpen(false); setDistrictId(''); setCreatedId(site.id); setSelectedId(site.id);
    setCreatedSite(site);
    setNotice('Sede creada. Puedes crear su usuario de acceso.');
    await sites.reload();
  }
  if (mode === 'accounts') return <AccountDirectory sites={sites} institutions={institutions} selectedId={selectedId} onSelect={setSelectedId}/>;
  if (mode === 'sites' && session.user.roles.includes('SuperAdministrador')) return <SiteManager institutions={institutions} sites={sites} centers={referralCenters} />;
  return <div className="page-stack">
    <div className="page-intro"><span className="eyebrow">Organización</span><h1>{({ institutions: 'Instituciones', sites: 'Sedes', accounts: 'Cuentas y accesos' })[mode] ?? 'Instituciones y sedes'}</h1></div>
    <Notice kind="error">{error}</Notice><Notice kind="success">{notice}</Notice>
    <FilterBar label="Buscar instituciones y sedes" onReset={()=>{setSearch('');setTypeFilter('');setDistrictId('');setSelectedId('');}}>
      <Field label="Buscar institución o sede"><input type="search" value={search} placeholder="Nombre de institución o sede" onChange={event=>{setSearch(event.target.value);setSelectedId('');}}/></Field>
      <Field label="Tipo de institución"><select value={typeFilter} onChange={event=>{setTypeFilter(event.target.value);setSelectedId('');}}><option value="">Todas las entidades</option>{Object.entries(institutionLabels).map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></Field>
      <DistrictField value={districtId} onChange={value=>{setDistrictId(value);setSelectedId('');}}/>
    </FilterBar>
    {selected && <Button type="button" variant="outline" size="lg" onClick={()=>setSelectedId('')}>Volver al listado de sedes</Button>}
    <ErrorBoundaryContent loading={(institutions.loading && !institutions.data) || (sites.loading && !sites.data)} error={institutions.error || sites.error}>
      {mode==='institutions' ? <><DataTable key={JSON.stringify([search,typeFilter])} label="Instituciones registradas" rows={(institutions.data??[]).filter(item=>(!typeFilter||item.type===typeFilter)&&item.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()))} columns={[
        {key:'name',label:'Institución',render:item=><strong>{item.name}</strong>},
        {key:'type',label:'Tipo',render:item=>institutionLabels[item.type]??item.type},
        {key:'status',label:'Estado',render:item=><Pill tone={item.active?'success':'warn'}>{item.active?'Activa':'Inactiva'}</Pill>},
        {key:'sites',label:'Sedes',render:item=>(sites.data??[]).filter(site=>site.institutionId===item.id).length},
        {key:'actions',label:'Acciones',render:item=>session.user.roles.includes('SuperAdministrador')&&<Button variant="outline" size="sm" onClick={()=>{setEditingInstitution(item.id);setInstitutionName(item.name);}}>Editar nombre</Button>}
      ]}/><Dialog open={Boolean(editingInstitution)} onOpenChange={open=>{if(!open&&!saving)setEditingInstitution(null);}}><DialogContent className="ops-dialog"><DialogHeader><DialogTitle>Editar institución</DialogTitle><DialogDescription>Actualiza el nombre sin modificar las sedes ni sus permisos.</DialogDescription></DialogHeader><form className="form-grid compact" onSubmit={rename} aria-label="Editar institución"><Field label="Nuevo nombre de institución"><input required maxLength={200} value={institutionName} onChange={event=>setInstitutionName(event.target.value)}/></Field><FormActions onCancel={()=>setEditingInstitution(null)} busy={saving}><Button disabled={saving}>{saving?'Guardando…':'Guardar nombre de institución'}</Button></FormActions></form></DialogContent></Dialog></> : <>

      {(institutions.data ?? []).filter(institution=>(!typeFilter || institution.type===typeFilter) && (!selected || selected.institutionId===institution.id) && (!search || institution.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()) || (sites.data??[]).some(site=>site.institutionId===institution.id && site.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())))).map((institution) => <Panel key={institution.id} title={institution.name} action={session.user.roles.includes('SuperAdministrador') && <Button variant="ghost" size="sm" onClick={() => { setEditingInstitution(institution.id); setInstitutionName(institution.name); }}>Editar nombre</Button>}>
        {editingInstitution === institution.id && <form className="form-grid compact" onSubmit={rename} aria-label="Editar institución">
          <Field label="Nuevo nombre de institución"><input required maxLength={200} value={institutionName} onChange={event => setInstitutionName(event.target.value)} /></Field>
          <Button size="lg" disabled={saving}>{saving ? 'Guardando…' : 'Guardar nombre de institución'}</Button>
          <Button type="button" variant="secondary" size="lg" disabled={saving} onClick={() => setEditingInstitution(null)}>Cancelar edición de institución</Button>
        </form>}
        <p>{institutionLabels[institution.type] ?? institution.type} · {institution.active ? 'Activa' : 'Inactiva'}</p>
        {mode !== 'institutions' && <div className="cards">{(sites.data ?? []).filter((site) => site.institutionId === institution.id && (!selected || site.id===selected.id)).map((site) => <article className="mini-card" key={site.id}>
          <strong>{site.name}</strong><span>{site.districtName || 'Distrito pendiente'}</span>
          <small>{territorialLabels[site.territoryStatus] ?? 'Distrito pendiente'} · {site.active ? 'Activa' : 'Inactiva'}</small>
          {mode !== 'sites' && <Button variant="outline" size="lg" aria-expanded={selectedId === site.id} onClick={() => setSelectedId(selectedId === site.id ? '' : site.id)}>{selectedId === site.id ? 'Cerrar cuentas de esta sede' : 'Ver y crear cuentas de esta sede'}</Button>}
          {mode === 'sites' && session.user.roles.includes('SuperAdministrador') && <ReferralCenterSettings site={site} centers={referralCenters.data ?? []} onSaved={referralCenters.reload} />}
          {selectedId === site.id && <SiteUsers key={site.id} site={site} createdNow={createdId === site.id} />}
          {mode !== 'accounts' && <details><summary>Editar sede</summary><SiteForm site={site} institutions={institutions.data ?? []} onSaved={async () => { setNotice('Sede actualizada.'); await sites.reload(); }} /></details>}
        </article>)}</div>}
      </Panel>)}
    </>}
    </ErrorBoundaryContent>
    {referralCenters.error && <Notice kind="error">No se pudieron cargar las centrales. {referralCenters.error} <Button type="button" variant="ghost" size="sm" onClick={referralCenters.reload}>Reintentar</Button></Notice>}
    {selected && !(sites.data ?? []).some(site => site.id === selected.id) && <SiteUsers key={selected.id} site={selected} createdNow={createdId === selected.id} />}
    {['all', 'sites'].includes(mode) && <><ActionPanel title="Registro de sede" actionLabel="Registrar sede" open={siteFormOpen} onToggle={setSiteFormOpen}><SiteForm institutions={institutions.data ?? []} onSaved={siteSaved} onCancel={()=>setSiteFormOpen(false)}/></ActionPanel><details><summary>Validación de referencias de sedes</summary><SiteReferenceRegistry /></details></>}
    {['all', 'institutions'].includes(mode) && session.user.roles.includes('SuperAdministrador') && <ActionPanel title="Registro de institución" actionLabel="Registrar institución" open={institutionFormOpen} onToggle={setInstitutionFormOpen}><form className="form-grid compact" onSubmit={createInstitution}>
      <Field label="Nombre de institución"><input required value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Field label="Tipo de institución"><select value={type} onChange={(event) => setType(event.target.value)}>{Object.entries(institutionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
      <FormActions onCancel={()=>setInstitutionFormOpen(false)} busy={saving}><Button size="lg" disabled={saving}>{saving?'Guardando…':'Agregar institución'}</Button></FormActions>
    </form></ActionPanel>}
  </div>;
}
