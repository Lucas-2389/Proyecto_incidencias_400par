# Fuentes oficiales de instituciones, sedes y contactos de emergencia

Consulta: 2 de diciembre de 2026 · Ámbito: área metropolitana de Huamanga (Ayacucho, Carmen Alto, San Juan Bautista, Jesús Nazareno y Andrés Avelino Cáceres Dorregaray) y números nacionales.

## Método

- Se leyeron directamente las páginas oficiales de gob.pe en un navegador. gob.pe bloquea las descargas automatizadas (HTTP 418), por lo que no sirven las herramientas de búsqueda ni de descarga automática.
- Cada número y dirección se transcribe tal como lo publica la entidad. No se usan datos de resúmenes de búsqueda, mapas comerciales ni páginas de terceros.
- Los datos están versionados con su fuente en:
  - [`apps/api/data/ayacucho-emergency-contacts.json`](../../apps/api/data/ayacucho-emergency-contacts.json): contactos de emergencia.
  - [`apps/api/data/ayacucho-site-candidates.json`](../../apps/api/data/ayacucho-site-candidates.json): referencias del mapa (comisarías, bomberos y sedes municipales).

## Fuentes consultadas

| Entidad | Página oficial | Qué aporta |
| --- | --- | --- |
| Policía Nacional del Perú | [Contacto y números de emergencia](https://www.gob.pe/institucion/pnp/contacto-y-numeros-de-emergencias) | Números nacionales: 105 PNP, 116 Bomberos, 110 Policía de Carreteras y 115 Defensa Civil. |
| Policía Nacional del Perú | [Prontuario Telefónico de la Región Policial Ayacucho](https://www.gob.pe/institucion/pnp/informes-publicaciones/6664125-prontuario-telefonico-de-la-region-policial-ayacucho) (11/04/2025) | Denominación, dirección y teléfono de cada comisaría de la región. |
| Municipalidad Provincial de Huamanga | [Contacto y números de emergencia](https://www.gob.pe/institucion/munihuamanga/contacto-y-numeros-de-emergencias) | Serenazgo, Comisaría Ayacucho, SAMU (106 y 066490530) y Bomberos (116 y 066 315827). |
| Municipalidad de Carmen Alto | [Contacto y números de emergencia](https://www.gob.pe/institucion/municarmenalto/contacto-y-numeros-de-emergencias) | Serenazgo, Comisaría Carmen Alto y «Bomberos (San Juan)». |
| Municipalidad de San Juan Bautista | [Contacto y números de emergencia](https://www.gob.pe/institucion/munisanjuanbautista-ayacucho/contacto-y-numeros-de-emergencias) | Serenazgo, PNP e INDECI Ayacucho. |
| Municipalidad de Jesús Nazareno | [Contacto y números de emergencia](https://www.gob.pe/institucion/munijesusnazareno/contacto-y-numeros-de-emergencias) | Serenazgo 24 horas. |
| Municipalidad de Andrés Avelino Cáceres | [Contacto y números de emergencia](https://www.gob.pe/institucion/muniandresavelinocaceresdorregaray/contacto-y-numeros-de-emergencias) | Serenazgo y central de serenazgo. |
| MIMP – Programa Warmi Ñan | [Notas de gob.pe sobre la Línea 100](https://www.gob.pe/busquedas?term=Linea%20100%20violencia) (10/09/2026) | Vigencia de la Línea 100 (violencia familiar y sexual). |

## Resultado cargado en la base local

**Contactos de emergencia: 27 en total.** Los carga `node apps/api/scripts/load-emergency-contacts.js --apply-local --reviewer-email=<superadmin local>`, que es idempotente y deja auditoría. Sin `--apply-local` solo muestra el plan.

| Ámbito | Contactos |
| --- | --- |
| Nacional | PNP 105 · Bomberos 116 · SAMU 106 · Policía de Carreteras 110 · Defensa Civil 115 · Línea 100 |
| Ayacucho | Serenazgo Huamanga (2) · Comisaría PNP Ayacucho «A» (2) · Comisaría PNP Familia «M» · SAMU Ayacucho · Bomberos Ayacucho |
| Carmen Alto | Serenazgo · Comisaría PNP Carmen Alto «B» · Bomberos San Juan |
| San Juan Bautista | Central de Serenazgo (2) · PNP (2) · INDECI Ayacucho · Bomberos San Juan |
| Jesús Nazareno | Serenazgo 24 horas · Comisaría PNP Rural Chacco «E» |
| Andrés Avelino Cáceres | Serenazgo (2) · Región Policial Ayacucho (central) |

La app ciudadana muestra los números nacionales en todos los distritos y, además, los locales del distrito elegido. Sin conexión y sin una lista guardada, usa el respaldo `nationalContactsFallback` (`apps/mobile/lib/core/national_contacts_cache.dart`), que incluye los 6 números nacionales.

**Referencias del mapa:**
- Comisaría PNP Ayacucho «A» y Comisaría PNP Carmen Alto «B» actualizaron su nombre y dirección oficiales, con auditoría. Conservan el punto aportado por el usuario el 19/11/2026.
- Se agregaron como referencias pendientes de ubicación la Comisaría PNP Familia Ayacucho «M» (Jr. Libertad N.º 1200), la Comisaría PNP Rural Chacco «E» (Puente Chacco, Jesús Nazareno) y la sede de la Región Policial Ayacucho (Agustín Gamarra S/N, Andrés Avelino Cáceres).
- Las direcciones de las sedes centrales de las 5 municipalidades ya cargadas coinciden con gob.pe.

## Pendiente

- **Sin dato publicado:**
  - El prontuario PNP no incluye una comisaría en San Juan Bautista.
  - Jesús Nazareno y Andrés Avelino Cáceres no publican números de SAMU ni de bomberos.
- **Por confirmar:**
  - La denominación oficial de la compañía de bomberos de San Juan; ya está confirmado su teléfono, 066-302219.
  - La dirección de SAMU Ayacucho; solo hay un aviso de empleo sin fecha que indica la Av. Independencia 355 (Hospital Regional).
- **Discrepancia:** gob.pe lista hoy la sede de Carmen Alto en «Av. Los Libertadores S/N Cdra. 5», pero los datos tienen «Av. Libertadores N.º 520». Hay que abrir la ficha de esa sede para corregirla.
- **Sin coordenadas:** las 3 comisarías nuevas no tienen coordenadas publicadas. Se ubican con la revisión del mapa (método `user_report` o `institutional_map`).
- **Instituciones operativas:** las del sistema siguen siendo DEMO. Crear instituciones reales con cuentas es una decisión aparte: implicaría coordinar con cada entidad.
- **Producción:** estos datos solo están en la base local; al desplegar hay que volver a ejecutar el script de carga.
