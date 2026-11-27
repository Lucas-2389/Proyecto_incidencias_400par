import { DataTable } from '@/components/shared/DataTable';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { currentRange } from '../config';
import { queryString } from '../api/client';
import { Empty, ErrorBoundaryContent, Panel, Pill, StateBadge, useRemote } from '../ui';
import { statusLabels } from '../incidentLabels';
import PriorityBadge from '../PriorityBadge';
import DistrictField from '../DistrictField';
import { FilterBar } from '../AdminUI';
import { useSession } from '../session';

export default function Dashboard() {
  const { session } = useSession();
  const supervision = session?.user?.roles?.includes('SuperAdministrador');
  const [range] = useState(() => currentRange());
  const [districtId, setDistrictId] = useState('');
  const filters = queryString({ ...range, districtId });
  const stats = useRemote(`/ops/stats${filters}`);
  const incidents = useRemote(`/ops/incidents${filters}`);
  const total = stats.data?.total ?? 0;
  return <div className="page-stack">
    <div className="page-intro"><span className="eyebrow">Vista general</span><h1>{supervision ? 'Supervisión global' : 'Centro de operaciones'}</h1></div>
    <FilterBar label="Territorio del dashboard"><DistrictField value={districtId} onChange={setDistrictId}/><p className="admin-period-note">Últimos siete días · Hora de Perú</p></FilterBar>
    <ErrorBoundaryContent error={stats.error} loading={stats.loading}>
      <div className="metric-grid">
        <Link className="metric metric-link" to={`/incidentes${filters}`}><span>Incidentes</span><strong>{total}</strong><small>Ver reportes del periodo →</small></Link>
        <Link className="metric metric-link" to={`/incidentes${filters}&status=in_progress`}><span>En atención</span><strong>{(stats.data?.byStatus?.assigned ?? 0) + (stats.data?.byStatus?.en_route ?? 0) + (stats.data?.byStatus?.attending ?? 0)}</strong><small>Ver asignados o en curso →</small></Link>
        <Link className="metric metric-link" to={`/incidentes${filters}&status=closed`}><span>Cerrados</span><strong>{stats.data?.byStatus?.closed ?? 0}</strong><small>Ver cierres del periodo →</small></Link>
        <Link className="metric metric-link" to={`/incidentes${filters}&status=in_progress`}><span>Tiempo de asignación</span><strong>{stats.data?.averageAssignmentMinutes == null ? '—' : durationLabel(stats.data.averageAssignmentMinutes)}</strong><small>Promedio · Ver atenciones →</small></Link>
      </div>
    </ErrorBoundaryContent>
    <Panel title="Incidentes recientes" eyebrow="Bandeja" action={<Link className="text-link" to="/incidentes">Ver todos →</Link>}>
      <ErrorBoundaryContent error={incidents.error} loading={incidents.loading}>
        <DataTable label="Incidentes recientes" rows={(incidents.data??[]).slice(0,6)} pageSize={6} empty="No hay incidentes recientes." columns={[
 {key:'reference',label:'Incidente',render:item=><Link className="incident-list-link" to={`/incidentes/${item.id}`}><strong>{item.categoryName?.trim()||'Categoría no disponible'}</strong><small>{item.reference}</small></Link>},
 {key:'status',label:'Estado',render:item=><StateBadge status={item.status}>{statusLabels[item.status]??'Estado por confirmar'}</StateBadge>},
 {key:'priority',label:'Prioridad',render:item=><PriorityBadge priority={item.priority} unknownLabel="Por confirmar"/>},
 {key:'action',label:'Seguimiento',render:item=><Link className="text-link" to={`/incidentes/${item.id}`}>Abrir detalle</Link>}
 ]}/>
      </ErrorBoundaryContent>
    </Panel>
  </div>;
}

function durationLabel(minutes){if(minutes==null)return '—';const seconds=Math.round(Number(minutes)*60);return seconds<60?`${seconds} s`:seconds<3600?`${Math.floor(seconds/60)} min ${seconds%60?`${seconds%60} s`:''}`.trim():`${Math.floor(seconds/3600)} h ${Math.round((seconds%3600)/60)} min`;}
