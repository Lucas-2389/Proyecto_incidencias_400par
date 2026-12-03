# Documentación del proyecto

## Entrega académica — leer en este orden

| Orden | Documento | Pregunta que responde |
| --- | --- | --- |
| 1 | [SRS — Requisitos](01-requisitos/SRS.md) | ¿Qué debe resolver el sistema? |
| 2 | [SDD — Diseño de software](02-diseno/SDD.md) | ¿Cómo está diseñada la solución? |
| 3 | [Plan y verificación](04-pruebas/PLAN_Y_VERIFICACION.md) | ¿Cómo se organiza y comprueba el trabajo? |

Esta es la ruta principal para el docente. El SDD contiene arquitectura, datos, componentes e interfaz; las tablas de requisitos y el trabajo pendiente se consultan por separado. Los documentos están preparados para revisión, sin afirmar aprobación académica.

## Organización

La documentación sigue las etapas del ciclo de desarrollo que describe el SDD:

```text
docs/
  01-requisitos/       Qué debe hacer el sistema (SRS)
  02-diseno/           Cómo está diseñado: SDD, diagrama de arquitectura y mapa de referencias
  03-implementacion/   Cómo se construye: convenciones, colaboración y modernización del panel
  04-pruebas/          Cómo se verifica: plan, prueba manual, piloto y evaluaciones
  05-despliegue/       Cómo se publica y usa: Render, migraciones en Aiven y guía de usuarios
  06-anexos/           Fuentes oficiales y revisión documental
```

## Guías de uso y desarrollo

- [Clonar y trabajar con un compañero](03-implementacion/COLABORACION.md).
- [Usuarios, acceso y módulos](05-despliegue/USUARIOS.md).
- [Prueba manual del reporte a la respuesta de la entidad](04-pruebas/PRUEBA_MANUAL.md).
- [Mapa regional y sedes de referencia](02-diseno/MAPA_REFERENCIAS.md).
- [Convenciones de implementación](03-implementacion/CONVENCIONES.md).
- [Operación y preparación de Render](05-despliegue/OPERACION_RENDER.md): revisar las fechas de sus comprobaciones.
- Guías específicas: [API](../apps/api/README.md), [React](../apps/admin/README.md), [Android](../apps/mobile/README.md) y [migraciones](../apps/api/migrations/README.md).
- [Contribuir](../CONTRIBUTING.md) y [contrato HTTP](../packages/contracts/openapi.yaml).

## Validación y anexos

- [Validación del piloto](04-pruebas/PILOTO.md).
- [Evaluación local del mapa, sedes pendientes y ocho escenarios simulados](04-pruebas/EVALUACION_MAPA.md).
- [Informe del esquema Aiven](05-despliegue/MIGRACIONES_AIVEN.md).
- [Revisión documental de esta entrega](06-anexos/REVISION_DOCUMENTAL.md).
- [Autoevaluación frente a la rúbrica del curso](04-pruebas/EVALUACION_RUBRICA.md).
- [Fuentes oficiales de instituciones, sedes y contactos de emergencia](06-anexos/FUENTES_OFICIALES.md).
- [Evaluación del sistema por actor](04-pruebas/EVALUACION_ACTORES.md).

Los changes y sus tareas se mantienen en [OpenSpec](../openspec/), en su estructura original para conservar la trazabilidad y compatibilidad con la herramienta. No son documentos adicionales que el docente necesite leer para comprender el SDD.

El sistema es un piloto académico; no sustituye los canales oficiales de emergencia. No incluir `.env`, certificados, credenciales, APK ni dependencias en el paquete documental.
