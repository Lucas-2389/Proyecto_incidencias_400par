import { PROFILE } from './config.js';

const ms = value => (value === undefined ? '—' : `${value.toFixed(1)} ms`);

function text(name, data) {
  const m = data.metrics;
  const duration = m.http_req_duration?.values ?? {};
  const lines = [
    `Prueba: ${name} · perfil: ${PROFILE}`,
    `Solicitudes: ${m.http_reqs?.values.count ?? 0} (${(m.http_reqs?.values.rate ?? 0).toFixed(1)}/s)`,
    `Errores HTTP: ${((m.http_req_failed?.values.rate ?? 0) * 100).toFixed(2)} %`,
    `Checks correctos: ${((m.checks?.values.rate ?? 0) * 100).toFixed(2)} %`,
    `Latencia: media ${ms(duration.avg)} · p(90) ${ms(duration['p(90)'])} · p(95) ${ms(duration['p(95)'])} · máx ${ms(duration.max)}`,
    `Usuarios virtuales máximos: ${m.vus_max?.values.max ?? '—'}`,
    '',
    'Latencia p(95) por endpoint:',
  ];
  for (const [key, metric] of Object.entries(m)) {
    const match = key.match(/^http_req_duration\{endpoint:(.+)\}$/);
    if (match) lines.push(`  ${match[1]}: ${ms(metric.values['p(95)'])}`);
  }
  lines.push('', 'Umbrales:');
  for (const [key, metric] of Object.entries(m)) {
    for (const [rule, result] of Object.entries(metric.thresholds ?? {})) lines.push(`  ${result.ok ? 'OK   ' : 'FALLA'} ${key} ${rule}`);
  }
  return lines.join('\n') + '\n';
}

// Guarda el resumen en tests/load/results/ para usarlo como evidencia en el informe.
export function summaryFor(name) {
  return function handleSummary(data) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const file = `tests/load/results/${name}-${PROFILE}-${stamp}`;
    const report = text(name, data);
    return { stdout: report, [`${file}.json`]: JSON.stringify(data, null, 2), [`${file}.txt`]: report };
  };
}
