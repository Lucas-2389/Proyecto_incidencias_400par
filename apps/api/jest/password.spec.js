const { validatePassword, hashPassword, verifyPassword } = require('../src/auth/password');

describe('Política de contraseñas', () => {
  it('acepta desde 8 hasta 128 caracteres', () => {
    expect(validatePassword('a'.repeat(8))).toHaveLength(8);
    expect(validatePassword('a'.repeat(128))).toHaveLength(128);
  });
  it('rechaza menos de 8, más de 128 o valores que no son texto', () => {
    for (const value of ['a'.repeat(7), 'a'.repeat(129), '', null, 12345678]) {
      expect(() => validatePassword(value)).toThrow(expect.objectContaining({ status: 422 }));
    }
  });
  it('guarda un hash bcrypt verificable y nunca el texto original', async () => {
    const hash = await hashPassword('ocho1234');
    expect(hash).not.toContain('ocho1234');
    await expect(verifyPassword('ocho1234', hash)).resolves.toBe(true);
    await expect(verifyPassword('otra1234', hash)).resolves.toBe(false);
    await expect(verifyPassword(undefined, hash)).resolves.toBe(false);
  });
});
