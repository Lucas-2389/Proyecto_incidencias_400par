const { assignmentNext, assignmentStages, aggregateStatus } = require('../src/dispatch/stages');
const { advanceIncident } = require('../src/dispatch/lifecycle');
const actor = { user: { id: 'operador' }, roles: new Set(), memberships: [{ role: 'Operador', institution_id: 'institución', site_id: 'sede' }] };

function simulation(status, assignmentStatus, aggregate = 'en_route') {
  const connection = {
    beginTransaction: jest.fn().mockResolvedValue(), commit: jest.fn().mockResolvedValue(),
    rollback: jest.fn().mockResolvedValue(), release: jest.fn(),
    execute: jest.fn(async (sql) => {
      if (sql.includes('FROM incidents WHERE')) return [[{ id: 'incidente', status, reporterId: null }]];
      if (sql.includes('FROM institution_assignments WHERE id')) return [[{ id: 'asignación', institutionId: 'institución', siteId: 'sede', status: assignmentStatus }]];
      if (sql.includes('FROM unit_assignments')) return [[]];
      if (sql.includes('SELECT status FROM institution_assignments')) return [[{ status: aggregate }]];
      return [{}];
    }),
  };
  return { connection, pool: { getConnection: jest.fn().mockResolvedValue(connection) } };
}

describe('Estados de asignaciones y del incidente', () => {
  it('define únicamente avances consecutivos hasta el cierre', () => {
    expect(assignmentNext).toEqual({ assigned: 'en_route', en_route: 'attending', attending: 'resolved', resolved: 'closed' });
    expect(assignmentNext.closed).toBeUndefined();
    expect(Object.isFrozen(assignmentNext)).toBe(true);
  });
  it('ordena las etapas sin saltos', () => expect(Object.values(assignmentStages)).toEqual([0, 1, 2, 3, 4]));
  it('agrega el estado de la asignación menos avanzada', () => {
    expect(aggregateStatus([{ status: 'closed' }, { status: 'attending' }, { status: 'en_route' }])).toBe('en_route');
    expect(aggregateStatus([{ status: 'closed' }, { status: 'closed' }])).toBe('closed');
  });
  it('no depende del orden de las asignaciones', () => {
    const assignments = [{ status: 'assigned' }, { status: 'resolved' }];
    expect(aggregateStatus(assignments)).toBe('assigned');
    expect(aggregateStatus([...assignments].reverse())).toBe('assigned');
  });
  it('devuelve undefined para listas vacías o estados desconocidos', () => {
    expect(aggregateStatus([])).toBeUndefined();
    expect(aggregateStatus([{ status: 'desconocido' }, { status: 'assigned' }])).toBeUndefined();
  });
  it('permite pasar de reportado a verificación', async () => {
    const { pool, connection } = simulation('reported');
    expect(await advanceIncident(pool, 'incidente', actor, { status: 'verifying', note: 'Revisión' }, 'corr')).toEqual({ id: 'incidente', status: 'verifying' });
    expect(connection.commit).toHaveBeenCalledTimes(1);
  });
  it('rechaza saltos o retrocesos del incidente', async () => {
    for (const [previous, status] of [['reported', 'closed'], ['closed', 'verifying'], ['verifying', 'reported']]) {
      const { pool, connection } = simulation(previous);
      await expect(advanceIncident(pool, 'incidente', actor, { status, note: 'Revisión' }, 'corr')).rejects.toMatchObject({ status: 409 });
      expect(connection.rollback).toHaveBeenCalledTimes(1);
      expect(connection.commit).not.toHaveBeenCalled();
    }
  });
  it('permite cada avance consecutivo de asignación', async () => {
    for (const [previous, status] of Object.entries(assignmentNext)) {
      const { pool, connection } = simulation(previous, previous, status);
      expect(await advanceIncident(pool, 'incidente', actor, { status, assignmentId: 'asignación', note: 'Avance' }, 'corr')).toMatchObject({ assignmentStatus: status, status });
      expect(connection.commit).toHaveBeenCalledTimes(1);
      expect(connection.release).toHaveBeenCalledTimes(1);
    }
  });
  it('rechaza saltos, retrocesos y reapertura de asignaciones', async () => {
    for (const [previous, status] of [['assigned', 'resolved'], ['attending', 'en_route'], ['closed', 'assigned']]) {
      const { pool, connection } = simulation(previous, previous);
      await expect(advanceIncident(pool, 'incidente', actor, { status, assignmentId: 'asignación', note: 'Avance' }, 'corr')).rejects.toMatchObject({ status: 409 });
      expect(connection.rollback).toHaveBeenCalledTimes(1);
      expect(connection.commit).not.toHaveBeenCalled();
    }
  });
});
