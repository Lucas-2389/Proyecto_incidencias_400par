import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Notice, useRemote } from '../shared/ui';
import { useSession } from '../../lib/session';

const fields = [['isConscious', 'Está consciente'], ['isBreathing', 'Está respirando'], ['hasBleeding', 'Tiene sangrado']];
const toChoice = (value) => (value == null ? '' : value ? 'yes' : 'no');
const fromChoice = (value) => (value === '' ? null : value === 'yes');

function Subcategory({ categoryId, subcategoryId }) {
  const catalog = useRemote(`/catalog/categories/${categoryId}/subcategories`);
  return <>
    <span>Subtipo</span><strong>{catalog.loading ? 'Cargando subtipo…' : catalog.data?.find((item) => item.id === subcategoryId)?.name ?? 'Subtipo no disponible'}</strong>
    {catalog.error && <Notice kind="error">{catalog.error} <Button variant="ghost" size="sm" onClick={catalog.reload}>Reintentar subtipo</Button></Notice>}
  </>;
}

// El ciudadano puede responder «No sé» en la app; el operador completa el triaje al llamar.
function TriageForm({ incident, onSaved, onClose }) {
  const { api } = useSession();
  const [values, setValues] = useState(() => ({
    ...Object.fromEntries(fields.map(([key]) => [key, toChoice(incident[key])])),
    affectedPeople: incident.affectedPeople == null ? '' : String(incident.affectedPeople),
  }));
  const [reason, setReason] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));
  async function submit(event) {
    event.preventDefault();
    const affected = values.affectedPeople.trim();
    if (affected && !/^\d{1,6}$/.test(affected)) { setError('Personas afectadas debe ser un número entero.'); return; }
    setPending(true); setError('');
    try {
      await api.request(`/ops/incidents/${incident.id}/triage`, { method: 'PATCH', body: JSON.stringify({
        ...Object.fromEntries(fields.map(([key]) => [key, fromChoice(values[key])])),
        affectedPeople: affected ? Number(affected) : null,
        reason: reason.trim(),
      }) });
      toast.success('Triaje guardado');
      onClose();
      await onSaved?.();
    } catch (failure) {
      setError(failure.message || 'No se pudo guardar el triaje.');
    } finally { setPending(false); }
  }
  return <form className="triage-form" onSubmit={submit} aria-label="Completar triaje">
    <p>Pregunta a quien reportó (puedes usar «Llamar») y registra lo que confirme.</p>
    <div className="triage-form-grid">
      {fields.map(([key, label]) => <label key={key}>{label}
        <select value={values[key]} onChange={set(key)} disabled={pending}>
          <option value="">No informado</option><option value="yes">Sí</option><option value="no">No</option>
        </select>
      </label>)}
      <label>Personas afectadas
        <input inputMode="numeric" placeholder="No informado" value={values.affectedPeople} onChange={set('affectedPeople')} disabled={pending} />
      </label>
    </div>
    <label>Cómo se confirmó
      <input required maxLength={1000} placeholder="Ej.: confirmado por llamada con el ciudadano" value={reason} onChange={(event) => setReason(event.target.value)} disabled={pending} />
    </label>
    <Notice kind="error">{error}</Notice>
    <div className="triage-form-actions">
      <Button type="button" variant="outline" size="lg" disabled={pending} onClick={onClose}>Cancelar</Button>
      <Button data-stage="verifying" size="lg" disabled={pending || !reason.trim()}>{pending ? 'Guardando…' : 'Guardar triaje'}</Button>
    </div>
  </form>;
}

export default function IncidentTriage({ incident, editable = false, onSaved }) {
  const [editing, setEditing] = useState(false);
  const hasTriage = [...fields.map(([key]) => key), 'subcategoryId', 'affectedPeople'].some((key) => incident[key] != null);
  return <section className="incident-triage" aria-label="Triage rápido">
    <div className="incident-triage-head">
      <h3>Triage rápido</h3>
      {editable && !editing && <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>{hasTriage ? 'Editar triaje' : 'Completar triaje'}</Button>}
    </div>
    {editing ? <TriageForm incident={incident} onSaved={onSaved} onClose={() => setEditing(false)} /> : hasTriage ? <>
      <p>Observaciones de la persona principal descrita en el reporte.</p>
      <div className="kv">
        {fields.map(([key, label]) => <div className="kv-pair" key={key}><span>{label}</span><strong>{incident[key] == null ? 'No informado' : incident[key] ? 'Sí' : 'No'}</strong></div>)}
        <span>Personas afectadas</span><strong>{incident.affectedPeople ?? 'No informado'}</strong>
        {incident.subcategoryId != null ? <Subcategory key={incident.categoryId} categoryId={incident.categoryId} subcategoryId={incident.subcategoryId} /> : <><span>Subtipo</span><strong>No informado</strong></>}
      </div>
    </> : <><p>Triage no informado.</p>{editable && <p className="triage-hint">Llama a quien reportó y usa «Completar triaje».</p>}</>}
  </section>;
}
