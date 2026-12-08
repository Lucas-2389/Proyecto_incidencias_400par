import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { Panel } from './ui';

export function FilterBar({ children, label = 'Filtros', onReset }) {
  return <section className="admin-filter-bar" aria-label={label}><div className="admin-filter-fields">{children}</div>{onReset && <Button type="button" variant="secondary" size="lg" onClick={onReset}>Limpiar filtros</Button>}</section>;
}
export function FormActions({ children, onCancel, busy = false, cancelLabel = 'Cancelar cambios' }) {
  return <div className="admin-form-actions">{onCancel && <Button type="button" variant="outline" size="lg" disabled={busy} onClick={onCancel}>{cancelLabel}</Button>}{children}</div>;
}
export function ActionPanel({ title, actionLabel, children, open, onToggle, defaultOpen = false }) {
  const [expanded,setExpanded] = useState(defaultOpen);
  const id = useId();
  const visible = open ?? expanded;
  const editorRef = useRef(null);
  useEffect(() => { if (visible) editorRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }, [visible]);
  function toggle() { if(onToggle) onToggle(!visible); else setExpanded(!visible); }
  return <Panel title={title} action={<Button type="button" variant={visible ? 'outline' : 'default'} size="lg" aria-expanded={visible} aria-controls={id} onClick={toggle}>{visible ? 'Cerrar formulario' : actionLabel}</Button>}><div ref={editorRef} id={id} className="admin-editor-content" hidden={!visible}>{visible ? children : null}</div></Panel>;
}
export function Pagination({ page, pages, count, onChange, label = 'registros' }) {
  return <nav className="admin-pagination" aria-label={`Paginación de ${label}`}><span>{count} {label} · Página {page} de {pages}</span><Button type="button" variant="outline" size="lg" disabled={page<=1} onClick={()=>onChange(page-1)}>Anterior</Button><Button type="button" variant="outline" size="lg" disabled={page>=pages} onClick={()=>onChange(page+1)}>Siguiente</Button></nav>;
}
export function ConfirmationDialog({ title, children, onClose, onConfirm, confirmLabel = 'Confirmar', busy = false, success = false }) {
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}><DialogContent showCloseButton={!busy} className="ops-dialog"><DialogHeader>{success && <CheckCircle2 className="confirmation-icon" aria-hidden="true"/>}<DialogTitle>{title}</DialogTitle><DialogDescription>Revisa la información antes de continuar.</DialogDescription></DialogHeader><div className="admin-dialog-body">{children}</div><FormActions busy={busy} onCancel={onConfirm?onClose:undefined} cancelLabel="Cancelar"><Button disabled={busy} onClick={onConfirm??onClose}>{busy?'Procesando…':onConfirm?confirmLabel:'Entendido'}</Button></FormActions></DialogContent></Dialog>;
}
