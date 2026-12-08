const { updateTriage } = require('../src/dispatch/lifecycle');
const actor = { user: { id: 'operador' } };
const incident = { status: 'attending', isConscious: 1, isBreathing: 0, hasBleeding: null, affectedPeople: 2 };

describe('Actualización transaccional del triaje con pool simulado', () => {
  let connection;
  let pool;
  beforeEach(() => {
    connection = {
      beginTransaction: jest.fn().mockResolvedValue(), execute: jest.fn().mockResolvedValue([{}]),
      commit: jest.fn().mockResolvedValue(), rollback: jest.fn().mockResolvedValue(), release: jest.fn(),
    };
    connection.execute.mockResolvedValueOnce([[{ ...incident }]]);
    pool = { getConnection: jest.fn().mockResolvedValue(connection) };
  });
  const update = (pool, body) => updateTriage(pool, 'incidente', actor, body, 'correlación');

  it('rechaza ausencia de cambios antes de abrir conexión', async () => {
    await expect(update(pool, { reason: 'Revisión' })).rejects.toMatchObject({ status: 422 });
    expect(pool.getConnection).not.toHaveBeenCalled();
  });
  it('exige un motivo no vacío', async () => {
    await expect(update(pool, { isConscious: true })).rejects.toMatchObject({ status: 422 });
    expect(pool.getConnection).not.toHaveBeenCalled();
  });
  it('rechaza booleanos inválidos', async () => {
    for (const field of ['isConscious', 'isBreathing', 'hasBleeding']) {
      await expect(update(pool, { reason: 'Revisión', [field]: 'true' })).rejects.toMatchObject({ status: 422 });
    }
    expect(pool.getConnection).not.toHaveBeenCalled();
  });
  it('rechaza cantidades fuera del límite de triaje', async () => {
    for (const affectedPeople of [-1, 100001, 1.5]) await expect(update(pool, { reason: 'Revisión', affectedPeople })).rejects.toMatchObject({ status: 422 });
    expect(pool.getConnection).not.toHaveBeenCalled();
  });
  it('rechaza incidentes cerrados y revierte la transacción', async () => {
    connection.execute.mockReset().mockResolvedValueOnce([[{ ...incident, status: 'closed' }]]);
    await expect(update(pool, { reason: 'Revisión', isConscious: true })).rejects.toMatchObject({ status: 409 });
    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
    expect(connection.execute).toHaveBeenCalledTimes(1);
  });
  it('devuelve 404 si no existe el incidente', async () => {
    connection.execute.mockReset().mockResolvedValueOnce([[]]);
    await expect(update(pool, { reason: 'Revisión', isConscious: true })).rejects.toMatchObject({ status: 404 });
    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.release).toHaveBeenCalledTimes(1);
  });
  it('actualiza, registra historial y auditoría y confirma los cambios', async () => {
    const result = await update(pool, { reason: ' Llamada ', isConscious: false, isBreathing: true, affectedPeople: 3 });
    expect(result).toEqual({ id: 'incidente', isConscious: false, isBreathing: true, hasBleeding: null, affectedPeople: 3 });
    expect(connection.beginTransaction).toHaveBeenCalledTimes(1);
    expect(connection.execute).toHaveBeenNthCalledWith(2, expect.stringContaining('UPDATE incidents SET'), [false, true, null, 3, 'incidente']);
    expect(connection.execute).toHaveBeenNthCalledWith(3, expect.stringContaining('INSERT INTO incident_history'), ['incidente', 'operador', 'triage.updated', 'Llamada']);
    const [sql, params] = connection.execute.mock.calls[3];
    expect(sql).toContain('INSERT INTO audit_logs');
    expect(params.slice(0, 6)).toEqual(['operador', null, null, 'correlación', 'incident.triage', 'incidente']);
    expect(JSON.parse(params[6])).toEqual({ isConscious: true, isBreathing: false, hasBleeding: null, affectedPeople: 2 });
    expect(JSON.parse(params[7])).toStrictEqual({ isConscious: false, isBreathing: true, hasBleeding: null, affectedPeople: 3, reason: 'Llamada' });
    expect(connection.execute).toHaveBeenCalledTimes(4);
    expect(connection.commit).toHaveBeenCalledTimes(1);
    expect(connection.rollback).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
    expect(connection.execute.mock.invocationCallOrder[3]).toBeLessThan(connection.commit.mock.invocationCallOrder[0]);
  });
  it('acepta nulos explícitos y conserva los campos omitidos', async () => {
    expect(await update(pool, { reason: 'Desconocido', isConscious: null, affectedPeople: null })).toEqual({
      id: 'incidente', isConscious: null, isBreathing: false, hasBleeding: null, affectedPeople: null,
    });
  });
  it('revierte y libera la conexión si falla la auditoría', async () => {
    const error = new Error('auditoría fallida');
    connection.execute.mockReset().mockResolvedValueOnce([[incident]]).mockResolvedValueOnce([{}]).mockResolvedValueOnce([{}]).mockRejectedValueOnce(error);
    await expect(update(pool, { reason: 'Revisión', hasBleeding: true })).rejects.toBe(error);
    expect(connection.rollback).toHaveBeenCalledTimes(1);
    expect(connection.commit).not.toHaveBeenCalled();
    expect(connection.release).toHaveBeenCalledTimes(1);
  });
});
