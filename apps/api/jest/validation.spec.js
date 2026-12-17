const { requireObject, requireText, requireInteger } = require('../src/http/validation');

describe('Validación de datos de entrada', () => {
  it('conserva el objeto recibido', () => {
    const value = { dato: 1 };
    expect(requireObject(value)).toBe(value);
  });
  it('rechaza cuerpos que no son objetos', () => {
    for (const value of [null, undefined, [], 'texto', 2, false]) {
      expect(() => requireObject(value)).toThrow(expect.objectContaining({ status: 422 }));
    }
  });
  it('recorta espacios del texto', () => expect(requireText(' hola ', 'nombre')).toBe('hola'));
  it('acepta ambos límites del texto', () => {
    expect(requireText('ab', 'nombre', { min: 2, max: 3 })).toBe('ab');
    expect(requireText('abc', 'nombre', { min: 2, max: 3 })).toBe('abc');
  });
  it('rechaza texto vacío, excesivo o de otro tipo', () => {
    for (const value of [' ', 'abcd', null, 3]) {
      expect(() => requireText(value, 'nombre', { max: 3 })).toThrow();
    }
  });
  it('acepta cero y el máximo entero seguro por defecto', () => {
    expect(requireInteger(0, 'cantidad')).toBe(0);
    expect(requireInteger(Number.MAX_SAFE_INTEGER, 'cantidad')).toBe(Number.MAX_SAFE_INTEGER);
  });
  it('respeta límites enteros personalizados', () => {
    for (const value of [1, 3]) expect(requireInteger(value, 'cantidad', { min: 1, max: 3 })).toBe(value);
    for (const value of [0, 4]) expect(() => requireInteger(value, 'cantidad', { min: 1, max: 3 })).toThrow();
  });
  it('rechaza fracciones, cadenas y números inseguros', () => {
    for (const value of [-1, 1.5, '1', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => requireInteger(value, 'cantidad')).toThrow(expect.objectContaining({ status: 422 }));
    }
  });
});
