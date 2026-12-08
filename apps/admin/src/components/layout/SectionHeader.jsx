import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
const names={'/':'Dashboard','/incidentes':'Incidentes','/mapa':'Mapa operativo','/instituciones':'Instituciones','/sedes':'Sedes','/cuentas':'Cuentas y accesos','/directorio':'Contactos de emergencia','/historial':'Historial y estadísticas','/auditoria':'Auditoría','/configuracion':'Configuración','/perfil':'Mi cuenta','/unidades':'Unidades','/personal':'Personal'};
export default function SectionHeader({collapsed,onToggle,institutionsLabel='Instituciones'}) {
 const {pathname}=useLocation();const root='/'+pathname.split('/')[1];
 return <div className="section-navigation"><Button variant="ghost" size="icon" aria-label={collapsed?'Expandir menú':'Plegar menú'} onClick={onToggle}>{collapsed?<PanelLeftOpen/>:<PanelLeftClose/>}</Button><nav aria-label="Ruta actual"><Link to="/">Operaciones</Link><ChevronRight aria-hidden="true"/><span>{root==='/instituciones' ? institutionsLabel : names[root]??'Detalle de incidente'}</span>{pathname.split('/').length>2 && <><ChevronRight aria-hidden="true"/><span>Detalle</span></>}</nav></div>;
}
