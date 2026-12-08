const { validateReport, requestKey } = require('../src/incidents/report');
const valid = () => ({ categoryId: '1', description: ' Auxilio ', location: { latitude: -12, longitude: -77 } });

describe('Reglas del reporte e idempotencia', () => {
  it('normaliza categoría, descripción y campos opcionales', () => {
    expect(validateReport(valid())).toMatchObject({ categoryId: 1, description: 'Auxilio', affectedPeople: null, subcategoryId: null });
  });
  it('exige cuerpo, categoría y descripción', () => {
    for (const body of [null, {}, { ...valid(), categoryId: 0 }, { ...valid(), description: ' ' }]) {
      expect(() => validateReport(body)).toThrow(expect.objectContaining({ status: 422 }));
    }
  });
  it('acepta 2000 caracteres y rechaza 2001', () => {
    expect(validateReport({ ...valid(), description: 'a'.repeat(2000) }).description).toHaveLength(2000);
    expect(() => validateReport({ ...valid(), description: 'a'.repeat(2001) })).toThrow();
  });
  it('exige ubicación salvo configuración explícita', () => {
    const body = { ...valid(), location: null };
    expect(() => validateReport(body)).toThrow();
    expect(validateReport(body, { locationRequired: false }).location).toBeNull();
  });
  it('acepta extremos geográficos y rechaza coordenadas fuera de rango', () => {
    expect(validateReport({ ...valid(), location: { latitude: 90, longitude: -180 } }).location.latitude).toBe(90);
    for (const location of [{ latitude: 91, longitude: 0 }, { latitude: 0, longitude: 181 }, { latitude: 'abc', longitude: 0 }]) {
      expect(() => validateReport({ ...valid(), location })).toThrow();
    }
  });
  it('valida precisión y referencia de ubicación', () => {
    for (const location of [{ ...valid().location, accuracyMeters: -1 }, { ...valid().location, accuracyMeters: 1000001 }, { ...valid().location, reference: 'x'.repeat(501) }]) {
      expect(() => validateReport({ ...valid(), location })).toThrow();
    }
  });
  it('conserva booleanos de triaje y omite observaciones desconocidas', () => {
    const report = validateReport({ ...valid(), isConscious: false, isBreathing: true, hasBleeding: null });
    expect(report).toMatchObject({ isConscious: false, isBreathing: true });
    expect(report).not.toHaveProperty('hasBleeding');
  });
  it('rechaza triaje no booleano y cantidades negativas', () => {
    for (const field of ['isConscious', 'isBreathing', 'hasBleeding']) expect(() => validateReport({ ...valid(), [field]: 1 })).toThrow();
    expect(() => validateReport({ ...valid(), affectedPeople: -1 })).toThrow();
  });
  it('acepta la misma clave en cabecera y cuerpo o una sola fuente', () => {
    expect(requestKey('abc:1', { clientRequestId: 'abc:1' })).toBe('abc:1');
    expect(requestKey(undefined, { clientRequestId: 'abc' })).toBe('abc');
    expect(requestKey('abc', {})).toBe('abc');
  });
  it('rechaza claves distintas, ausentes, largas o con caracteres inválidos', () => {
    expect(() => requestKey('abc', { clientRequestId: 'def' })).toThrow(expect.objectContaining({ status: 400 }));
    for (const key of [undefined, '', 'a b', 'x'.repeat(129), 123]) expect(() => requestKey(key, {})).toThrow();
    expect(requestKey('x'.repeat(128), {})).toHaveLength(128);
  });
});
