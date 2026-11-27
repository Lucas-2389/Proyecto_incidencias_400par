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
import { useSession } from './session';

export function useRemote(path, dependencies = []) {
  const { api } = useSession();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({});
  const generation = useRef(0);
  const currentPath = useRef(path);
  currentPath.current = path;
  const reload = useCallback(async () => {
    if (currentPath.current !== path) return;
    if (!path) { setLoading(false); return; }
    const requestId = ++generation.current;
    setLoading(true);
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
  }, [api, path]);
  useEffect(() => { reload(); return () => { generation.current += 1; }; }, [reload, ...dependencies]);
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
export function Empty({ children = 'No hay registros para estos filtros.' }) { return <div className="empty ops-empty"><Inbox aria-hidden="true"/><p>{children}</p></div>; }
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

export function ErrorBoundaryContent({ error, loading, children }) {
  if (loading) return <div className="ops-loading" role="status"><span>Cargando datos…</span><Skeleton className="h-10 w-full"/><Skeleton className="h-10 w-full"/></div>;
  if (error) return <Notice kind="error">{error}</Notice>;
  return children;
}

export function StateBadge({ status, children }) {
  const tone = ['closed','resolved','available','active','verified'].includes(status) ? 'success'
    : ['assigned','en_route','attending','verifying','pending'].includes(status) ? 'info'
    : ['out_of_service','inactive','false','rejected'].includes(status) ? 'warn' : 'neutral';
  return <Pill tone={tone}>{children}</Pill>;
}
