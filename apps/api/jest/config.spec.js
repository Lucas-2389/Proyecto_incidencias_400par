const path = require('node:path');
const { loadConfig } = require('../src/config');
const base = { PORT: '3000', DB_HOST: 'localhost', DB_PORT: '3306', DB_NAME: 'incidencias', DB_USER: 'incidencias_app', DB_PASSWORD: 'secreto-de-prueba' };
const load = (env = {}) => loadConfig({ env: { ...base, ...env }, filePath: path.join(__dirname, 'configuracion-inexistente.env') });
const production = { APP_ENV: 'production', JWT_SECRET: 'x'.repeat(40), PUBLIC_API_URL: 'https://api.example.invalid', CORS_ORIGINS: 'https://admin.example.invalid', EVIDENCE_DIR: path.resolve('evidence') };

describe('Configuración aislada del entorno real', () => {
  it('carga valores por defecto y congela la configuración', () => {
    const config = load();
    expect(config.http).toMatchObject({ port: 3000, trustProxy: 0, appEnv: 'development' });
    expect(config.database.connectionLimit).toBe(10);
    expect(Object.isFrozen(config.database)).toBe(true);
  });
  it('exige campos de conexión sin revelar contraseñas', () => {
    for (const name of Object.keys(base)) expect(() => load({ [name]: undefined })).toThrow(new RegExp(name));
  });
  it('rechaza usuarios administrativos y puertos inválidos', () => {
    for (const user of ['root', 'AVNADMIN']) expect(() => load({ DB_USER: user })).toThrow(/DB_USER/);
    for (const value of ['abc', '0', '65536', '1.5']) expect(() => load({ PORT: value })).toThrow(/PORT/);
  });
  it('valida SSL y requiere una ruta de CA', () => {
    expect(() => load({ DB_SSL: 'yes' })).toThrow(/DB_SSL/);
    expect(() => load({ DB_SSL: 'true' })).toThrow(/DB_CA_PATH/);
    expect(load({ DB_SSL: 'true', DB_CA_PATH: 'certs/ca.pem' }).database.caPath).toBe(path.resolve(__dirname, '../certs/ca.pem'));
  });
  it('exige secreto JWT robusto y variables de producción', () => {
    expect(load(production).http.appEnv).toBe('production');
    expect(() => load({ JWT_SECRET: 'corto' })).toThrow(/JWT_SECRET/);
    for (const name of ['JWT_SECRET', 'PUBLIC_API_URL', 'CORS_ORIGINS', 'EVIDENCE_DIR']) expect(() => load({ ...production, [name]: undefined })).toThrow();
    expect(() => load({ APP_ENV: 'otro' })).toThrow(/APP_ENV/);
  });
  it('restringe base de datos, buzón y almacenamiento en producción', () => {
    for (const change of [{ DB_NAME: 'otra' }, { DEV_MAILBOX_DIR: 'mail' }, { EVIDENCE_DIR: 'relativa' }]) expect(() => load({ ...production, ...change })).toThrow();
  });
  it('acepta CORS como lista de orígenes y rechaza rutas y credenciales', () => {
    expect(load({ CORS_ORIGINS: ' https://uno.invalid/, http://dos.invalid ' }).http.corsOrigins).toEqual(['https://uno.invalid', 'http://dos.invalid']);
    for (const value of ['https://uno.invalid/ruta', 'https://u:p@uno.invalid', 'https://uno.invalid?q=1', 'https://uno.invalid#x', 'ftp://uno.invalid', 'no-url']) expect(() => load({ CORS_ORIGINS: value })).toThrow(/CORS_ORIGINS/);
    expect(() => load({ ...production, CORS_ORIGINS: 'http://uno.invalid' })).toThrow();
  });
  it('acepta extremos de TRUST_PROXY y DB_CONNECTION_LIMIT', () => {
    expect(load({ TRUST_PROXY: '0', DB_CONNECTION_LIMIT: '1' }).database.connectionLimit).toBe(1);
    const config = load({ TRUST_PROXY: ' 5 ', DB_CONNECTION_LIMIT: '100' });
    expect(config.http.trustProxy).toBe(5);
    expect(config.database.connectionLimit).toBe(100);
    expect(load({ TRUST_PROXY: '', DB_CONNECTION_LIMIT: ' ' }).http.trustProxy).toBe(0);
  });
  it('rechaza límites fuera de rango, fracciones y booleanos', () => {
    for (const [name, values] of [['TRUST_PROXY', ['6', '-1', 'true', '1.5']], ['DB_CONNECTION_LIMIT', ['0', '101', 'true', '1.5']]]) {
      for (const value of values) expect(() => load({ [name]: value })).toThrow(new RegExp(name));
    }
  });
  it('valida el proveedor de fotos y credenciales de Cloudinary', () => {
    expect(() => load({ UPLOAD_CONFIGURATION: 'otro' })).toThrow();
    const cloud = { ...production, EVIDENCE_DIR: undefined, UPLOAD_CONFIGURATION: 'cloudinary', CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: 'clave', CLOUDINARY_API_SECRET: 'secreto' };
    expect(load(cloud).evidence.cloudinary.cloud_name).toBe('demo');
    for (const name of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) expect(() => load({ ...cloud, [name]: undefined })).toThrow(new RegExp(name));
  });
});
