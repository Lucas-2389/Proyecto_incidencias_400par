import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { Field, Notice, useRemote } from '../shared/ui';
import { LockIcon } from '../../pages/Organization';

export default function RegionalDistrictField({ value, onChange, label = 'Distrito', required = false, emptyLabel = 'Seleccionar distrito' }) {
  const catalog = useRemote('/territory/ayacucho/reference-boundaries');
  const registered = useRemote('/territory/districts');
  const [chosenProvince, setProvince] = useState(null);
  const records = catalog.data?.features?.map(feature => feature.properties) ?? [];
  const byCode = new Map((registered.data ?? []).map(district => [district.code, district]));
  const selected = (registered.data ?? []).find(district => String(district.id) === String(value));
  const selectedReference = records.find(district => district.code === selected?.code);
  const province = chosenProvince ?? selectedReference?.provinceCode ?? (selected?.code?.startsWith('DEMO-') ? 'demo' : '');
  const provinces = [...new Map(records.map(district => [district.provinceCode, district.provinceName])).entries()].sort((a,b) => a[1].localeCompare(b[1]));
  return <div className="regional-fields">
    <Field label="Departamento" hint="Ámbito regional de este sistema."><span className="site-input-wrap"><LockIcon/><select aria-label="Departamento" value="05" disabled><option value="05">Ayacucho</option></select></span></Field>
    <Field label="Provincia"><select value={province} onChange={event => { setProvince(event.target.value); onChange(''); }}><option value="">Seleccionar provincia</option>{(registered.data ?? []).some(d=>d.code?.startsWith('DEMO-')) && <option value="demo">Huamanga · referencias</option>}{provinces.map(([code,name]) => <option key={code} value={code}>{name}</option>)}</select></Field>
    <Field label={required ? `${label} *` : label} hint={!province ? 'Selecciona primero una provincia' : undefined}><select required={required} value={value} disabled={!province || registered.loading || Boolean(registered.error)} onChange={event => onChange(event.target.value)}><option value="">{emptyLabel}</option>
      {records.filter(district => district.provinceCode === province).map(district => <option key={district.code} value={byCode.get(district.code)?.id ?? `pending-${district.code}`} disabled={!byCode.has(district.code)}>{district.name}{!byCode.has(district.code) ? ' · pendiente de registrar' : ''}</option>)}
      {province === 'demo' && <optgroup label="Referencias sin UBIGEO oficial">{(registered.data ?? []).filter(district => district.code?.startsWith('DEMO-')).map(district => <option key={district.id} value={district.id}>{district.name}</option>)}</optgroup>}
      {selected && !selectedReference && !selected.code?.startsWith('DEMO-') && <option value={selected.id}>{selected.name}</option>}
    </select></Field>
    {catalog.error && <Notice kind="error">No se pudo cargar la referencia regional. <Button type="button" variant="ghost" size="sm" onClick={catalog.reload}>Reintentar catálogo</Button></Notice>}
    {registered.error && <Notice kind="error">No se pudieron cargar los distritos registrados. <Button type="button" variant="ghost" size="sm" onClick={registered.reload}>Reintentar distritos</Button></Notice>}
    {!catalog.loading && !catalog.error && <aside className="territory-callout"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v2"/></svg><div>Los distritos pendientes requieren importación validada para poder seleccionarlos.<small>Fuente: INDECI · referencia regional del proyecto.</small></div></aside>}
  </div>;
}
