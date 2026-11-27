# Modernización del panel React

Validación local: 27 de noviembre de 2026. Rama `codex/preparar-fases-1-2`.

## Alcance
- Sistema visual azul institucional con shadcn/ui (Radix), Tailwind, Lucide, DM Sans y Manrope. Se mantiene React JSX y React Leaflet.
- Componentes comunes: tarjetas, campos accesibles, botones, estados, tablas paginadas, avisos, diálogos y encabezado de navegación. Menú plegable y adaptación móvil.
- Dashboard e incidentes: métricas enlazadas, listado compacto y estados legibles. Mapa con filtros laterales, búsqueda de categorías y capas seleccionables.
- Instituciones, sedes, cuentas y contactos: listado/detalle, edición contextual, confirmaciones y formularios modales donde corresponde.
- Historial y Auditoría reutilizan el mismo componente con alcance inicial diferenciado; Perfil conserva sus validaciones. Configuración presenta su alcance real sin simular ajustes editables.
- Recursos y derivaciones reutilizan botones, formularios y estados. Se conservan rutas, permisos y llamadas API.

## Evidencia
- `npm test --prefix apps/admin`: 15 archivos, 88 pruebas aprobadas. Incluye permisos, navegación, formularios, mapa, despacho, cuentas y componentes comunes; las pruebas usan servicios simulados.
- `npm run build --prefix apps/admin`: aprobado.
- `npm audit --prefix apps/admin`: 0 vulnerabilidades tras actualizar Vitest a 4.1.12.
- `git diff --check`: aprobado.
- Navegador conectado al entorno aislado: panel `http://127.0.0.1:5174`, API de pruebas en puerto 3001. Se verificaron login, Dashboard, Instituciones, Contactos, cancelación de formulario, Auditoría y mapa. Sin errores de consola al finalizar.
- Revisión responsive: 1367×768 (aproximación a 1366 por escalado de Windows), 1440×900, 1920×1080 y 391×844; sin desbordamiento horizontal del documento. Capturas finales inspeccionadas en la sesión; no se dispone de capturas anteriores equivalentes para comparación.

## Límites y pendientes
- La revisión real de navegador utilizó superadministrador; las restricciones de otros roles están cubiertas por pruebas, no por recorridos manuales completos en esta sesión.
- La base de pruebas contiene registros sintéticos y duplicados anteriores. No se limpiaron ni se reemplazaron por información ficticiamente oficial. Los selectores dependen de los catálogos existentes.
- El listado de incidentes puede demorar por la evaluación territorial de cada registro en el backend. Se recomienda paginación/consulta resumida como trabajo separado; no se modificó ese backend.
- No se ejecutaron operaciones de alta, eliminación, despacho o cambio de contraseña en el navegador. La comprobación de accesibilidad cubre etiquetas, foco y teclado, sin certificar una auditoría WCAG completa.
- No se modificaron Flutter, contratos, permisos ni datos productivos. No se realizó push ni despliegue.
