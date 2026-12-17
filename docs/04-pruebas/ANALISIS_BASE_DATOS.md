# Análisis del comportamiento de la base de datos y estrategia de caché

Fecha: 8 de diciembre de 2026. Motor: MySQL 9.7.0 local. Base: `incidencias_test`, aislada de la base de la app y de producción.

## 1. Qué se midió y cómo repetirlo

Con pocos datos cualquier consulta es rápida, así que primero se cargó volumen sintético y después se revisaron los planes de ejecución (`EXPLAIN`) de las consultas que más se usan.

```powershell
cd apps/api
node scripts/seed-volume.js --rows=50000        # 50 000 incidentes ficticios en 180 días
node scripts/analyze-queries.js --target=test   # planes y tiempo medio de 20 ejecuciones
npm.cmd run db:migrate:test                      # aplica la migración 017
node scripts/analyze-queries.js --target=test   # medición después del cambio
node scripts/seed-volume.js --clean             # borra el volumen sintético
```

`seed-volume.js` solo acepta la base de pruebas. Los incidentes se marcan como demostración (`VOL-0000001`, `is_demo`) y se reparten en 180 días, con categoría, estado, prioridad y ubicación cercana a Ayacucho al azar.

Volumen usado: 50 773 incidentes, 50 755 ubicaciones, 99 545 notificaciones, 2 673 registros de auditoría y 861 usuarios.

## 2. Resultados

| Consulta | Acceso antes | Antes | Acceso después | Después |
| --- | --- | --- | --- | --- |
| Bandeja del panel sin filtros (`/ops/incidents`) | Recorrido completo de 53 268 filas y ordenamiento | 68,3 ms | Índice `idx_incidents_created_id`, lee 200 filas | 3,4 ms |
| Bandeja filtrada por estado | Índice `idx_incidents_status_created` | 2,7 ms | Sin cambio | 2,0 ms |
| Mapa público, últimos 7 días (`/public/incidents`) | Recorre categorías con tabla temporal | 145,2 ms | Rango sobre `idx_incidents_created_id` y punto leído sin `ST_X` | 40,8 ms |
| Historial de un incidente | `idx_incident_history_incident_time` | 0,4 ms | Sin cambio | 0,6 ms |
| Asignaciones de un incidente | `uq_institution_assignments_incident_site` | 0,3 ms | Sin cambio | 0,8 ms |
| Directorio público | `idx_directory_scope_active` | 0,3 ms | Sin cambio | 0,8 ms |
| Alertas vigentes | `idx_alerts_district_validity` | 0,3 ms | Sin cambio | 0,8 ms |
| Inicio de sesión por correo | `uq_users_email` | 0,1 ms | Sin cambio | 0,5 ms |

Las diferencias menores de 1 ms son ruido de medición en la misma máquina.

## 3. Cambios aplicados

### 3.1 Índice para la bandeja (migración 017)

La bandeja sin filtros ordena por fecha de creación. Ningún índice empezaba por `created_at`, así que MySQL leía la tabla completa y la ordenaba en cada consulta. La migración `017_incidents_created_index.sql` crea `idx_incidents_created_id (created_at, id)`. Con él, MySQL recorre el índice desde el final y se detiene en las 200 filas de la página. El tiempo dejó de crecer con el tamaño de la tabla.

El mismo índice también lo aprovecha el mapa público: ahora filtra por rango de fechas en lugar de recorrer categoría por categoría.

### 3.2 Coordenadas del mapa sin `ST_X` / `ST_Y`

`EXPLAIN ANALYZE` mostró que la consulta del mapa terminaba en unos 46 ms. Sin embargo, la respuesta tardaba más de 100 ms. La diferencia estaba en `ST_X` y `ST_Y`: con puntos SRID 4326, MySQL valida el sistema geográfico de cada uno de los cerca de 1 000 puntos devueltos.

| Forma de leer las coordenadas (1 001 filas) | Tiempo medio |
| --- | --- |
| `ST_X(...)`, `ST_Y(...)` | 93,3 ms |
| `ST_Latitude(...)`, `ST_Longitude(...)` | 94,8 ms |
| Punto crudo decodificado por `mysql2` | 15,5 ms |

