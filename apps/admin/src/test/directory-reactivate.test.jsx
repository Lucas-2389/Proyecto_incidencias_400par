import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Directory from '../pages/Directory';

const { api } = vi.hoisted(() => ({ api: { request: vi.fn() } }));
vi.mock('../lib/session', () => ({ useSession: () => ({ api, session: { user: { roles: ['SuperAdministrador'] } } }) }));
vi.mock('../components/territory/DistrictField', () => ({ default: () => null }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it('ofrece publicar solo los inactivos, llama al endpoint y recarga la lista', async () => {
  let active = false;
  api.request.mockImplementation(async (path, options) => {
    if (path === '/admin/directory/inactive/reactivate') { active = true; return {}; }
    if (path === '/admin/directory?') return [
      { id: 'published', name: 'Publicado actual', phone: '105', scope: 'national', active: true },
      { id: 'inactive', name: 'Contacto desactivado', phone: '106', scope: 'national', active },
    ];
    return [];
  });
  render(<Directory />);
  const published = await screen.findByRole('row', { name: /Publicado actual/ });
  expect(within(published).queryByRole('button', { name: 'Publicar nuevamente' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Publicación'), { target: { value: '' } });
  const inactive = screen.getByRole('row', { name: /Contacto desactivado/ });
  fireEvent.click(within(inactive).getByRole('button', { name: 'Publicar nuevamente' }));
  await screen.findByText('Contacto publicado nuevamente.');
  expect(api.request).toHaveBeenCalledWith('/admin/directory/inactive/reactivate', { method: 'POST' });
  await waitFor(() => expect(api.request.mock.calls.filter(([path]) => path === '/admin/directory?')).toHaveLength(2));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Publicar nuevamente' })).not.toBeInTheDocument());
});
