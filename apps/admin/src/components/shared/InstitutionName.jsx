// Fixture names can contain generated UUIDs. Preserve the full value on demand.
export default function InstitutionName({name}) {
 const value=name||'Institución no disponible';
 const clean=value.replace(/\s+[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/ig,'');
 return clean===value?<span>{value}</span>:<span>{clean}<details className="technical-name"><summary>Referencia técnica</summary><code>{value}</code></details></span>;
}
