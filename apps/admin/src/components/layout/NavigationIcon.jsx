import { LayoutDashboard, ClipboardList, MapPinned, Building2, Truck, Users, Phone, History, MapPinHouse, UserRoundCog, ShieldCheck, Settings, UserRound } from 'lucide-react';
const icons={'/':LayoutDashboard,'/incidentes':ClipboardList,'/mapa':MapPinned,'/instituciones':Building2,'/sedes':MapPinHouse,'/cuentas':UserRoundCog,'/unidades':Truck,'/personal':Users,'/directorio':Phone,'/historial':History,'/auditoria':ShieldCheck,'/configuracion':Settings,'/perfil':UserRound};
export default function NavigationIcon({path}){const Icon=icons[path]??ClipboardList;return <Icon aria-hidden="true"/>;}
