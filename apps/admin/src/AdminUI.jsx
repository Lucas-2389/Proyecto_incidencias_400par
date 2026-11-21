import { useEffect, useId, useRef, useState } from 'react';

export function FilterBar({ children, label = 'Filtros', onReset }) {
  return <section className="admin-filter-bar" aria-label={label}><div className="admin-filter-fields">{children}</div>{onReset && <button type="button" className="button ghost" onClick={onReset}>Limpiar filtros</button>}</section>;
}
export function FormActions({ children, onCancel, busy = false, cancelLabel = 'Cancelar cambios' }) {
  return <div className="admin-form-actions">{onCancel && <button type="button" className="button secondary" disabled={busy} onClick={onCancel}>{cancelLabel}</button>}{children}</div>;
}
export function ActionPanel({ title, actionLabel, children, open, onToggle, defaultOpen = false }) {
  const [expanded,setExpanded] = useState(defaultOpen);
  const id = useId();
  const visible = open ?? expanded;
  function toggle() { if(onToggle) onToggle(!visible); else setExpanded(!visible); }
  return <section className="panel admin-action-panel"><div className="panel-heading"><h2>{title}</h2><button type="button" className={`button ${visible ? 'secondary' : 'primary'}`} aria-expanded={visible} aria-controls={id} onClick={toggle}>{visible ? 'Cerrar formulario' : actionLabel}</button></div><div id={id} className="admin-editor-content" hidden={!visible}>{visible ? children : null}</div></section>;
}
export function Pagination({ page, pages, count, onChange, label = 'registros' }) {
  return <nav className="admin-pagination" aria-label={`Paginación de ${label}`}><span>{count} {label} · Página {page} de {pages}</span><button type="button" className="button secondary" disabled={page<=1} onClick={()=>onChange(page-1)}>Anterior</button><button type="button" className="button secondary" disabled={page>=pages} onClick={()=>onChange(page+1)}>Siguiente</button></nav>;
}
export function ConfirmationDialog({ title, children, onClose, onConfirm, confirmLabel = 'Confirmar', busy = false, success = false }) {
  const dialog = useRef(null); const titleId = useId();
  useEffect(()=>{const element=dialog.current;element.showModal();return ()=>element.close();},[]);
  return <dialog ref={dialog} className="admin-dialog" aria-labelledby={titleId} onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    {success && <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#e2eee8"/><path d="m13 24 8 8 15-17" stroke="#246342" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>}
    <h2 id={titleId}>{title}</h2><div className="admin-dialog-body">{children}</div><FormActions busy={busy} onCancel={onConfirm ? onClose : undefined} cancelLabel="Cancelar"><button autoFocus type="button" className="button primary" disabled={busy} onClick={onConfirm ?? onClose}>{busy?'Procesando…':onConfirm?confirmLabel:'Entendido'}</button></FormActions>
  </dialog>;
}
