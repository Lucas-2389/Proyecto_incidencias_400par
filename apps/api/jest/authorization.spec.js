const { hasAdministrativeScope, hasInstitutionScope } = require('../src/auth/authorization');
const auth = (role, site = null, institution = 'institución') => ({ roles: new Set(), memberships: [{ role, site_id: site, institution_id: institution }] });

describe('Ámbitos institucionales puros', () => {
  it('permite cualquier ámbito al superadministrador', () => {
    const user = { roles: new Set(['SuperAdministrador']), memberships: [] };
    expect(hasAdministrativeScope(user, 'otra', 'sede')).toBe(true);
    expect(hasInstitutionScope(user, 'otra', 'sede')).toBe(true);
  });
  it('deniega usuarios sin membresías', () => {
    const user = { roles: new Set(), memberships: [] };
    expect(hasAdministrativeScope(user, 'institución')).toBe(false);
    expect(hasInstitutionScope(user, 'institución')).toBe(false);
  });
  it('permite al administrador de institución todas sus sedes', () => {
    const user = auth('AdministradorInstitucional');
    expect(hasAdministrativeScope(user, 'institución', 'sede')).toBe(true);
    expect(hasInstitutionScope(user, 'institución', 'sede')).toBe(true);
  });
  it('restringe al administrador de sede a su sede', () => {
    const user = auth('AdministradorInstitucional', 'sede');
    for (const fn of [hasAdministrativeScope, hasInstitutionScope]) {
      expect(fn(user, 'institución', 'sede')).toBe(true);
      expect(fn(user, 'institución', 'otra')).toBe(false);
      expect(fn(user, 'institución')).toBe(true);
      expect(fn(user, 'otra', 'sede')).toBe(false);
    }
  });
  it('permite ámbito operativo al operador de sede sin darle administración', () => {
    const user = auth('Operador', 'sede');
    expect(hasInstitutionScope(user, 'institución', 'sede')).toBe(true);
    expect(hasInstitutionScope(user, 'institución')).toBe(true);
    expect(hasInstitutionScope(user, 'institución', 'otra')).toBe(false);
    expect(hasAdministrativeScope(user, 'institución', 'sede')).toBe(false);
  });
  it('deniega operadores sin sede y roles ajenos', () => {
    expect(hasInstitutionScope(auth('Operador'), 'institución')).toBe(false);
    expect(hasInstitutionScope(auth('Ciudadano', 'sede'), 'institución', 'sede')).toBe(false);
  });
});
