import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DataTable } from '../components/shared/DataTable';
import InstitutionName from '../components/shared/InstitutionName';
import { Field } from '../components/shared/ui';
import { ConfirmationDialog } from '../components/shared/AdminUI';
vi.mock('../lib/session',()=>({useSession:()=>({api:{request:vi.fn()}})}));
afterEach(cleanup);
it('la tabla pagina sin perder identificadores ni exponer páginas completas',()=>{
 const rows=Array.from({length:13},(_,i)=>({id:i,name:`Registro ${i}`}));render(<DataTable rows={rows} columns={[{key:'name',label:'Nombre'}]} label="Prueba"/>);
 expect(screen.queryByText('Registro 12')).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Siguiente'}));expect(screen.getByText('Registro 12')).toBeInTheDocument();expect(screen.queryByText('Registro 0')).not.toBeInTheDocument();
});
it('los controles shadcn conservan etiqueta, ayuda y validación nativa',()=>{
 render(<Field label="Correo de prueba" hint="Usa un correo institucional."><input type="email" required/></Field>);
 const input=screen.getByLabelText('Correo de prueba');expect(input).toBeRequired();expect(input).toHaveAccessibleDescription('Usa un correo institucional.');fireEvent.change(input,{target:{value:'incorrecto'}});expect(input.checkValidity()).toBe(false);
});
it('Escape cierra la confirmación sin ejecutar la acción',async()=>{
 const onClose=vi.fn(),onConfirm=vi.fn();render(<ConfirmationDialog title="Confirmar operación" onClose={onClose} onConfirm={onConfirm}>No se guardará al cancelar.</ConfirmationDialog>);
 fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());expect(onConfirm).not.toHaveBeenCalled();
});
it('las referencias de fixtures permanecen disponibles sin UUID en el nombre principal',()=>{
 render(<InstitutionName name="Organización 7bd1c1b5-414d-401a-9681-07b13c0f4727"/>);expect(screen.getByText('Organización',{exact:true})).toBeInTheDocument();expect(screen.getByText('Referencia técnica')).toBeInTheDocument();expect(screen.getByText(/Organización 7bd1c1b5/)).toBeInTheDocument();
});
