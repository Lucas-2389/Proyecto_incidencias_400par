import { priorityLabels } from '../../lib/incidentLabels';

export default function PriorityBadge({ priority, unknownLabel = 'Prioridad no informada' }) {
  const label = priorityLabels[priority];
  const urgent = priority === 'high' || priority === 'critical';
  return <span className={`priority-badge priority-badge--${label ? priority : 'unknown'}`}>
    {urgent && <span className="priority-alert" aria-hidden="true">!</span>}
    {label ? `Prioridad ${label.toLocaleLowerCase('es')}` : unknownLabel}
  </span>;
}
