import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Resources } from '../pages/Resources';
vi.mock('../lib/session', () => ({ useSession: () => ({ api: { request: vi.fn() } }) }));
vi.mock('../components/shared/ui', async () => {
 const actual = await vi.importActual('../components/shared/ui');
 return { ...actual, useRemote: path => ({ data: path === '/admin/sites' ? [{id:'s',institutionId:'i',name:'Sede central'}] : [{id:'r',institutionId:'i',siteId:'s',code:'AMB-01',type:'Ambulancia',status:'available'}], reload: vi.fn(), loading:false }) };
});
afterEach(cleanup);
it('mantiene plegado el formulario de recursos y permite abrirlo', () => {
 render(<Resources kind="units"/>);
 expect(screen.queryByPlaceholderText('Ej. Ambulancia 01')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Registrar unidad'}));
 expect(screen.getByPlaceholderText('Ej. Ambulancia 01')).toHaveValue('');
 fireEvent.click(screen.getByRole('button',{name:'Cerrar formulario'}));
 expect(screen.queryByPlaceholderText('Ej. Ambulancia 01')).not.toBeInTheDocument();
});
it('abre el formulario con los datos al editar una fila', () => {
 render(<Resources kind="units"/>);
 fireEvent.click(screen.getByRole('button',{name:'Editar'}));
 expect(screen.getByPlaceholderText('Ej. Ambulancia 01')).toHaveValue('AMB-01');
 expect(screen.getByLabelText('Tipo')).toHaveValue('Ambulancia');
 expect(screen.getByLabelText('Sede')).toHaveValue('s');
});