`apps/api/src/geospatial/router.js` ahora pide `l.location_point AS point`. La función `withCoordinates` convierte el punto: `mysql2` entrega `x` = longitud e `y` = latitud. Las 10 pruebas del mapa pasan, incluida la integración con MySQL, que compara las coordenadas publicadas.

## 4. Estrategia de caché

La base de datos es el único recurso compartido entre instancias de la API, por eso la caché se pone delante de ella.

| Recurso | Dónde se guarda | Duración | Cómo se invalida |
| --- | --- | --- | --- |
| Directorio de emergencias | Memoria de cada instancia y CDN (`s-maxage`) | 60 s | Al guardar cambios en `/admin/directory` |
| Alertas vigentes | Memoria y CDN | 30 s | Al guardar cambios en `/admin/alerts` |
| Catálogo de categorías y subtipos | Memoria y CDN | 5 min | Al modificar el catálogo |
| Distritos, límites y territorio | Memoria y CDN | 10 min | Cambian solo con migraciones |
| Sedes públicas del mapa | Memoria y CDN | 5 min | Expiración |
| Incidentes del mapa público | Sin caché (`no-store`) | — | Debe reflejar reportes nuevos y reclasificaciones sensibles al momento |
| Datos del panel (`/ops`, `/admin`) | Sin caché compartida | — | Son privados y dependen del permiso de cada cuenta |

La implementación está en `apps/api/src/http/public-cache.js`:

- **Lectura con caché a un lado (cache-aside):** si el dato está vigente se responde desde memoria; si no, se consulta MySQL y se guarda.
- **Consulta compartida (single-flight):** si llegan muchas solicitudes a la vez con la caché vacía, solo una va a MySQL y las demás esperan ese resultado. Así se evita una avalancha de consultas iguales al expirar la caché.
- **Límite de entradas:** cada caché guarda un número máximo de claves para no crecer sin control.
- **Cabeceras:** `X-Cache: HIT/MISS` muestra si la respuesta salió de memoria. `Cache-Control: public, max-age, s-maxage` permite que Cloudflare guarde la misma respuesta.
- **Invalidación:** una escritura administrativa exitosa limpia la caché de esa instancia. Las demás instancias se actualizan al vencer el TTL, que como máximo dura de 30 s a 10 min según el recurso. Ese retraso se acepta porque son datos de consulta, no de atención.

En la prueba k6 de 2 000 usuarios virtuales, el 100 % de las lecturas públicas cacheables salieron de memoria. Abrir la app (tres consultas) tuvo un p95 de 10 ms. Ver [pruebas de carga](../../tests/load/README.md).

## 5. Conexiones y escalado

Cada instancia de la API abre un pool de `DB_CONNECTION_LIMIT` conexiones (10 por defecto). Con escalado horizontal, el total es instancias × límite. Con 3 instancias y 10 conexiones serían 30, por debajo del máximo de un MySQL Flexible básico. La cola del pool (`queueLimit`) es cinco veces el límite, con un mínimo de 50, para absorber picos sin rechazar solicitudes.

## 6. Recomendaciones pendientes

1. **Mapa público con mucho volumen.** Con 50 000 incidentes, una semana ya devuelve cerca de las 1 000 filas permitidas. Si el piloto crece, conviene agregar los puntos en celdas desde SQL o aplicar una caché corta de 10–15 s, aceptando ese retraso para reportes nuevos.
2. **Notificaciones.** Es la tabla que más crece (casi dos filas por incidente en el volumen sintético). Conviene archivar o borrar las leídas de más de 90 días.
3. **Ordenamientos pequeños.** Directorio, alertas, historial y asignaciones muestran `Using filesort` sobre menos de 200 filas. Hoy no cuesta nada medible; no se agregan índices para no encarecer las escrituras.
4. **Medir en la nube.** Repetir `analyze-queries.js` contra Azure Database for MySQL antes de la prueba de carga final, porque la latencia de red cambia los tiempos absolutos.
