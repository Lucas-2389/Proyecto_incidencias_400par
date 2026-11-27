import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useSession } from './session';
import { Empty, Field, Notice, Panel, Pill, friendlyDate, useRemote } from './ui';

const institutions = { municipalidad: 'Municipalidad', pnp: 'PNP', samu: 'SAMU', bomberos: 'Bomberos' };
const statuses = { pending_center: 'Pendiente en central', sent: 'Enviado al destino', accepted: 'Aceptado', rejected: 'Rechazado' };

export default function ReferralFlow({ incidentId }) {
  const { api, session } = useSession();
  const referrals = useRemote(`/ops/incidents/${incidentId}/referrals`);
  const [destination, setDestination] = useState({});
  const [reason, setReason] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const superAdmin = session?.user?.roles?.includes('SuperAdministrador');
  async function act(path, method, body, message) {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api.request(path, { method, body: JSON.stringify(body) });
      setNotice(message);
      await referrals.reload();
    } catch (issue) { setError(issue.message); }
    finally { setBusy(false); }
  }
  async function prepare() {
    await act(`/ops/incidents/${incidentId}/referrals/prepare`, 'POST', {}, 'Se revisaron las opciones de derivación autorizadas.');
  }
  return <Panel title="Centrales de derivación" eyebrow="Coordinación institucional">
    <p>Las centrales reciben una solicitud separada cuando falta una sede local elegible. Aceptar una derivación asigna el incidente a la sede receptora, sin despachar unidades automáticamente.</p>
    <Notice kind="error">{error || referrals.error}</Notice><Notice kind="success">{notice}</Notice>
    {referrals.error && <Button type="button" className="button ghost" onClick={referrals.reload}>Reintentar</Button>}
    {!superAdmin && <Button type="button" className="button secondary" disabled={busy} onClick={prepare}>Buscar derivaciones pendientes</Button>}
    {referrals.loading && !referrals.data ? <p role="status">Cargando derivaciones…</p>
      : referrals.data?.length ? <div className="referral-list">{referrals.data.map((item) => <article className="referral-card" key={item.id}>
        <div className="row-between"><strong>{institutions[item.institutionType] ?? item.institutionType} · {item.districtName}</strong><Pill tone={item.status === 'rejected' ? 'warn' : item.status === 'accepted' ? 'success' : 'neutral'}>{statuses[item.status] ?? item.status}</Pill></div>
        <p>Central: {item.centerSiteName}{item.destinationSiteName ? ` → ${item.destinationSiteName}` : ''}</p>
        {item.forwardingReason && <p>Motivo de derivación: {item.forwardingReason}</p>}
        {item.decisionReason && <p>Respuesta: {item.decisionReason}</p>}
        {!superAdmin && item.status === 'pending_center' && item.destinationOptions?.length > 0 && <form className="form-grid compact" onSubmit={(event) => {
          event.preventDefault();
          act(`/ops/incidents/${incidentId}/referrals/${item.id}/forward`, 'POST', {
            destinationSiteId: destination[item.id] || item.destinationOptions[0].siteId,
            reason: reason[item.id] || '',
          }, 'Derivación enviada a la sede seleccionada.');
        }}>
          <Field label="Sede receptora"><select required value={destination[item.id] || item.destinationOptions[0].siteId} onChange={(event) => setDestination((value) => ({ ...value, [item.id]: event.target.value }))}>
            {item.destinationOptions.map((site) => <option key={site.siteId} value={site.siteId}>{site.siteName}</option>)}
          </select></Field>
          <Field label="Motivo de derivación"><textarea required maxLength={1000} value={reason[item.id] || ''} onChange={(event) => setReason((value) => ({ ...value, [item.id]: event.target.value }))} /></Field>
          <Button className="button primary" disabled={busy}>Enviar derivación</Button>
        </form>}
        {!superAdmin && item.status === 'pending_center' && !item.destinationOptions?.length && <Notice kind="warn">No hay una sede activa con personal autorizado en este distrito.</Notice>}
        {!superAdmin && item.status === 'sent' && <div className="referral-decision">
          <Field label="Motivo si se rechaza"><input maxLength={1000} value={reason[item.id] || ''} onChange={(event) => setReason((value) => ({ ...value, [item.id]: event.target.value }))} /></Field>
          <Button type="button" className="button primary" disabled={busy} onClick={() => act(`/ops/incidents/${incidentId}/referrals/${item.id}/decision`, 'PATCH', { decision: 'accept' }, 'Derivación aceptada. La sede puede continuar con una asignación operativa explícita.')}>Aceptar derivación</Button>
          <Button type="button" className="button ghost" disabled={busy || !reason[item.id]?.trim()} onClick={() => act(`/ops/incidents/${incidentId}/referrals/${item.id}/decision`, 'PATCH', { decision: 'reject', reason: reason[item.id] }, 'Derivación rechazada con motivo registrado.')}>Rechazar con motivo</Button>
        </div>}
        {item.history?.length > 0 && <details><summary>Historial de derivación</summary><ol>{item.history.map((entry, index) => <li key={`${entry.eventType}-${index}`}>{statuses[entry.newStatus] ?? entry.newStatus} · {friendlyDate(entry.createdAt)}{entry.actorName ? ` · ${entry.actorName}` : ''}{entry.reason ? ` · ${entry.reason}` : ''}</li>)}</ol></details>}
      </article>)}</div> : <Empty>Aún no hay derivaciones para este reporte. Solo se crean si falta un receptor local y hay una central configurada en el distrito.</Empty>}
  </Panel>;
}
