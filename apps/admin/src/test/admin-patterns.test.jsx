import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ActionPanel, ConfirmationDialog, Pagination } from '../components/shared/AdminUI';
afterEach(cleanup);
it('abre el editor únicamente bajo demanda y conserva un control accesible',()=>{
 render(<ActionPanel title="Registro" actionLabel="Registrar"><label>Nombre<input/></label></ActionPanel>);
 expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Registrar'}));
 expect(screen.getByLabelText('Nombre')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Cerrar formulario'})).toHaveAttribute('aria-expanded','true');
 fireEvent.click(screen.getByRole('button',{name:'Cerrar formulario'}));expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
});
it('cancelar una confirmación no ejecuta la acción y bloquea confirmar mientras procesa',()=>{
 const onConfirm=vi.fn(),onClose=vi.fn();const view=render(<ConfirmationDialog title="Desactivar" onClose={onClose} onConfirm={onConfirm}>Se conserva el historial.</ConfirmationDialog>);
 expect(screen.getByRole('dialog',{name:'Desactivar'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Cancelar'}));expect(onClose).toHaveBeenCalledOnce();expect(onConfirm).not.toHaveBeenCalled();
 view.rerender(<ConfirmationDialog title="Desactivar" onClose={onClose} onConfirm={onConfirm} busy>Se conserva el historial.</ConfirmationDialog>);expect(screen.getByRole('button',{name:'Procesando…'})).toBeDisabled();
});
it('la paginación limita los extremos del listado',()=>{
 const onChange=vi.fn();render(<Pagination page={1} pages={2} count={12} onChange={onChange}/>);
 expect(screen.getByRole('button',{name:'Anterior'})).toBeDisabled();fireEvent.click(screen.getByRole('button',{name:'Siguiente'}));expect(onChange).toHaveBeenCalledWith(2);
});
