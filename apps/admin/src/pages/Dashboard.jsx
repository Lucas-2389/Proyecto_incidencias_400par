import { DataTable } from '@/components/shared/DataTable';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Siren } from 'lucide-react';
import { currentRange } from '../config';
import { queryString } from '../api/client';
import { ErrorBoundaryContent, Panel, StateBadge, useRemote } from '../components/shared/ui';
import { priorityLabels, statusLabels } from '../lib/incidentLabels';
import PriorityBadge from '../components/incidents/PriorityBadge';
import DistrictField from '../components/territory/DistrictField';
import { FilterBar } from '../components/shared/AdminUI';
import { useSession } from '../lib/session';

// Etapas reales del ciclo de vida, en orden: la franja muestra dónde está cada incidente.
const STAGES = ['reported', 'verifying', 'assigned', 'en_route', 'attending', 'resolved', 'closed'];
const PRIORITIES = ['critical', 'high', 'normal', 'low'];
const limaDay = value => new Date(value).toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

export default function Dashboard() {
  const { session } = useSession();
  const supervision = session?.user?.roles?.includes('SuperAdministrador');
  const [range] = useState(() => currentRange());
  const [districtId, setDistrictId] = useState('');
  const filters = queryString({ ...range, districtId });
  const stats = useRemote(`/ops/stats${filters}`);
  const incidents = useRemote(`/ops/incidents${filters}`);
  // Las cifras se renuevan solas cada 30 s mientras la pestaña está visible, como la bandeja.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden) return;
      stats.reload({ background: true });
      incidents.reload({ background: true });
    }, 30000);
    return () => clearInterval(timer);
  }, [stats.reload, incidents.reload]);
  const byStatus = stats.data?.byStatus ?? {};
  const total = stats.data?.total ?? 0;
  const inProgress = (byStatus.assigned ?? 0) + (byStatus.en_route ?? 0) + (byStatus.attending ?? 0);
  const urgentOpen = (incidents.data ?? []).filter(item => ['critical', 'high'].includes(item.priority) && !['resolved', 'closed'].includes(item.status)).length;

  return <div className="page-stack dashboard-page">
    <header className="page-intro dashboard-intro">
      <h1>{supervision ? 'Supervisión global' : 'Centro de operaciones'}</h1>
      <p>Situación de los últimos siete días, en hora de Perú.</p>
    </header>
    <FilterBar label="Territorio del dashboard"><DistrictField value={districtId} onChange={setDistrictId}/></FilterBar>

    <ErrorBoundaryContent error={stats.error} loading={stats.loading}>
      <section className="care-route" aria-labelledby="care-route-title">
        <div className="care-route-head">
          <h2 id="care-route-title">Ruta de atención</h2>
          <p>Cada tramo es una etapa; su ancho muestra cuántos incidentes hay en ella.</p>
        </div>
        <ol className="care-route-track">
          {STAGES.map(stage => {
            const count = byStatus[stage] ?? 0;
            return <li key={stage} data-stage={stage} data-empty={count === 0 || undefined} style={{ flexGrow: count || 0.35 }}>
              <Link to={`/incidentes${filters}&status=${stage}`} aria-label={`${count} ${statusLabels[stage]}`}>
                <strong>{count}</strong><span>{statusLabels[stage]}</span>
              </Link>
            </li>;
          })}
        </ol>
        <div className="care-route-summary">
          <Link className="summary-link" to={`/incidentes${filters}`}>Incidentes <strong>{total}</strong></Link>
          <Link className="summary-link" to={`/incidentes${filters}&status=in_progress`}>En atención <strong>{inProgress}</strong></Link>
          <Link className="summary-link" to={`/incidentes${filters}&status=closed`}>Cerrados <strong>{byStatus.closed ?? 0}</strong></Link>
          <span className="summary-note"><Clock3 aria-hidden="true"/>Asignación promedio <strong>{durationLabel(stats.data?.averageAssignmentMinutes)}</strong></span>
          {urgentOpen > 0 && <span className="summary-alert"><Siren aria-hidden="true"/>{urgentOpen} {urgentOpen === 1 ? 'urgente sin cerrar' : 'urgentes sin cerrar'}</span>}
        </div>
      </section>
    </ErrorBoundaryContent>

    <div className="dashboard-columns">
      <Panel title="Reportes por día">
        {incidents.error
          ? <p className="chart-empty">El gráfico aparecerá cuando la bandeja vuelva a cargar.</p>
          : <ErrorBoundaryContent loading={incidents.loading}><DailyChart incidents={incidents.data ?? []} range={range}/></ErrorBoundaryContent>}
      </Panel>
      <Panel title="Incidentes recientes" action={<Link className="text-link" to="/incidentes">Ver todos</Link>}>
        <ErrorBoundaryContent error={incidents.error} loading={incidents.loading}>
          <DataTable label="Incidentes recientes" rows={(incidents.data ?? []).slice(0, 6)} pageSize={6} empty="No hay incidentes recientes." columns={[
            { key: 'reference', label: 'Incidente', render: item => <Link className="incident-list-link" to={`/incidentes/${item.id}`}><strong>{item.categoryName?.trim() || 'Categoría no disponible'}</strong><small>{item.reference}</small></Link> },
            { key: 'status', label: 'Estado', render: item => <StateBadge status={item.status}>{statusLabels[item.status] ?? 'Estado por confirmar'}</StateBadge> },
            { key: 'priority', label: 'Prioridad', render: item => <PriorityBadge priority={item.priority} unknownLabel="Por confirmar"/> },
          ]}/>
        </ErrorBoundaryContent>
      </Panel>
    </div>
  </div>;
}

