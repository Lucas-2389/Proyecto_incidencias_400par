# Guion del video: Plataforma de gestión de incidencias Ayacucho

Duración objetivo: 8 a 10 minutos. Grabar en 1080p con OBS Studio (gratuito) o la grabadora de Windows (Win + Alt + R). El celular se muestra con **scrcpy** en la PC o grabando su pantalla.

Antes de grabar:
- Encender Azure (Web App y MySQL) y abrir https://app.gestionincidencias.cfd.
- Instalar en el celular la app que apunta a Azure.
- Tener abiertas las pestañas: panel, Swagger (`/api/docs`), GitHub Actions (ejecución en verde), Azure Portal (Monitor y autoescalado) y Cloudflare (DNS).
- No mostrar contraseñas, el `.env`, secretos de GitHub ni IDs de suscripción.

Asigna un integrante por escena; cada uno habla de su parte.

| N.º | Tiempo | Quién | En pantalla | Qué decir (resumen) |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:40 | [Integrante 1] | Portada del informe o diapositiva con el nombre del proyecto | Presentación del equipo, curso y docente. Problema: en Ayacucho un aviso de emergencia necesita qué pasó, dónde y qué institución atiende. |
| 2 | 0:40–1:30 | [Integrante 1] | Figura de casos de uso y tabla de requerimientos | Objetivo general. Actores: ciudadano sin cuenta, operador, administración institucional y supervisión. Tres requerimientos clave: reporte con ubicación y foto, despacho por ámbito, trazabilidad. |
| 3 | 1:30–2:40 | [Integrante 2] | Figuras C2 y C3 y diagrama de despliegue en Azure | Arquitectura cliente-servidor en tres capas; API como monolito modular por dominios y por qué no microservicios. Patrón por capas inspirado en Clean Architecture. Stack: Flutter, React, Node/Express y MySQL. |
| 4 | 2:40–3:20 | [Integrante 2] | Carpeta `openspec/` y Swagger en `/api/docs` | Desarrollo guiado por especificaciones: propuesta → especificación → diseño → tareas → pruebas. Contrato OpenAPI publicado. |
| 5 | 3:20–4:50 | [Integrante 3] | **Celular**: Inicio → Reportar → categoría → ubicación GPS corregida en el mapa → foto → enviar → comprobante | Demo ciudadana: reporta sin crear cuenta. Si no hay señal, el reporte queda pendiente y se reenvía sin duplicarse. |
| 6 | 4:50–6:20 | [Integrante 3] | **Panel**: login de operación → bandeja → el reporte recién enviado → verificar → asignar sede → avanzar estados → cerrar; mapa institucional | Demo institucional: el reporte del celular aparece en el panel; cada institución ve solo su ámbito; estados de atención y su historial. |
| 7 | 6:20–7:20 | [Integrante 4] | Terminal con `npm test`, reporte de cobertura Jest y Playwright en verde | Pruebas unitarias, de integración y End to End. Cifras del informe (sección 11). |
| 8 | 7:20–8:20 | [Integrante 4] | Resultado de k6 y Azure Monitor (CPU e instancias 1 → 2 → 3) | Prueba de carga con 2 000 usuarios virtuales: 363 626 solicitudes, p95 de 415,6 ms. El autoescalado pasó de 1 a 3 instancias. Caché HTTP y caché pública de la API. |
| 9 | 8:20–9:10 | [Integrante 5] | Cloudflare DNS (`app` en proxy) → cabecera `cf-cache-status: HIT` → GitHub Actions con los 5 jobs en verde | Dominio y subdominio, DNS y CDN con Cloudflare, SSL Full (strict). CI/CD: cada push probado se despliega en Azure con OIDC, sin contraseñas en GitHub. |
| 10 | 9:10–9:50 | [Integrante 5] | Conclusiones del informe | Conclusiones, limitaciones (datos DEMO, 2,45 % de errores en el pico antes de escalar) y trabajo futuro. |

## Consejos

- Graba cada escena por separado y únelas con Clipchamp (viene con Windows) o CapCut.
- Ensaya la demo (escenas 5 y 6) una vez antes: el reporte del celular debe aparecer en el panel en la misma toma.
- Usa una cuenta DEMO de operación de la Municipalidad para el despacho; no muestres la contraseña al escribirla (corta ese tramo).
- Después de grabar, apaga Azure para no gastar crédito.
