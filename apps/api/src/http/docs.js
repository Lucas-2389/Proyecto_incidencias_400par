const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

// Documentación interactiva de la API (Swagger UI) a partir del mismo contrato que valida el CI.
const defaultContractPath = path.resolve(__dirname, '../../../../packages/contracts/openapi.yaml');

function loadContract(contractPath = defaultContractPath) {
  const spec = YAML.parse(fs.readFileSync(contractPath, 'utf8'));
  // «Probar» en Swagger debe llamar al mismo servidor que muestra la página, sea local o publicado.
  spec.servers = [{ url: '/api/v1', description: 'Este servidor' }, ...(spec.servers ?? []).filter((server) => server.url !== '/api/v1')];
  return spec;
}

function createDocsRouter({ contractPath = defaultContractPath, logger = console } = {}) {
  const router = express.Router();
  let spec;
  try {
    spec = loadContract(contractPath);
  } catch (error) {
    logger.error?.({ event: 'docs.unavailable', message: error.message });
    router.use((_req, res) => res.status(503).json({ code: 'DOCS_UNAVAILABLE', message: 'Documentación no disponible' }));
    return router;
  }
  router.get('/openapi.json', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=300');
    res.json(spec);
  });
  router.use('/', swaggerUi.serve, swaggerUi.setup(spec, {
    customSiteTitle: 'API de gestión de incidencias · OpenAPI',
    swaggerOptions: { docExpansion: 'none', persistAuthorization: false, tryItOutEnabled: false },
  }));
  return router;
}

module.exports = { createDocsRouter, loadContract, defaultContractPath };