function DailyChart({ incidents, range }) {
  const days = useMemo(() => {
    const end = new Date(range.to);
    const list = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(end.getTime() - (6 - index) * 86400000);
      return { key: limaDay(date), label: date.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', timeZone: 'America/Lima' }), counts: {}, total: 0 };
    });
    const byKey = new Map(list.map(day => [day.key, day]));
    for (const item of incidents) {
      const day = item.createdAt && byKey.get(limaDay(item.createdAt));
      if (!day) continue;
      const priority = PRIORITIES.includes(item.priority) ? item.priority : 'unknown';
      day.counts[priority] = (day.counts[priority] ?? 0) + 1;
      day.total += 1;
    }
    return list;
  }, [incidents, range.to]);
  const max = Math.max(1, ...days.map(day => day.total));
  if (!days.some(day => day.total)) return <p className="chart-empty">Sin reportes en los últimos siete días.</p>;
  return <figure className="daily-chart">
    <ol className="daily-bars">
      {days.map(day => <li key={day.key} aria-label={`${day.label}: ${day.total} ${day.total === 1 ? 'reporte' : 'reportes'}`}>
        <span className="daily-total">{day.total || ''}</span>
        <span className="daily-stack" style={{ height: `${(day.total / max) * 100}%` }}>
          {[...PRIORITIES, 'unknown'].map(priority => day.counts[priority]
            ? <span key={priority} data-priority={priority} style={{ flexGrow: day.counts[priority] }} title={`${priorityLabels[priority] ?? 'Sin prioridad'}: ${day.counts[priority]}`}/>
            : null)}
        </span>
        <span className="daily-label">{day.label}</span>
      </li>)}
    </ol>
    <figcaption className="daily-legend">
      {PRIORITIES.map(priority => <span key={priority} data-priority={priority}>{priorityLabels[priority]}</span>)}
    </figcaption>
  </figure>;
}

function durationLabel(minutes) {
  if (minutes == null) return '—';
  const seconds = Math.round(Number(minutes) * 60);
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ${seconds % 60 ? `${seconds % 60} s` : ''}`.trim();
  return `${Math.floor(seconds / 3600)} h ${Math.round((seconds % 3600) / 60)} min`;
}
