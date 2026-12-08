import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { useEffect, useRef, useState } from 'react';
import { useSession } from '../lib/session';
import { Empty, ErrorBoundaryContent, Field, Notice, Panel, Pill, StateBadge, useRemote } from '../components/shared/ui';
import { ActionPanel, ConfirmationDialog, FilterBar, FormActions, Pagination } from '../components/shared/AdminUI';
import { unitLabels } from '../lib/incidentLabels';


function ResourceTable({ kind, title }) {
  const { api } = useSession();
  const records = useRemote(`/resources/${kind}`);
  const sites = useRemote('/admin/sites');
  const [siteId, setSiteId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [editorOpen,setEditorOpen] = useState(false);
  const [selectedId,setSelectedId] = useState('');
  const [search,setSearch] = useState('');
  const [siteFilter,setSiteFilter] = useState('');
  const [statusFilter,setStatusFilter] = useState('');
  const [page,setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [editingInstitutionId, setEditingInstitutionId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const actionPending = useRef(false);
  useEffect(() => { const timer = setInterval(() => { if (!document.hidden) records.reload({background:true}); }, 15000); return () => clearInterval(timer); }, [records.reload]);
  const editorSites = (sites.data ?? []).filter((item) => !editing || item.institutionId === editingInstitutionId);
  const site = editorSites.find((item) => item.id === siteId);
  async function create(event) {
    event.preventDefault(); if (actionPending.current) return; setError(''); setNotice('');
    if (!site) return setError('Selecciona una sede disponible antes de guardar.');
    actionPending.current = true; setSaving(true);
    try {
      await api.request(`/resources/${kind}${editing ? `/${editing}` : ''}`, { method: editing ? 'PATCH' : 'POST', body: JSON.stringify({ institutionId: site.institutionId,
        siteId, code, ...(kind === 'units' ? { type } : { name }) }) });
      setEditing(null); setEditorOpen(false); setNotice('✓ Cambios guardados correctamente. Puedes seguir trabajando.'); await records.reload();
    } catch (issue) { setError(issue.message); }
    finally { actionPending.current = false; setSaving(false); }
  }
  async function deactivate(id) {
    if (actionPending.current) return;
    actionPending.current = true; setSaving(true);
    setError(''); setNotice('');
    try { await api.request(`/resources/${kind}/${id}`, { method: 'DELETE' }); setDeleting(null); setNotice('✓ Registro desactivado.'); await records.reload(); }
    catch (issue) { setError(issue.message); }
    finally { actionPending.current = false; setSaving(false); }
  }
  // Cambios de estado que la API permite: unidades por transición, personal con el campo active.
  async function changeState(item, body, message) {
    if (actionPending.current) return;
    actionPending.current = true; setSaving(true); setError(''); setNotice('');
    try {
      const path = kind === 'units' ? `/resources/units/${item.id}/status` : `/resources/personnel/${item.id}`;
      await api.request(path, { method: 'PATCH', body: JSON.stringify(body) });
      setNotice(`✓ ${message}`); await records.reload();
    } catch (issue) { setError(issue.message); }
    finally { actionPending.current = false; setSaving(false); }
  }
  function stateActions(item) {
    if (kind !== 'units') return item.active
      ? <Button variant="destructive" size="sm" disabled={saving} onClick={() => setDeleting(item.id)}>Desactivar</Button>
      : <Button variant="outline" size="sm" disabled={saving} onClick={() => changeState(item, { active: true }, `${item.code} vuelve a estar activo.`)}>Reactivar</Button>;
    if (item.status === 'out_of_service') return <Button variant="outline" size="sm" disabled={saving} onClick={() => changeState(item, { status: 'available', note: 'Reactivada desde el panel' }, `${item.code} vuelve a estar disponible.`)}>Reactivar</Button>;
    if (item.status === 'maintenance') return <><Button variant="outline" size="sm" disabled={saving} onClick={() => changeState(item, { status: 'available', note: 'Mantenimiento terminado' }, `${item.code} está disponible.`)}>Marcar disponible</Button> <Button variant="destructive" size="sm" disabled={saving} onClick={() => setDeleting(item.id)}>Desactivar</Button></>;
    if (item.status === 'available') return <><Button variant="ghost" size="sm" disabled={saving} onClick={() => changeState(item, { status: 'maintenance', note: 'Enviada a mantenimiento desde el panel' }, `${item.code} pasó a mantenimiento.`)}>Mantenimiento</Button> <Button variant="destructive" size="sm" disabled={saving} onClick={() => setDeleting(item.id)}>Desactivar</Button></>;
    return <small className="muted-note">En servicio: no se puede desactivar</small>;
  }
  function edit(item) {
    setDeleting(null); setSelectedId(''); setEditorOpen(true);
    setEditingInstitutionId(item.institutionId); setEditing(item.id); setSiteId(item.siteId); setCode(item.code); setType(item.type ?? ''); setName(item.name ?? ''); setError(''); setNotice('Editando el registro: modifica los campos y pulsa Guardar cambios.');
  }
  const matching=(records.data??[]).filter(item=>(!siteFilter || item.siteId===siteFilter) && (!statusFilter || (kind==='units' ? item.status===statusFilter : String(Boolean(item.active))===statusFilter)) && `${item.code} ${item.type??item.name??''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const pages=Math.max(1,Math.ceil(matching.length/10)); const currentPage=Math.min(page,pages);
  const selected=(records.data??[]).find(item=>item.id===selectedId);
  function resetEditor() { setEditingInstitutionId(null);setEditing(null);setCode('');setName('');setType('');setSiteId('');setError(''); }
  return <Panel title={title} eyebrow="Recursos institucionales"><Notice kind="error">{error}</Notice><Notice kind={notice.startsWith('Editando el registro:') ? 'info' : 'success'}>{notice}</Notice>
    <Notice kind="error">{records.data ? records.error : ''}</Notice>
    <ActionPanel title={editing ? 'Editar recurso' : 'Registrar recurso'} actionLabel={kind==='units'?'Registrar unidad':'Registrar persona'} open={editorOpen} onToggle={open=>{if(!saving){resetEditor();setEditorOpen(open);}}}>
    <form className="form-grid compact" onChange={() => setNotice('')} onSubmit={create}><Field label="Sede"><select required value={siteId} onChange={(e) => setSiteId(e.target.value)}><option value="">Seleccionar</option>{editorSites.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Identificación del recurso" hint={kind === 'units' ? 'Usa la placa o un nombre interno, por ejemplo: Ambulancia 01.' : 'Usa el código de personal de tu institución.'}><input required placeholder={kind === 'units' ? 'Ej. Ambulancia 01' : 'Ej. Personal 01'} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
      {kind === 'units' ? <Field label="Tipo"><input required value={type} onChange={(e) => setType(e.target.value)} /></Field>
        : <Field label="Nombre"><input required value={name} onChange={(e) => setName(e.target.value)} /></Field>}
      <FormActions busy={saving} onCancel={()=>{resetEditor();setEditorOpen(false);}}><Button size="lg" disabled={saving || sites.loading || !site}>{saving?'Guardando…':editing?'Guardar cambios':kind==='units'?'Agregar unidad':'Agregar persona'}</Button></FormActions></form></ActionPanel>
    {sites.error && <Notice kind="error">No se pudieron cargar las sedes. {sites.error} <Button type="button" variant="outline" onClick={sites.reload}>Reintentar</Button></Notice>}
    {!sites.loading && !sites.error && !sites.data?.length && <p>No hay sedes autorizadas disponibles.</p>}
    <FilterBar label="Filtros de recursos" onReset={()=>{setSearch('');setSiteFilter('');setStatusFilter('');setPage(1);}}>
      <Field label="Buscar recurso"><input type="search" placeholder="Identificación, nombre o tipo" value={search} onChange={event=>{setSearch(event.target.value);setPage(1);}}/></Field>
      <Field label="Filtrar por sede"><select value={siteFilter} onChange={event=>{setSiteFilter(event.target.value);setPage(1);}}><option value="">Todas las sedes autorizadas</option>{(sites.data??[]).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <Field label="Estado del recurso"><select value={statusFilter} onChange={event=>{setStatusFilter(event.target.value);setPage(1);}}><option value="">Todos los estados</option>{kind==='units'?Object.entries(unitLabels).map(([code,label])=><option key={code} value={code}>{label}</option>):<><option value="true">Activo</option><option value="false">Inactivo</option></>}</select></Field>
    </FilterBar>
    {selected && <section className="admin-selection" aria-label="Detalle del recurso"><div className="admin-record-heading"><h3>{selected.code}</h3><Button type="button" variant="outline" size="lg" onClick={()=>setSelectedId('')}>Cerrar detalle</Button></div><dl className="kv"><dt>{kind==='units'?'Tipo':'Nombre'}</dt><dd>{selected.type??selected.name}</dd><dt>Sede</dt><dd>{(sites.data??[]).find(item=>item.id===selected.siteId)?.name??'Sede no disponible'}</dd><dt>Estado</dt><dd>{kind==='units'?unitLabels[selected.status]??'Por confirmar':selected.active?'Activo':'Inactivo'}</dd></dl><Button type="button" size="lg" onClick={()=>edit(selected)}>Editar este recurso</Button></section>}
    {deleting && <ConfirmationDialog title="¿Desactivar este recurso?" onClose={()=>setDeleting(null)} onConfirm={()=>deactivate(deleting)} confirmLabel="Confirmar desactivación" busy={saving}><p>Dejará de estar disponible para nuevas asignaciones. Su historial se conserva.</p></ConfirmationDialog>}
    <div className="notice info" role="status">{kind === 'units' ? `${(records.data ?? []).filter(item => item.status === 'available').length} disponibles · ${(records.data ?? []).filter(item => ['assigned', 'en_route', 'attending', 'returning'].includes(item.status)).length} en servicio · ${(records.data ?? []).length} unidades en tu ámbito` : `${(records.data ?? []).filter(item => item.active).length} personas activas`} · Actualización cada 15 segundos <Button type="button" variant="ghost" size="sm" onClick={() => records.reload()}>Actualizar ahora</Button></div><ErrorBoundaryContent error={!records.data ? records.error : ''} loading={records.loading && !records.data}>{matching.length ? <div className="table-wrap"><Table><TableHeader><TableRow><TableHead>Código</TableHead><TableHead>{kind === 'units' ? 'Tipo' : 'Nombre'}</TableHead><TableHead>Sede</TableHead><TableHead>Estado</TableHead><TableHead>Acciones</TableHead></TableRow></TableHeader><TableBody>
      {matching.slice((currentPage-1)*10,currentPage*10).map((item) => <TableRow key={item.id}><TableCell><strong>{item.code}</strong></TableCell><TableCell>{kind === 'units' ? item.type : item.name}</TableCell><TableCell>{(sites.data ?? []).find((entry) => entry.id === item.siteId)?.name ?? 'Sede no disponible'}</TableCell><TableCell><StateBadge status={kind==='units'?item.status:item.active?'active':'inactive'}>{kind === 'units' ? unitLabels[item.status] ?? 'Estado por confirmar' : item.active ? 'Activo' : 'Inactivo'}</StateBadge></TableCell><TableCell><Button type="button" variant="ghost" size="sm" onClick={()=>setSelectedId(item.id)}>Ver detalle</Button> <Button variant="ghost" size="sm" onClick={() => edit(item)}>Editar</Button> {stateActions(item)}</TableCell></TableRow>)}
    </TableBody></Table></div> : <Empty />}</ErrorBoundaryContent><Pagination page={currentPage} pages={pages} count={matching.length} onChange={setPage} label={kind==='units'?'unidades':'personas'}/></Panel>;
}

export function Resources({ kind }) { return <div className="page-stack"><div className="page-intro"><span className="eyebrow">Administración</span><h1>{kind === 'units' ? 'Unidades' : 'Personal'}</h1></div><ResourceTable key={kind} kind={kind} title={kind === 'units' ? 'Flota institucional' : 'Personal de atención'} /></div>; }
