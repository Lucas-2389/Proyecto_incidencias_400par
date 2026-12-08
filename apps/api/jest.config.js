module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/jest/**/*.spec.js'],
  // Cobertura medida sobre todos los módulos que esta suite prueba, completos.
  // Las rutas que solo se ejercitan con MySQL (consultas SQL) quedan cubiertas
  // por las pruebas de integración de node:test y por eso aquí aparecen sin cubrir.
  collectCoverageFrom: [
    'src/dispatch/stages.js',
    'src/dispatch/lifecycle.js',
    'src/http/validation.js',
    'src/http/public-cache.js',
    'src/config/index.js',
    'src/incidents/report.js',
    'src/auth/authorization.js',
    'src/auth/password.js',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'json-summary'],
  // Umbral mínimo para que la CI falle si la cobertura retrocede.
  coverageThreshold: { global: { lines: 60, branches: 55, functions: 60, statements: 60 } },
};
