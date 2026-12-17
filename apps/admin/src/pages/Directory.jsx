import InstitutionName from '@/components/shared/InstitutionName';
import { DataTable } from '@/components/shared/DataTable';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useSession } from '../lib/session';
import { queryString } from '../api/client';
import { Empty, ErrorBoundaryContent, Field, Notice, Panel, useRemote } from '../components/shared/ui';
import { ActionPanel, ConfirmationDialog, FilterBar, FormActions } from '../components/shared/AdminUI';
import DistrictField from '../components/territory/DistrictField';

const emptyContact = { name: '', phone: '', scope: 'local', districtId: '', institutionId: '', siteId: '' };

export default function Directory() {
  const { api, session } = useSession();
  const [districtId, setDistrictId] = useState('');
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('');
  const [publication, setPublication] = useState('published');
  const entries = useRemote(`/admin/directory${queryString({ districtId })}`);
  const institutions = useRemote('/admin/institutions');
  const sites = useRemote('/admin/sites');
  const [values, setValues] = useState(emptyContact);
  const [formOpen,setFormOpen] = useState(false);
  const [deleting,setDeleting] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const matching = (entries.data ?? []).filter(entry =>
    (!scopeFilter || entry.scope === scopeFilter) &&
    (!institutionFilter || entry.institutionId === institutionFilter) &&
    (!publication || (publication === 'published' ? entry.active : !entry.active)) &&
    `${entry.name} ${entry.phone} ${entry.institutionName ?? ''} ${entry.siteName ?? ''} ${entry.districtName ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  function update(key, value) {
    setValues((current) => ({ ...current, [key]: value,
      ...(key === 'institutionId' ? { siteId: '' } : {}),
      ...(key === 'scope' ? { districtId: '', institutionId: '', siteId: '' } : {}) }));
  }
  async function submit(event) {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await api.request(`/admin/directory${editing ? `/${editing}` : ''}`, { method: editing ? 'PATCH' : 'POST', body: JSON.stringify({
        name: values.name, phone: values.phone, scope: values.scope,
        districtId: values.scope === 'local' ? Number(values.districtId) : null,
        institutionId: values.scope === 'local' ? values.institutionId : null,
        siteId: values.scope === 'local' ? values.siteId || null : null,
      }) });
      setValues(emptyContact); setEditing(null); setFormOpen(false); setNotice(editing ? 'Contacto actualizado.' : 'Contacto agregado.');
      await entries.reload();
    } catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  async function reactivate(entry) {
    if (saving) return;
    setSaving(true); setError(''); setNotice('');
    try {
      await api.request(`/admin/directory/${entry.id}/reactivate`, { method: 'POST' });
      setNotice('Contacto publicado nuevamente.');
      await entries.reload();
    } catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  async function deactivate(entry) {
    if(saving)return;
    setSaving(true);
    setError('');
    try { await api.request(`/admin/directory/${entry.id}`, { method: 'DELETE' }); setDeleting(null); setNotice('Contacto desactivado.'); await entries.reload(); }
    catch (issue) { setError(issue.message); }
    finally { setSaving(false); }
  }
  return <div className="page-stack">
    <div className="page-intro"><span className="eyebrow">Servicios</span><h1>Contactos de emergencia</h1></div>
    <Notice kind="error">{error}</Notice><Notice kind="success">{notice}</Notice>
    <div className="directory-actions"><Button onClick={()=>{setEditing(null);setValues(emptyContact);setFormOpen(true);}}>Registrar contacto</Button></div>
    <Dialog open={formOpen} onOpenChange={open=>{if(!saving)setFormOpen(open);}}><DialogContent className="ops-dialog ops-editor-dialog"><DialogHeader><DialogTitle>{editing?'Editar contacto':'Registrar contacto'}</DialogTitle><DialogDescription>Publica únicamente teléfonos institucionales verificados.</DialogDescription></DialogHeader>
      <form className="form-grid compact" onSubmit={submit}>
        <Field label="Nombre"><input required maxLength={150} value={values.name} onChange={(event) => update('name', event.target.value)} /></Field>
        <Field label="Teléfono"><input required type="tel" value={values.phone} onChange={(event) => update('phone', event.target.value)} /></Field>
        <Field label="Ámbito"><select value={values.scope} onChange={(event) => update('scope', event.target.value)}><option value="local">Local</option>
          {session.user.roles.includes('SuperAdministrador') && <option value="national">Nacional</option>}
        </select></Field>
        {values.scope === 'local' && <>
          <DistrictField required label="Distrito del contacto" value={values.districtId} onChange={(value) => update('districtId', value)} />
          <Field label="Institución"><select required value={values.institutionId} disabled={institutions.loading} onChange={(event) => update('institutionId', event.target.value)}><option value="">Seleccionar</option>
            {(institutions.data ?? []).map((institution) => <option key={institution.id} value={institution.id}>{institution.name}</option>)}
          </select></Field>
          <Field label="Sede (opcional)"><select value={values.siteId} disabled={sites.loading} onChange={(event) => update('siteId', event.target.value)}><option value="">Contacto institucional</option>
            {(sites.data ?? []).filter((site) => site.institutionId === values.institutionId).map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
          </select></Field>
        </>}
        <FormActions busy={saving} onCancel={()=>{setEditing(null);setValues(emptyContact);setFormOpen(false);}}><Button size="lg" disabled={saving}>{saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar contacto'}</Button></FormActions>
      </form>
    </DialogContent></Dialog>
    {deleting && <ConfirmationDialog title={`¿Desactivar ${deleting.name}?`} onClose={()=>setDeleting(null)} onConfirm={()=>deactivate(deleting)} confirmLabel="Desactivar contacto" busy={saving}><p>Dejará de aparecer en el directorio público.</p></ConfirmationDialog>}
    <Panel title="Contactos publicados">
      <FilterBar label="Filtros de contactos">
        <Field label="Buscar contacto"><input type="search" placeholder="Nombre, teléfono o sede" value={search} onChange={event=>setSearch(event.target.value)}/></Field>
        <Field label="Ámbito del contacto"><select value={scopeFilter} onChange={event=>setScopeFilter(event.target.value)}><option value="">Todos los ámbitos</option><option value="national">Nacional</option><option value="local">Local</option></select></Field>
        <Field label="Filtrar por institución"><select value={institutionFilter} onChange={event=>setInstitutionFilter(event.target.value)}><option value="">Todas las instituciones</option>{(institutions.data??[]).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <DistrictField label="Distrito del listado" value={districtId} onChange={setDistrictId}/>
        <Field label="Publicación"><select value={publication} onChange={event=>setPublication(event.target.value)}><option value="published">Publicados</option><option value="inactive">Desactivados</option><option value="">Todos los estados</option></select></Field>
        <Button type="button" variant="outline" size="lg" onClick={()=>{setSearch('');setScopeFilter('');setInstitutionFilter('');setDistrictId('');setPublication('published');}}>Restablecer filtros</Button>
      </FilterBar>
      <ErrorBoundaryContent loading={entries.loading} error={entries.error}>
        <DataTable key={JSON.stringify([districtId,search,scopeFilter,institutionFilter,publication])} label="Contactos publicados" rows={matching} empty="No hay contactos que coincidan con estos filtros." columns={[
          {key:'name',label:'Contacto',render:entry=><strong>{entry.name}</strong>},
          {key:'phone',label:'Teléfono',render:entry=><a href={`tel:${entry.phone}`}>{entry.phone}</a>},
          {key:'institution',label:'Institución / Sede',render:entry=><><InstitutionName name={entry.institutionName||'Nacional'}/><small>{entry.siteName||'Contacto institucional'}</small></>},
          {key:'district',label:'Distrito',render:entry=>entry.scope==='national'?'Todo el país':entry.districtName??'Distrito no disponible'},
          {key:'publication',label:'Publicación',render:entry=>entry.active?'Publicado':'Desactivado'},
          {key:'actions',label:'Acciones',render:entry=><div className="table-actions"><Button variant="outline" size="sm" onClick={()=>{setFormOpen(true);setEditing(entry.id);setValues({name:entry.name,phone:entry.phone,scope:entry.scope,districtId:entry.districtId??'',institutionId:entry.institutionId??'',siteId:entry.siteId??''});}}>Editar contacto</Button>{!entry.active && <Button variant="outline" size="sm" disabled={saving} onClick={()=>reactivate(entry)}>Publicar nuevamente</Button>}<Button variant="ghost" size="sm" className="text-destructive" disabled={!entry.active} onClick={()=>setDeleting(entry)}>Desactivar</Button></div>}
        ]}/>
      </ErrorBoundaryContent>
    </Panel>
  </div>;
}
