import { Empty as EmptyState, EmptyHeader, EmptyMedia, EmptyDescription } from '@/components/ui/empty';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Children, cloneElement, createElement, isValidElement, useId } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardAction } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Field as UIField, FieldLabel, FieldDescription } from '@/components/ui/field';
import { CircleCheck, TriangleAlert, Info, Inbox } from 'lucide-react';
import { useSession } from '../../lib/session';

export function useRemote(path, dependencies = []) {
  const { api } = useSession();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({});
  const generation = useRef(0);
  const inFlight = useRef(null);
  const currentPath = useRef(path);
  currentPath.current = path;
  const reload = useCallback((options = {}) => {
    if (currentPath.current !== path) return;
    if (!path) { setLoading(false); return; }
    if (inFlight.current?.path === path) return inFlight.current.promise;
    const requestId = ++generation.current;
    if (!options.background) setLoading(true);
    const promise = (async () => {
    try {
      let responseMeta = {};
      const result = await api.request(path, { onResponse(response) {
        responseMeta = { snapshotId: response.headers?.get('X-Audit-Snapshot'), hasMore: response.headers?.get('X-Has-More') === 'true' };
      } });
      if (requestId !== generation.current || currentPath.current !== path) return;
      setData(result); setMeta(responseMeta); setError('');
    } catch (issue) {
      if (requestId === generation.current && currentPath.current === path) setError(issue.message);
    } finally {
      if (requestId === generation.current && currentPath.current === path) setLoading(false);
    }
    })().finally(() => { if(inFlight.current?.promise === promise) inFlight.current = null; });
    inFlight.current = {path,promise};
    return promise;
  }, [api, path]);
  useEffect(() => { reload(); return () => { generation.current += 1; inFlight.current = null; }; }, [reload, ...dependencies]);
  return { data, error, loading, reload, meta };
}

export function Panel({ title, eyebrow, action, children }) {
  return <Card as="section" className="panel ops-panel"><CardHeader><CardTitle><h2>{title}</h2></CardTitle>{eyebrow && <CardDescription>{eyebrow}</CardDescription>}{action && <CardAction>{action}</CardAction>}</CardHeader><CardContent>{children}</CardContent></Card>;
}
export function Notice({ children, kind = 'info' }) {
  if(!children)return null;
  const Icon=kind==='error'||kind==='warn'?TriangleAlert:kind==='success'?CircleCheck:Info;
  return <Alert role={kind==='error'?'alert':'status'} variant={kind==='error'?'destructive':'default'} className={`ops-notice notice ${kind}`}><Icon aria-hidden="true"/><AlertDescription>{children}</AlertDescription></Alert>;
}
export function Empty({ children = 'No hay registros para estos filtros.' }) { return <EmptyState className="ops-empty"><EmptyHeader><EmptyMedia variant="icon"><Inbox aria-hidden="true"/></EmptyMedia><EmptyDescription>{children}</EmptyDescription></EmptyHeader></EmptyState>; }
export function Field({ label, hint, children }) {
  const generated=useId();const id=children?.props?.id??generated;
  const native=isValidElement(children)&&(!['div','span'].includes(children.type));
  const controlProps={...children?.props,id,'aria-describedby':children?.props?.['aria-describedby']??(hint?`${id}-hint`:undefined)};
  const nativeType=children?.type;
  const Control=nativeType==='input'?Input:nativeType==='textarea'?Textarea:nativeType==='select'?NativeSelect:null;
  function connect(node) { if(!isValidElement(node))return node; if(['input','select','textarea'].includes(node.type)) return cloneElement(node,{'aria-label':node.props['aria-label']??label}); return node.props.children?cloneElement(node,{},Children.map(node.props.children,connect)):node; }
  return <UIField className="field ops-field" data-disabled={children?.props?.disabled || undefined}><FieldLabel htmlFor={native?id:undefined}>{label}</FieldLabel>{native?(Control?createElement(Control,controlProps):cloneElement(children,controlProps)):<div className="ops-nested-control">{connect(children)}</div>}{hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}</UIField>;
}
export function Pill({ children, tone = 'neutral' }) { return <Badge variant="secondary" className={`pill ${tone}`}>{children}</Badge>; }

export function friendlyDate(value) { return value ? new Date(value).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Lima' }) : '—'; }

export function ErrorBoundaryContent({ error, loading, children, onRetry }) {
  if (loading) return <div className="ops-loading" role="status"><span>Cargando datos…</span><Skeleton className="h-10 w-full"/><Skeleton className="h-10 w-full"/></div>;
  if (error) return <Notice kind="error"><span>{friendlyError(error)}</span>{onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Reintentar</Button>}</Notice>;
  return children;
}

export const INCIDENT_STAGES = ['reported', 'verifying', 'assigned', 'en_route', 'attending', 'resolved', 'closed'];

// Posición del incidente en su ciclo de vida. `labels` traduce cada etapa; `compact` muestra solo las marcas.
export function StageProgress({ status, labels, compact = false }) {
  const current = INCIDENT_STAGES.indexOf(status);
  if (current < 0) return null;
  if (compact) return <span className="stage-pips" data-stage={status} title={`Etapa ${current + 1} de ${INCIDENT_STAGES.length}`} aria-hidden="true">
    {INCIDENT_STAGES.map((stage, index) => <span key={stage} data-done={index <= current || undefined}/>)}
  </span>;
  return <div className="stage-rail" role="img" aria-label={`Etapa ${current + 1} de ${INCIDENT_STAGES.length}: ${labels[status]}`}>
    <ol aria-hidden="true">{INCIDENT_STAGES.map((stage, index) => <li key={stage} data-stage={stage} data-state={index < current ? 'done' : index === current ? 'current' : 'next'}>
      <span className="stage-rail-bar"/><span className="stage-rail-label">{labels[stage]}</span>
    </li>)}</ol>
  </div>;
}

export function StateBadge({ status, children }) {
  // Las etapas del incidente usan el mismo color que la ruta de atención del dashboard.
  if (INCIDENT_STAGES.includes(status)) return <Badge variant="outline" className="pill state-badge" data-stage={status}>{children}</Badge>;
  const tone = ['closed','resolved','available','active','verified'].includes(status) ? 'success'
    : ['assigned','en_route','attending','verifying','pending'].includes(status) ? 'info'
    : ['out_of_service','inactive','false','rejected'].includes(status) ? 'warn' : 'neutral';
  return <Pill tone={tone}>{children}</Pill>;
}

export function friendlyError(message) {
 const text=String(message);
 if (/failed to fetch|networkerror|network request|load failed|socketexception/i.test(text)) return "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
 if (/HTTP 403/i.test(text)) return "Tu cuenta no tiene permiso para realizar esta acción.";
 if (/HTTP 5\d\d/i.test(text)) return "El servidor no pudo completar la solicitud. Inténtalo nuevamente.";
 return text;
}
