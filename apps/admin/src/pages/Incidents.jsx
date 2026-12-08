import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useSession } from '../lib/session';
import { priorityLabels, readableEvent, readableValue, sourceLabels, statusLabels, verificationLabels, unitLabels } from '../lib/incidentLabels';
import { queryString } from '../api/client';
import { Empty, ErrorBoundaryContent, Field, Notice, Panel, Pill, StageProgress, StateBadge, friendlyDate, useRemote } from '../components/shared/ui';

import IncidentTriage from '../components/incidents/IncidentTriage';
import PriorityBadge from '../components/incidents/PriorityBadge';
import DistrictField from '../components/territory/DistrictField';
import { useIncidentOperations } from '../hooks/useIncidentOperations';
import { useDispatchOperators } from '../hooks/useDispatchOperators';
import { FilterBar, FormActions, Pagination } from '../components/shared/AdminUI';
import ReferralFlow from '../components/incidents/ReferralFlow';

const IncidentLocation = lazy(() => import('../components/incidents/IncidentLocation'));

const statuses = ['reported', 'verifying', 'assigned', 'en_route', 'attending', 'resolved', 'closed'];
const nextStatus = { reported: 'verifying', assigned: 'en_route', en_route: 'attending', attending: 'resolved', resolved: 'closed' };
const routingReasonLabels = {
  no_active_rule: 'No existe una regla activa para esta categoría.',
  missing_location: 'El reporte no tiene ubicación para evaluar su cobertura.',
  no_coverage: 'Ninguna sede activa tiene una zona de cobertura que incluya el punto.',
  inactive_site: 'La sede o institución que cubre el punto está inactiva.',
  no_authorized_personnel: 'Hay cobertura, pero falta personal institucional activo autorizado.',
  no_eligible_recipient: 'Las instituciones destinatarias no tienen una sede con personal receptor disponible.',
  central_pending: 'La incidencia está pendiente de revisión por la central de derivación.',
  central_sent: 'La central envió la solicitud a una sede receptora.',
  central_rejected: 'La sede receptora rechazó la derivación; revisa el motivo y la cobertura.',
  central_available: 'Hay una central configurada; busca una derivación para reportes anteriores a su configuración.',
};
const institutionTypeLabels = { pnp: 'PNP', samu: 'SAMU', bomberos: 'Bomberos', municipalidad: 'Municipalidad', otra: 'Otra institución' };

