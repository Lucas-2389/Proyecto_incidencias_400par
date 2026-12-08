import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ConfirmationDialog, FilterBar, Pagination } from '../shared/AdminUI';
import { useSession } from '../../lib/session';
import { Field, Notice, Panel, Empty, ErrorBoundaryContent, useRemote } from '../shared/ui';
import { readableEvent } from '../../lib/incidentLabels';
import SiteReferenceRegistry from './SiteReferenceRegistry';
import { SiteForm, ReferralCenterSettings } from '../../pages/Organization';
const LocationPicker = lazy(() => import('../territory/LocationPicker'));

function SaveConfirmation({ message, onClose }) { return <ConfirmationDialog title={message} onClose={onClose} success><p>La información se guardó correctamente.</p></ConfirmationDialog>; }
function DiscardConfirmation({ onConfirm, onCancel }) { return <ConfirmationDialog title="¿Descartar los cambios?" onClose={onCancel} onConfirm={onConfirm} confirmLabel="Descartar y volver"><p>Tienes ajustes sin guardar. Puedes seguir editando o volver sin conservarlos.</p></ConfirmationDialog>; }
function SiteHistory({ site }) {
  const history = useRemote(`/admin/audit?siteId=${site.id}&limit=50`);
  return <ErrorBoundaryContent loading={history.loading} error={history.error}>{history.data?.length ? <ol className="site-history">{history.data.map(event => <li key={event.id}><strong>{readableEvent(event.action)}</strong><span>{event.actorName || 'Actor no disponible'} · {new Date(event.createdAt).toLocaleString('es-PE')}</span></li>)}</ol> : <Empty>No hay eventos de auditoría disponibles para esta sede.</Empty>}</ErrorBoundaryContent>;
}
function SiteCoverage({ site }) {
  const zones = useRemote(`/admin/coverage/sites/${site.id}`);
  return <><p>La cobertura operativa determina dónde puede atender esta sede. Los ámbitos de derivación se autorizan por separado.</p><ErrorBoundaryContent loading={zones.loading} error={zones.error}>{zones.data?.length ? zones.data.map(zone => <article className="mini-card" key={zone.id}><strong>{zone.name}</strong><span>{zone.active ? 'Activa' : 'Inactiva'}</span></article>) : <Empty>Esta sede no tiene zonas de cobertura registradas.</Empty>}</ErrorBoundaryContent></>;
}
export default function SiteManager({ institutions, sites, centers }) {
  const { api } = useSession();
  const editorRef = useRef(null);

  const [search,setSearch] = useState(''); const [institution,setInstitution] = useState(''); const [status,setStatus] = useState('');
  const [page,setPage] = useState(1); const [selected,setSelected] = useState(null); const [tab,setTab] = useState('Información');
  const [creating,setCreating] = useState(false); const [editing,setEditing] = useState(false); const [busy,setBusy] = useState(false);
  const [dirty,setDirty] = useState(false);
  useEffect(() => { if (creating || editing) editorRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }, [creating, editing]);
  const [pendingLeave,setPendingLeave] = useState(null);
  function leave(action) { if (dirty) setPendingLeave(()=>action); else action(); }
  function cancelEdit() { leave(()=>{setEditing(false);setDraftLocation(null);setDirty(false);}); }
  const [draftLocation,setDraftLocation] = useState(null);
  const [confirmation,setConfirmation] = useState('');
  const [error,setError] = useState(''); const [notice,setNotice] = useState('');
  const filtered=(sites.data ?? []).filter(site => (!institution || site.institutionId===institution) && (!status || String(site.active)===status) && `${site.name} ${site.address ?? ''} ${site.districtName ?? ''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const pages=Math.max(1,Math.ceil(filtered.length/10)); const currentPage=Math.min(page,pages);
  const site=(sites.data ?? []).find(item=>item.id===selected);
  const filter=(setter,value)=>{setter(value);setPage(1);};
  async function saved(result) {await sites.reload();setSelected(result.id);setCreating(false);setEditing(false);setDraftLocation(null);setDirty(false);setConfirmation(creating ? 'Sede registrada' : 'Cambios guardados');}
  async function toggle() {
    if(!window.confirm(site.active ? '¿Desactivar esta sede? Se conservarán sus datos e historial.' : '¿Activar esta sede?'))return;
    setBusy(true);setError('');try{await api.request(`/admin/sites/${site.id}`,{method:'PATCH',body:JSON.stringify({active:!site.active})});await sites.reload();setNotice('Estado de la sede actualizado.');}catch(issue){setError(issue.message);}finally{setBusy(false);}
  }
  return <div ref={editorRef} className="page-stack site-manager"><header className="page-intro"><span className="eyebrow">Administración territorial</span><h1>Sedes</h1></header>
    {pendingLeave && <DiscardConfirmation onCancel={()=>setPendingLeave(null)} onConfirm={()=>{pendingLeave();setDirty(false);setPendingLeave(null);}}/>}
    {confirmation && <SaveConfirmation message={confirmation} onClose={()=>setConfirmation('')}/>}
    <Notice kind="error">{error}</Notice><Notice kind="success">{notice}</Notice>
    {!site && !creating ? <Panel title="Directorio de sedes" action={<Button size="lg" onClick={()=>{setCreating(true);setNotice('');}}>Registrar sede</Button>}>
      <FilterBar label="Filtros de sedes"><Field label="Buscar sede"><input type="search" placeholder="Nombre, dirección o distrito" value={search} onChange={event=>filter(setSearch,event.target.value)} /></Field><Field label="Filtrar institución"><select value={institution} onChange={event=>filter(setInstitution,event.target.value)}><option value="">Todas las instituciones</option>{(institutions.data??[]).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Estado"><select value={status} onChange={event=>filter(setStatus,event.target.value)}><option value="">Todos</option><option value="true">Activas</option><option value="false">Inactivas</option></select></Field></FilterBar>
      <ErrorBoundaryContent loading={sites.loading} error={sites.error || institutions.error}><div className="table-scroll"><Table><TableHeader><TableRow><TableHead>Sede</TableHead><TableHead>Institución</TableHead><TableHead>Distrito</TableHead><TableHead>Estado</TableHead><TableHead>Acción</TableHead></TableRow></TableHeader><TableBody>{filtered.slice((currentPage-1)*10,currentPage*10).map(item=><TableRow key={item.id}><TableCell><strong>{item.name}</strong><small className="site-address">{item.address || 'Dirección pendiente'}</small></TableCell><TableCell>{institutions.data?.find(i=>i.id===item.institutionId)?.name || 'Institución no disponible'}</TableCell><TableCell>{item.districtName || 'Pendiente'}</TableCell><TableCell><span className={`site-status ${item.active?'active':''}`}>{item.active?'Activa':'Inactiva'}</span></TableCell><TableCell><Button variant="outline" size="lg" aria-label={`Ver sede ${item.name}`} onClick={()=>{setSelected(item.id);setTab('Información');setEditing(false);setNotice('');}}>Ver detalle</Button></TableCell></TableRow>)}</TableBody></Table></div>{!filtered.length && <Empty>No hay sedes con estos filtros.</Empty>}</ErrorBoundaryContent>
      <Pagination page={currentPage} pages={pages} count={filtered.length} onChange={setPage} label="sedes"/>
    </Panel> : <><Button variant="outline" size="lg" className="site-back" onClick={()=>leave(()=>{setSelected(null);setCreating(false);setEditing(false);setDirty(false);})}><BackArrow/>Volver al listado</Button>
      {creating ? <Panel title="Registrar sede"><SiteForm institutions={institutions.data??[]} onSaved={saved}/><Button variant="secondary" size="lg" onClick={()=>setCreating(false)}>Cancelar registro</Button></Panel> : <Panel title={site.name} action={<span className="site-status">{site.active?'Activa':'Inactiva'}</span>}>
        <nav className="site-tabs" aria-label="Secciones de la sede">{['Información','Ubicación','Cobertura','Central de derivación','Historial'].map(name=><Button key={name} variant={tab===name?'default':'outline'} size="lg" aria-pressed={tab===name} onClick={()=>{if(tab===name)return;leave(()=>{setEditing(false);setDraftLocation(null);setDirty(false);setTab(name);});}}>{name}</Button>)}</nav>
        {tab==='Ubicación' && <section className="site-location-section"><p>{site.address || 'Dirección pendiente'} · {site.districtName || 'Distrito pendiente'}</p>
          <Suspense fallback={<p>Cargando mapa…</p>}><LocationPicker latitude={(editing ? draftLocation : site.location)?.latitude ?? site.location.latitude} longitude={(editing ? draftLocation : site.location)?.longitude ?? site.location.longitude} readOnly={!editing} onPick={(latitude,longitude)=>setDraftLocation({latitude,longitude})}/></Suspense>
          {editing ? <div className="site-location-adjustments"><Button type="button" variant="outline" size="lg" className="site-edit-back" onClick={cancelEdit}><BackArrow/>Volver a ubicación</Button><h3>Editar ubicación</h3><SiteForm key={site.id} site={site} institutions={institutions.data??[]} onSaved={saved} section="location" hideMap location={draftLocation} onLocationChange={setDraftLocation} onDirtyChange={setDirty} onCancel={cancelEdit}/></div>
          : <><p>Latitud: {site.location.latitude} · Longitud: {site.location.longitude}</p><Button size="lg" onClick={()=>{setDraftLocation({...site.location});setEditing(true);}}>Editar ubicación</Button></>}
        </section>}
        {tab==='Ubicación' ? null : editing ? <><SiteForm key={site.id} site={site} institutions={institutions.data??[]} onSaved={saved} section="information" hideMap onDirtyChange={setDirty} onCancel={cancelEdit}/></> : <>
          {tab==='Información' && <><dl className="site-facts"><dt>Institución</dt><dd>{institutions.data?.find(i=>i.id===site.institutionId)?.name}</dd><dt>Distrito</dt><dd>{site.districtName || 'Pendiente de validar'}</dd><dt>Dirección</dt><dd>{site.address || 'No registrada'}</dd><dt>Teléfono</dt><dd>{site.contactPhone || 'No registrado'}</dd></dl><div className="site-actions"><Button size="lg" onClick={()=>setEditing(true)}>Editar sede</Button><Button variant="outline" size="lg" disabled={busy} onClick={toggle}>{busy?'Guardando…':site.active?'Desactivar sede':'Activar sede'}</Button></div><p className="text-sm text-muted-foreground">Desactivar conserva los datos y el historial.</p></>}
          {tab==='Cobertura' && <SiteCoverage site={site}/>}
          {tab==='Central de derivación' && <ReferralCenterSettings key={site.id} site={site} centers={centers.data??[]} onSaved={centers.reload}/>}
          {tab==='Central de derivación' && <Notice kind="error">{centers.error}</Notice>}
          {tab==='Historial' && <SiteHistory site={site}/>}
        </>}
      </Panel>}
    </>}
    {!site && !creating && <details className="site-reference-section"><summary>Validación de referencias de sedes</summary><SiteReferenceRegistry/></details>}
  </div>;
}

function BackArrow(){return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m12 5-7 7 7 7M5 12h15"/></svg>;}
