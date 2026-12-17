import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Bell, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../../lib/session';
import { Empty, ErrorBoundaryContent, Notice, friendlyDate } from '../shared/ui';

export default function Notifications() {
  const { api } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reading, setReading] = useState(null);
  const [newNotice, setNewNotice] = useState('');
  const knownIds = useRef(null);
  const inFlight = useRef(null);
  const readLock = useRef(false);
  const mounted = useRef(false);
  const revision = useRef(0);
  const area = useRef(null);
  const content = useRef(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = event => {
      if (!area.current?.contains(event.target) && !content.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside, true);
    document.addEventListener('click', closeOutside, true);
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true);
      document.removeEventListener('click', closeOutside, true);
    };
  }, [open]);

  const reload = useCallback(() => {
    if (inFlight.current) return inFlight.current;
    const currentRevision = revision.current;
    setLoading(true);
    const request = api.request('/notifications/mine?unread=true').then(next => {
      if (!mounted.current || currentRevision !== revision.current) return;
      if (knownIds.current !== null) {
        const added = next.find(item => !knownIds.current.has(item.id));
        if (added) setNewNotice(added.title);
      }
      knownIds.current = new Set(next.map(item => item.id));
      setItems(next);
      setError('');
    }).catch(() => {
      if (mounted.current) setError('No se pudieron actualizar los avisos. Revisa tu conexión y pulsa Actualizar.');
    }).finally(() => {
      if (inFlight.current === request) {
        inFlight.current = null;
        if (mounted.current) setLoading(false);
      }
    });
    inFlight.current = request;
    return request;
  }, [api]);

  useEffect(() => {
    mounted.current = true;
    reload();
    const refreshVisible = () => { if (!document.hidden && !readLock.current) reload(); };
    const timer = window.setInterval(refreshVisible, 30000);
    window.addEventListener('focus', refreshVisible);
    return () => { mounted.current = false; window.clearInterval(timer); window.removeEventListener('focus', refreshVisible); };
  }, [reload]);

  async function openNotice(item) {
    if (readLock.current) return;
    readLock.current = true;
    revision.current += 1;
    setReading(item.id);
    try {
      await api.request(`/notifications/${item.id}/read`, { method: 'PATCH' });
      if (!mounted.current) return;
      knownIds.current?.delete(item.id);
      setItems(current => current.filter(entry => entry.id !== item.id));
      setOpen(false);
      setNewNotice('');
      setError('');
      if (item.incidentId) navigate(`/incidentes/${item.incidentId}`);
    } catch {
      if (mounted.current) setError('No se pudo confirmar la apertura del aviso. Actualiza la lista e inténtalo nuevamente.');
    } finally {
      readLock.current = false;
      if (mounted.current) setReading(null);
    }
  }

  return <div className="notification-area" ref={area}>
    <Popover open={open} onOpenChange={value => { setOpen(value); setNewNotice(''); }}>
      <PopoverTrigger asChild><Button variant="outline" type="button" className="notification-button" aria-label={`Avisos: ${items.length} sin leer`}>
        <Bell aria-hidden="true"/><span>Avisos</span>
        {items.length > 0 && <span className="notification-count">{items.length}</span>}
      </Button></PopoverTrigger>
      <PopoverContent ref={content} align="end" sideOffset={10} className="ops-notification-content" aria-label="Avisos sin leer">
        <div className="notification-heading"><strong>Avisos sin leer</strong><Button variant="ghost" size="sm" type="button" disabled={loading || reading !== null} onClick={reload}><RefreshCw aria-hidden="true"/>{loading ? 'Actualizando…' : 'Actualizar'}</Button></div>
        <Notice kind="error">{error}</Notice>
        <ErrorBoundaryContent loading={loading && knownIds.current === null}>
          {items.length ? <div className="notification-list">{items.map(item =>
            <Button variant="ghost" type="button" className="notification-entry" key={item.id} disabled={reading !== null} onClick={() => openNotice(item)}>
              <strong>{item.title}</strong><span>{item.message}</span><small>{reading === item.id ? 'Abriendo aviso…' : friendlyDate(item.createdAt)}</small>
            </Button>)}</div> : !error && <Empty>No tienes avisos pendientes.</Empty>}
        </ErrorBoundaryContent>
      </PopoverContent>
    </Popover>
    {newNotice && !open && <div className="notification-toast" role="status">{newNotice} · Abre Avisos para verlo</div>}
  </div>;
}
