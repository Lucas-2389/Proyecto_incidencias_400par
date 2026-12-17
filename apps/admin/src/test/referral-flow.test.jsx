import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ReferralFlow from '../components/incidents/ReferralFlow';

const { api, session } = vi.hoisted(() => ({
  api: { request: vi.fn() },
  session: { user: { roles: ['Operador'] } },
}));
vi.mock('../lib/session', () => ({ useSession: () => ({ api, session }) }));

afterEach(() => { cleanup(); api.request.mockReset(); });

it('la central envía la solicitud a un destino y registra el motivo', async () => {
  const referral = { id: 'referral-1', incidentId: 'incident-1', institutionType: 'bomberos', status: 'pending_center',
    centerId: 'center-1', centerSiteId: 'site-center', centerSiteName: 'Central', institutionId: 'institution-1',
    destinationSiteId: null, destinationSiteName: null, districtId: 3, districtName: 'Ayacucho',
    destinationOptions: [{ siteId: 'site-dest', siteName: 'Compañía receptora' }],
    createdAt: '2026-11-21T12:00:00Z', updatedAt: '2026-11-21T12:00:00Z', history: [] };
  let status = 'pending_center';
  api.request.mockImplementation(async (path, options = {}) => {
    if (path === '/ops/incidents/incident-1/referrals' && !options.method) return [{ ...referral, status }];
    if (path === '/ops/incidents/incident-1/referrals/referral-1/forward') { status = 'sent'; return { status }; }
    throw new Error(`Ruta inesperada: ${path}`);
  });
  render(<ReferralFlow incidentId="incident-1" />);
  fireEvent.change(await screen.findByLabelText('Motivo de derivación'), { target: { value: 'La central coordina este distrito.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar derivación' }));
  await screen.findByText('Derivación enviada a la sede seleccionada.');
  expect(api.request).toHaveBeenCalledWith('/ops/incidents/incident-1/referrals/referral-1/forward', expect.objectContaining({ method: 'POST' }));
  expect(JSON.parse(api.request.mock.calls.find(([path]) => path.endsWith('/forward'))[1].body)).toMatchObject({
    destinationSiteId: 'site-dest', reason: 'La central coordina este distrito.',
  });
});

it('la sede receptora acepta una derivación de forma explícita', async () => {
  const referral = { id: 'referral-2', incidentId: 'incident-1', institutionType: 'pnp', status: 'sent',
    centerId: 'center-1', centerSiteId: 'site-center', centerSiteName: 'Central', institutionId: 'institution-1',
    destinationSiteId: 'site-dest', destinationSiteName: 'Comisaría receptora', districtId: 3, districtName: 'Ayacucho',
    createdAt: '2026-11-21T12:00:00Z', updatedAt: '2026-11-21T12:00:00Z', history: [] };
  api.request.mockImplementation(async (path, options = {}) => {
    if (path === '/ops/incidents/incident-1/referrals' && !options.method) return [referral];
    if (path === '/ops/incidents/incident-1/referrals/referral-2/decision') return { status: 'accepted' };
    throw new Error(`Ruta inesperada: ${path}`);
  });
  render(<ReferralFlow incidentId="incident-1" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Aceptar derivación' }));
  await screen.findByText('Derivación aceptada. La sede puede continuar con una asignación operativa explícita.');
  expect(JSON.parse(api.request.mock.calls.find(([path]) => path.endsWith('/decision'))[1].body)).toEqual({ decision: 'accept' });
});