export function IncidentList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { api, session } = useSession();
  const navigate = useNavigate();
  const status = searchParams.get('status') || '';
  function setFilter(key, value, resetPage = true) {
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, String(value)); else next.delete(key);
      if (resetPage) next.delete('page');
      return next;
    }, { replace: true });
  }
  const setStatus = value => setFilter('status', value);
  const search = searchParams.get('q') || '';
  const setSearch = value => setFilter('q', value);
  const priorityFilter = searchParams.get('priority') || '';
  const setPriorityFilter = value => setFilter('priority', value);
  const page = Math.max(1, Math.floor(Number(searchParams.get('page')) || 1));
  const setPage = value => setFilter('page', value > 1 ? value : '', false);
  const [exception, setException] = useState(false);
  const districtId = searchParams.get('districtId') || '';
  const setDistrictId = value => setFilter('districtId', value);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const phoneRequest = useRef(null);
  const phonePending = useRef(false);
  const [error, setError] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [institutionId, setInstitutionId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [description, setDescription] = useState('');
  const [callerContact, setCallerContact] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const categories = useRemote('/catalog/categories');
  const sites = useRemote('/admin/sites');
  const institutions = useRemote('/admin/institutions');
  useEffect(() => {
    if (!institutionId) {
      if (institutions.data?.length === 1) setInstitutionId(institutions.data[0].id);
      else if (sites.data?.length === 1) setInstitutionId(sites.data[0].institutionId);
    }
  }, [institutions.data, sites.data, institutionId]);
  useEffect(() => {
    const available = (sites.data ?? []).filter(item => item.institutionId === institutionId);
    if (!siteId && available.length === 1) setSiteId(available[0].id);
  }, [sites.data, institutionId, siteId]);
  const params = new URLSearchParams();
  for (const field of ['from', 'to']) if (searchParams.get(field)) params.set(field, searchParams.get(field));
  if (status) params.set('status', status);
  if (exception) params.set('exception', 'true');
  if (districtId) params.set('districtId', districtId);
  const incidents = useRemote(`/ops/incidents?${params}`);
  useEffect(() => {
    const timer = window.setInterval(() => { if (!document.hidden) incidents.reload({background:true}); }, 15000);
    return () => window.clearInterval(timer);
  }, [incidents.reload]);
  const matching=(incidents.data??[]).filter(item=>(!priorityFilter || item.priority===priorityFilter) && `${item.reference} ${item.categoryName??''} ${item.description??''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const pages=Math.max(1,Math.ceil(matching.length/20)); const currentPage=Math.min(page,pages);
  async function createPhone(event) {
    event.preventDefault();
    if (phonePending.current) return;
    phonePending.current = true;
    setCreating(true); setError('');
    const body = JSON.stringify({ institutionId, siteId, categoryId: Number(categoryId), description,
      ...(callerContact.trim() ? { callerContact: callerContact.trim() } : {}),
      ...(latitude && longitude ? { location: { latitude: Number(latitude), longitude: Number(longitude) } } : {}) });
    if (phoneRequest.current?.body !== body) phoneRequest.current = { body, key: crypto.randomUUID() };
    try {
      const receipt = await api.request('/ops/incidents/phone', { method: 'POST',
        headers: { 'Idempotency-Key': phoneRequest.current.key }, body });
      phoneRequest.current = null;
      setShowForm(false); await incidents.reload(); navigate(`/incidentes/${receipt.id}`);
    } catch (issue) { setError(issue.message); }
    finally { phonePending.current = false; setCreating(false); }
  }
  return <div className="page-stack">
    <div className="page-intro with-action"><div><span className="eyebrow">Operaciones</span><h1>Bandeja de incidentes</h1></div>
      {!session?.user?.roles?.includes('SuperAdministrador') && session?.user?.roles?.includes('Operador') &&
        <Button size="lg" onClick={() => setShowForm((value) => !value)}>+ Registrar llamada</Button>}</div>
    {showForm && <Panel title="Nuevo reporte por llamada" eyebrow="Registro telefónico">
      <form className="form-grid" onSubmit={createPhone}>
        <Field label="Institución"><select required value={institutionId} onChange={(e) => { setInstitutionId(e.target.value); setSiteId(''); }}><option value="">Seleccionar</option>
          {(institutions.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <Field label="Sede"><select required value={siteId} onChange={(e) => setSiteId(e.target.value)}><option value="">Seleccionar</option>
          {(sites.data ?? []).filter((item) => item.institutionId === institutionId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <Field label="Categoría"><select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}><option value="">Seleccionar</option>
          {(categories.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <Field label="Descripción"><textarea required maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Field label="Teléfono de quien llamó (opcional)"><input type="tel" maxLength={20} placeholder="Para devolver la llamada" value={callerContact} onChange={(e) => setCallerContact(e.target.value)} /></Field>
        <Field label="Latitud (opcional)"><input type="number" step="any" value={latitude} onChange={(e) => setLatitude(e.target.value)} /></Field>
        <Field label="Longitud (opcional)"><input type="number" step="any" value={longitude} onChange={(e) => setLongitude(e.target.value)} /></Field>
        <Notice kind="error">{error}</Notice><FormActions busy={creating} onCancel={()=>setShowForm(false)} cancelLabel="Cancelar registro"><Button disabled={creating} size="lg">{creating ? 'Enviando reporte…' : 'Guardar reporte'}</Button></FormActions>
      </form></Panel>}
    <Panel title="Reportes visibles" eyebrow="Bandeja" action={<Button variant="secondary" size="lg" disabled={incidents.loading} onClick={incidents.reload}>{incidents.loading ? 'Actualizando…' : 'Actualizar'}</Button>}>
      <p>{session?.user?.roles?.includes('SuperAdministrador')
        ? 'Vista de supervisión: solo consulta.'
        : 'Se actualiza cada 15 segundos.'}</p>
      {(search || priorityFilter || status || districtId || searchParams.get('from') || searchParams.get('to') || exception) && <Button variant="outline" size="lg" onClick={() => { setSearchParams({}); setException(false); }}>Quitar filtros y ver reportes recientes</Button>}
      <FilterBar label="Filtros de incidentes"><Field label="Buscar reporte"><input type="search" value={search} placeholder="Referencia, categoría o descripción" onChange={event=>{setSearch(event.target.value);}}/></Field><DistrictField value={districtId} onChange={setDistrictId} /><Field label="Estado"><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Todos</option><option value="in_progress">En atención (asignados o en curso)</option>{statuses.map((item) => <option key={item} value={item}>{statusLabels[item]}</option>)}</select></Field>
        <Field label="Prioridad del listado"><select value={priorityFilter} onChange={event=>{setPriorityFilter(event.target.value);}}><option value="">Todas las prioridades</option>{Object.entries(priorityLabels).map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></Field><label className="check"><input type="checkbox" checked={exception} onChange={(e) => { setException(e.target.checked); setPage(1); }} /> Sin receptor institucional</label></FilterBar>
      {incidents.data && incidents.error && <Notice kind="error">No se pudo actualizar. Se conserva la última información recibida. {incidents.error}</Notice>}
      <ErrorBoundaryContent error={incidents.data ? null : incidents.error} loading={incidents.loading && !incidents.data} onRetry={incidents.reload}>
        {matching.length ? <div className="table-wrap"><Table><TableHeader><TableRow><TableHead>Incidente</TableHead><TableHead>Estado</TableHead><TableHead>Verificación</TableHead><TableHead>Prioridad</TableHead><TableHead>Fecha</TableHead></TableRow></TableHeader><TableBody>
          {matching.slice((currentPage-1)*20,currentPage*20).map((item) => <TableRow key={item.id} className="incident-list-row" data-urgency={['critical', 'high'].includes(item.priority) ? item.priority : undefined}>
            <TableCell><Link className="incident-list-link" to={`/incidentes/${item.id}`} state={{ inboxSearch: `?${searchParams}` }}>
              <strong>{item.categoryName?.trim() || categories.data?.find((category) => category.id === item.categoryId)?.name || 'Categoría no disponible'}</strong>
              <small>{item.reference}</small>
            </Link>{item.exception && <Pill tone="warn">Sin receptor institucional</Pill>}
              {item.routingStatus === 'partial' && <Pill tone="warn">Derivación parcial</Pill>}
              {item.exceptionReason && <small className="routing-explanation">{routingReasonLabels[item.exceptionReason] ?? 'No se identificó una sede con personal receptor.'}</small>}
            </TableCell>
            <TableCell><div className="status-cell"><StateBadge status={item.status}>{statusLabels[item.status] ?? item.status}</StateBadge><StageProgress status={item.status} compact/></div></TableCell>
            <TableCell>{verificationLabels[item.verificationStatus] ?? item.verificationStatus}</TableCell>
            <TableCell><PriorityBadge priority={item.priority} /></TableCell>
            <TableCell>{friendlyDate(item.createdAt)}</TableCell>
          </TableRow>)}
        </TableBody></Table></div> : <Empty />}
      </ErrorBoundaryContent>
      <Pagination page={currentPage} pages={pages} count={matching.length} onChange={setPage} label="reportes cargados"/>
    </Panel>
  </div>;
}

export function IncidentDetail() {
  const { id } = useParams();
  return <IncidentWorkspace key={id} id={id} />;
}

function IncidentWorkspace({ id }) {
  const { api, session } = useSession();
  const location = useLocation();
  const operations = useIncidentOperations(id);
  const incident = operations.detail;
  const categories = useRemote('/catalog/categories');
  const suggestions = useRemote(`/ops/incidents/${id}/suggestions`);
  const sites = useRemote('/admin/sites');
  const institutions = useRemote('/admin/institutions');
  const [siteId, setSiteId] = useState('');
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const units = useRemote(siteId && resourcesOpen ? `/resources/units${queryString({ siteId })}` : null);
  const people = useRemote(siteId && resourcesOpen ? `/resources/personnel${queryString({ siteId })}` : null);
  const [unitIds, setUnitIds] = useState([]);
  const [personnelIds, setPersonnelIds] = useState([]);
  const [lastSaved, setLastSaved] = useState(null);
  const [operatorId, setOperatorId] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [advanceNotes, setAdvanceNotes] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [verification, setVerification] = useState(null);
  const [controlOpen, setControlOpen] = useState(false);
  const [priority, setPriority] = useState(null);
  const [pending, setPending] = useState({});
  const pendingActions = useRef(new Set());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const assignments = operations.assignments ?? [];
  const operators = useDispatchOperators(id, [siteId, ...assignments.map((item) => item.siteId)]);
  const selectedOperators = operators.bySite[siteId];
  const selectedSite = sites.data?.find((site) => site.id === siteId);
  const recommended = suggestions.data?.suggestions?.find((item) => item.siteId === siteId);
  const evidence = incident?.evidence ?? [];
  const evidenceIds = evidence.map((photo) => photo.id).join(',');
  const [evidenceUrls, setEvidenceUrls] = useState({});
  const [evidenceError, setEvidenceError] = useState('');
  useEffect(() => {
    let cancelled = false;
    const urls = [];
    setEvidenceUrls({});
    setEvidenceError('');
    Promise.all(evidence.map(async (photo) => {
      const url = await api.getEvidence(id, photo.id);
      if (cancelled) URL.revokeObjectURL(url);
      else urls.push(url);
      return [photo.id, url];
    })).then((entries) => { if (!cancelled) setEvidenceUrls(Object.fromEntries(entries)); })
      .catch((issue) => { if (!cancelled) setEvidenceError(issue.message || 'No se pudieron cargar las fotografías.'); });
    return () => { cancelled = true; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [api, id, evidenceIds]);

  function chooseSite(value) {
    setSiteId(value);
    setOperatorId('');
    setUnitIds([]); setPersonnelIds([]);
    setResourcesOpen(false);
    setReason('');
  }
  async function perform(key, path, body, { method = 'POST', collapse = false, assignmentDescription } = {}) {
    if (pendingActions.current.has(key)) return;
    pendingActions.current.add(key);
    setPending((value) => ({ ...value, [key]: true }));
    setError('');
    setSuccess('');
    try {
      await api.request(path, { method, body: JSON.stringify(body) });
      if (!mounted.current) return;
      setSuccess(assignmentDescription ? `Asignación confirmada · ${assignmentDescription}` : 'Cambio guardado.');
      setLastSaved(key);
      toast.success(key === 'verification' ? 'Verificación guardada' : key === 'dispatch' ? 'Asignación confirmada' : 'Estado de la atención actualizado', assignmentDescription ? { description: assignmentDescription } : undefined);
      if (collapse) setControlOpen(false);
      await operations.reload({ force: true });
      if (mounted.current) await suggestions.reload();
      if (mounted.current && key === 'dispatch') { setUnitIds([]); setPersonnelIds([]); await Promise.all([units.reload(), people.reload()]); }
    } catch (issue) {
      if (!mounted.current) return;
      setError(issue.status === 409 ? `La atención cambió. ${issue.message} Revisa los datos actualizados antes de confirmar.` : issue.message);
      if (collapse) setControlOpen(true);
      if (issue.status === 409) await operations.reload({ force: true });
      if (mounted.current && key === 'dispatch' && issue.status === 409) await Promise.all([units.reload(), people.reload()]);
    } finally {
      pendingActions.current.delete(key);
      if (mounted.current) setPending((value) => ({ ...value, [key]: false }));
    }
  }
  async function assign(event) {
    event.preventDefault();
    if (!selectedSite) return setError('Selecciona una sede.');
    if (unitIds.some(id => !units.data?.some(unit => unit.id === id && unit.siteId === siteId && unit.status === 'available'))
      || personnelIds.some(id => !people.data?.some(person => person.id === id && person.siteId === siteId && person.active && person.available !== false))) {
      setError('Cambió la disponibilidad. Actualiza y vuelve a seleccionar los recursos de esta sede.');
      setUnitIds([]); setPersonnelIds([]); return;
    }
    const assignmentDescription = [
      selectedSite.name,
      `Operador: ${selectedOperators?.data.find((operator) => operator.id === operatorId)?.name || 'Operador pendiente'}`,
      ...(unitIds.length ? [`Unidades: ${units.data.filter((unit) => unitIds.includes(unit.id)).map((unit) => unit.code).join(', ')}`] : []),
      ...(personnelIds.length ? [`Personal: ${people.data.filter((person) => personnelIds.includes(person.id)).map((person) => person.name).join(', ')}`] : []),
    ].join(' · ');
    await perform('dispatch', `/ops/incidents/${id}/assignments`, {
      institutionId: selectedSite.institutionId, siteId, operatorUserId: operatorId || null, reason: recommended ? null : reason,
      ...(unitIds.length ? { unitIds } : {}), ...(personnelIds.length ? { personnelIds } : {}),
    }, { assignmentDescription });
  }
  const siteName = (value) => sites.data?.find((site) => site.id === value)?.name ?? 'Sede no disponible';
  const institutionName = (value) => institutions.data?.find((item) => item.id === value)?.name ?? 'Institución no disponible';
  const sortedAssignments = [...assignments].sort((a, b) => Number(a.status === 'closed') - Number(b.status === 'closed')
    || new Date(a.assignedAt) - new Date(b.assignedAt) || a.id.localeCompare(b.id));
  const canDispatch = !session?.user?.roles?.includes('SuperAdministrador') && incident && !['resolved', 'closed'].includes(incident.status);
  const controlPending = pending.verification || pending.startVerification;
  const selectedVerification = verification ?? (['pending', 'unverified'].includes(incident?.verificationStatus) ? 'verified' : incident?.verificationStatus) ?? 'verified';
  return <div className="page-stack">
    <Link className="text-link" to={`/incidentes${location.state?.inboxSearch || ''}`}>← Volver a bandeja</Link>
    <div className="page-intro with-action"><div><span className="eyebrow">Detalle operativo</span><h1>{incident?.reference ?? 'Incidente'}</h1></div>
      <Button variant="secondary" size="lg" disabled={operations.refreshing} onClick={() => operations.reload()}>Actualizar</Button>
    </div>
    {incident && <StageProgress status={incident.status} labels={statusLabels}/>}
    {operations.lastUpdated && <small>Última actualización · {friendlyDate(operations.lastUpdated)}{operations.refreshing && ' · Actualizando…'}</small>}
    {Object.entries(operations.errors).map(([key, message]) => <Notice kind="error" key={key}>No se pudo actualizar {({ detail: 'el reporte', assignments: 'las asignaciones', history: 'el historial' })[key]}. {message}</Notice>)}
    <Notice kind="error">{error}</Notice><Notice kind="success">{success}</Notice>
    {operations.loading && <div className="loading">Cargando reporte…</div>}
    {incident && <>
      <div className="detail-grid incident-detail-grid">
        <Panel title="Reporte" eyebrow="Información">
          <div className="incident-indicators"><StateBadge status={incident.status}>{statusLabels[incident.status] ?? incident.status}</StateBadge><PriorityBadge priority={incident.priority} /></div>
          <div className="kv">
            <span>Fuente</span><strong>{sourceLabels[incident.source] ?? incident.source}</strong>
            <span>Categoría</span><strong>{categories.data?.find((item) => item.id === incident.categoryId)?.name ?? 'Categoría no disponible'}</strong>
            <span>Contacto</span><strong>{incident.callerContact ? <a href={`tel:${incident.callerContact.replace(/[^\d+]/g, '')}`}>{incident.callerContact} · Llamar</a> : 'No proporcionado'}</strong>
          </div>
          <p className="description">{incident.description}</p>
          <IncidentTriage incident={incident} editable={!session?.user?.roles?.includes('SuperAdministrador') && incident.status !== 'closed'} onSaved={() => operations.reload({ force: true })} />
        </Panel>
        <Panel title="Ubicación del reporte">
          <Suspense fallback={<p>Cargando ubicación…</p>}><IncidentLocation key={id} location={incident.location} /></Suspense>
        </Panel>
      </div>
      <section hidden={session?.user?.roles?.includes('SuperAdministrador')} className="panel incident-control-panel" aria-labelledby="incident-control-title">
        <div className="panel-heading">
          <h2 id="incident-control-title">Control · Verificar y priorizar</h2>
          {lastSaved === 'verification' && <span className="saved-badge" role="status">✓ Verificación guardada</span>}
          <Button variant="secondary" size="lg" aria-expanded={controlOpen} aria-controls="incident-control" onClick={() => setControlOpen((value) => !value)}>{controlOpen ? 'Replegar control' : 'Abrir control'}</Button>
        </div>
        <div id="incident-control" hidden={!controlOpen}>
          <p>Registra qué comprobaste y define la prioridad. La verificación no envía recursos.</p>
          {incident.status === 'reported' && <Button type="button" variant="secondary" size="lg" disabled={controlPending} onClick={() => perform('startVerification', `/ops/incidents/${id}/status`, { status: 'verifying', note: note.trim() || 'Inicio de la revisión del reporte' }, { method: 'PATCH', collapse: false })}>Iniciar revisión</Button>}
          <form className="incident-control-form" onChange={() => setLastSaved(null)} onSubmit={(event) => {
            event.preventDefault();
            const selectedPriority = priority ?? incident.priority;
            perform('verification', `/ops/incidents/${id}/verification`, {
              verificationStatus: selectedVerification, reason: note,
              ...(priorityLabels[selectedPriority] ? { priority: selectedPriority } : {}),
            }, { method: 'PATCH', collapse: true });
          }}>
            <Field label="Resultado"><select value={selectedVerification} onChange={(event) => setVerification(event.target.value)}>{['verified', 'unverifiable', 'false', 'duplicate'].map((value) => <option key={value} value={value}>{verificationLabels[value]}</option>)}</select></Field>
            <Field label="Prioridad"><select value={priority ?? incident.priority ?? ''} onChange={(event) => setPriority(event.target.value)}>
              <option value="" disabled>Sin prioridad informada</option>{Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></Field>
            <Field label="Motivo"><input placeholder="Describe qué comprobaste y por qué elegiste este resultado" required maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} /></Field>
            <div className="incident-control-actions"><Button type="button" variant="secondary" size="lg" disabled={controlPending} onClick={()=>{setVerification(null);setPriority(null);setNote('');setControlOpen(false);}}>Cancelar verificación</Button>
              <Button data-stage="verifying" variant={lastSaved === 'verification' ? 'outline' : 'outline'} size="lg" className={lastSaved === 'verification' ? 'saved' : undefined} disabled={controlPending}>Guardar resultado de verificación</Button>
            </div>
          </form>
        </div>
      </section>
      <div className="incident-dispatch-panel"><Panel title="Derivación sugerida" eyebrow="Cobertura y reglas">
        <Notice kind="error">{suggestions.error}</Notice>
        {suggestions.error && <Button variant="secondary" size="lg" onClick={suggestions.reload}>Reintentar sugerencias</Button>}
        {suggestions.data?.routing?.exception && <Notice kind="warn">{routingReasonLabels[suggestions.data.routing.reason] ?? 'No se identificó una sede con personal receptor.'} El reporte conserva su estado; no se creó una asignación automática.</Notice>}
        {suggestions.data?.routing?.status === 'partial' && <Notice kind="warn">Hay receptor para parte de las instituciones indicadas, pero falta cobertura o personal en otra. El reporte conserva su estado y no se creó una asignación automática.
          <ul>{suggestions.data.routing.targets.filter((target) => target.status === 'unavailable').map((target) => <li key={target.institutionType}>{institutionTypeLabels[target.institutionType] ?? target.institutionType}: {routingReasonLabels[target.reason] ?? 'Sin receptor elegible.'}</li>)}</ul>
        </Notice>}
        {!session?.user?.roles?.includes('SuperAdministrador') && suggestions.data?.exception && <Notice kind="warn">No hay una sede candidata para tu institución en la ubicación del reporte.</Notice>}
        <Notice kind="error">{sites.error || institutions.error}</Notice>
        {(sites.error || institutions.error) && <Button variant="secondary" size="lg" onClick={() => Promise.all([sites.reload(), institutions.reload()])}>Reintentar sedes</Button>}
        {canDispatch ? <div className="dispatch-layout">
          <div className="dispatch-suggestions">
            <div className="suggestions">{(suggestions.data?.suggestions ?? []).map((item) => <Button key={item.siteId} className="suggestion" aria-pressed={siteId === item.siteId} onClick={() => chooseSite(item.siteId)}>
              <span className="dispatch-institution">{item.institutionName}</span>
              <strong>{item.siteName}</strong>
              <small className="dispatch-rule">{item.reason}</small>
            </Button>)}</div>
          </div>
          <form className="dispatch-form" onSubmit={assign}>
            <div className="dispatch-fields">
              <Field label="Sede responsable"><select required value={siteId} onChange={(event) => chooseSite(event.target.value)} disabled={pending.dispatch || sites.loading}>
                <option value="">Seleccionar sede</option>{(sites.data ?? []).filter((site) => site.active !== false).map((site) => <option key={site.id} value={site.id} disabled={assignments.some((item) => item.siteId === site.id)}>{institutionName(site.institutionId)} · {site.name}</option>)}
              </select></Field>
              <Field label="Operador"><select value={operatorId} onChange={(event) => setOperatorId(event.target.value)} disabled={!siteId || !selectedOperators || Boolean(selectedOperators.error) || pending.dispatch}>
                <option value="">{siteId && !selectedOperators ? 'Cargando operadores…' : 'Operador pendiente'}</option>{(selectedOperators?.data ?? []).map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
              </select></Field>
            </div>
            {selectedOperators?.error && <Notice kind="error">{selectedOperators.error} <Button type="button" variant="ghost" size="sm" onClick={() => operators.retry(siteId)}>Reintentar operadores</Button></Notice>}
            {selectedOperators && !selectedOperators.error && selectedOperators.data.length === 0 && <p>Esta sede no tiene operadores activos. Puedes confirmar con operador pendiente.</p>}
            {!recommended && <Field label="Motivo de corrección"><textarea required maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} /></Field>}
            {siteId && <div className="dispatch-resource-picker">
              <Button type="button" variant="secondary" size="lg" aria-expanded={resourcesOpen} onClick={() => setResourcesOpen(!resourcesOpen)}>{resourcesOpen ? 'Replegar recursos' : 'Elegir unidades y personal'}</Button>
              {resourcesOpen && <>
              <strong>Recursos de la sede (opcionales)</strong><p>Los recursos ocupados no pueden seleccionarse. El servidor comprueba su disponibilidad otra vez al confirmar.</p>
              {(units.loading || people.loading) && <p role="status">Actualizando disponibilidad…</p>}
              <Notice kind="error">{units.error || people.error}</Notice>
              <Button type="button" variant="ghost" size="sm" onClick={() => Promise.all([units.reload(), people.reload()])}>Actualizar disponibilidad</Button>
              <fieldset disabled={pending.dispatch || units.loading || people.loading}><legend>Unidades</legend>
                {(units.data ?? []).filter(unit => unit.siteId === siteId).map(unit => <label className="resource-choice" key={unit.id}>
                  <input type="checkbox" checked={unitIds.includes(unit.id)} disabled={unit.status !== 'available'} onChange={event => setUnitIds(current => event.target.checked ? [...current, unit.id] : current.filter(id => id !== unit.id))} />
                  {unit.code} · {unit.type} · {unitLabels[unit.status] ?? 'No disponible'}
                </label>)}
                {!units.loading && !(units.data ?? []).some(unit => unit.siteId === siteId) && <p>Esta sede no tiene unidades registradas.</p>}
              </fieldset>
              <fieldset disabled={pending.dispatch || people.loading || units.loading}><legend>Personal</legend>
                {(people.data ?? []).filter(person => person.siteId === siteId).map(person => <label className="resource-choice" key={person.id}>
                  <input type="checkbox" checked={personnelIds.includes(person.id)} disabled={!person.active || person.available === false} onChange={event => setPersonnelIds(current => event.target.checked ? [...current, person.id] : current.filter(id => id !== person.id))} />
                  {person.name} · {!person.active ? 'Inactivo' : person.available === false ? 'En otra atención' : 'Disponible'}
                </label>)}
                {!people.loading && !(people.data ?? []).some(person => person.siteId === siteId) && <p>Esta sede no tiene personal registrado.</p>}
              </fieldset>
              </>}
            </div>}
            <div className="dispatch-actions"><Button type="button" variant="outline" size="lg" disabled={pending.dispatch || !siteId} onClick={()=>chooseSite('')}>Limpiar selección</Button><Button data-stage="assigned" variant={lastSaved === 'dispatch' ? 'outline' : 'default'} size="lg" className={lastSaved === 'dispatch' ? 'saved' : undefined} disabled={pending.dispatch || !siteId || assignments.some((item) => item.siteId === siteId) || ((unitIds.length > 0 || personnelIds.length > 0) && (units.loading || people.loading || Boolean(units.error || people.error)))}>Confirmar asignación</Button></div>
          </form>
        </div> : <p>{session?.user?.roles?.includes('SuperAdministrador') ? 'Vista de supervisión. La atención y el despacho corresponden a las instituciones autorizadas.' : 'El incidente está finalizado.'}</p>}
      </Panel>
      </div>
      <ReferralFlow incidentId={id} />
    </>}
    <Panel title="Asignaciones visibles" eyebrow="Atención multiinstitución">
      {operations.assignments === null ? <p>{operations.errors.assignments ? 'Asignaciones no disponibles.' : 'Cargando asignaciones…'}</p> : sortedAssignments.length ? <div className="cards">{sortedAssignments.map((assignment) => {
        const operator = operators.bySite[assignment.siteId];
        return <article className="mini-card assignment-card" key={assignment.id} aria-label={`Asignación de ${siteName(assignment.siteId)}`}>
          <span className="eyebrow">{institutionName(assignment.institutionId)}</span>
          <div className="row-between"><strong>{siteName(assignment.siteId)}</strong><StateBadge status={assignment.status}>{statusLabels[assignment.status] ?? assignment.status}</StateBadge></div>
          <p>{assignment.operatorUserId ? operator?.data.find((person) => person.id === assignment.operatorUserId)?.name ?? (operator ? 'Operador no disponible' : 'Cargando operador…') : 'Operador pendiente'}</p>
          <small>Asignada · {friendlyDate(assignment.assignedAt)}</small>
          {assignment.closedAt && <small>Cerrada · {friendlyDate(assignment.closedAt)}</small>}
          {!session?.user?.roles?.includes('SuperAdministrador') && nextStatus[assignment.status] && <><Field label="Nota del avance (opcional)"><input maxLength={200} value={advanceNotes[assignment.id] || ''} onChange={event => setAdvanceNotes(current => ({ ...current, [assignment.id]: event.target.value }))} /></Field><Button data-stage={nextStatus[assignment.status]} variant="outline" size="lg" disabled={pending[assignment.id]} onClick={() => perform(assignment.id, `/ops/incidents/${id}/status`, { assignmentId: assignment.id, status: nextStatus[assignment.status], note: advanceNotes[assignment.id]?.trim() || `Paso a ${statusLabels[nextStatus[assignment.status]]}` }, { method: 'PATCH' })}>Pasar a {statusLabels[nextStatus[assignment.status]]}</Button></>}
        </article>;
      })}</div> : <Empty>Este incidente todavía no tiene asignaciones visibles.</Empty>}
    </Panel>
      {evidence.length ? <Panel title="Fotografías" eyebrow="Evidencia del reporte">
        <Notice kind="error">{evidenceError}</Notice>
        <div className="evidence-grid">{evidence.map((photo, index) => <figure className="evidence-card" key={photo.id}>
          {evidenceUrls[photo.id] ? <a href={evidenceUrls[photo.id]} target="_blank" rel="noopener noreferrer" title="Abrir fotografía completa"><img style={{ objectFit: 'contain', height: 260 }} src={evidenceUrls[photo.id]} alt={`Fotografía ${index + 1} del reporte · abrir completa`} /></a> : <div className="loading">Cargando fotografía…</div>}
          <figcaption>{photo.mediaType} · {friendlyDate(photo.uploadedAt)}</figcaption>
        </figure>)}</div>
      </Panel> : evidenceError ? <Notice kind="error">{evidenceError}</Notice> : <p className="text-sm text-muted-foreground">Este reporte todavía no tiene fotografías.</p>}
    <Panel title="Historial" eyebrow="Línea de tiempo">
      {operations.history === null ? <p>{operations.errors.history ? 'Historial no disponible.' : 'Cargando historial…'}</p> : operations.history.length ? <ol className="timeline">{operations.history.map((item) => {
        const assignment = assignments.find((value) => value.id === item.assignmentId);
        return <li key={item.id}><strong>{readableEvent(item.eventType)}</strong>
          {item.assignmentId && <span>{assignment ? `${institutionName(assignment.institutionId)} · ${siteName(assignment.siteId)}` : 'Atención institucional'}</span>}
          {['status.changed', 'assignment.status', 'incident.status', 'verification', 'verification.changed', 'incident.verification', 'priority', 'incident.priority'].includes(item.eventType)
            && <span>{readableValue(item.previousValue)} → {readableValue(item.newValue)}</span>}
          {item.eventType === 'duplicate.linked' && <span>{item.linkedIncidentReference ? `Reporte principal ${item.linkedIncidentReference}` : 'Referencia del reporte principal no disponible'}</span>}
          <small>{friendlyDate(item.createdAt)}{item.actorName ? ` · ${item.actorName}` : ''}{item.note ? ` · ${item.note}` : ''}</small>
          {readableEvent(item.eventType) === 'Evento no reconocido' && <details><summary>Referencia técnica</summary><code>{item.eventType}</code></details>}
        </li>;
      })}</ol> : <Empty>Los cambios del reporte aparecerán aquí cuando comience su atención.</Empty>}
    </Panel>
  </div>;
}
