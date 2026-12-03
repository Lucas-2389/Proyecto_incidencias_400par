import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SiteForm } from '../pages/Organization';
const {api}=vi.hoisted(()=>({api:{request:vi.fn(async()=>[])}}));
vi.mock('../lib/session',()=>({useSession:()=>({api,session:{user:{roles:['SuperAdministrador']}}})}));
vi.mock('../components/territory/RegionalDistrictField',()=>({default:()=> <div>Selector territorial</div>}));
afterEach(cleanup);
it('solo permite guardar cambios válidos y permite cancelar desde la misma fila',()=>{
 const onCancel=vi.fn();render(<SiteForm hideMap site={{id:'site',institutionId:'i',name:'Sede central',location:{latitude:-13.16,longitude:-74.22}}} institutions={[{id:'i',name:'Municipalidad'}]} onSaved={vi.fn()} onCancel={onCancel}/>);
 const save=screen.getByRole('button',{name:'Guardar cambios'});expect(save).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Nombre de sede'),{target:{value:'Sede corregida'}});expect(save).not.toBeDisabled();
 fireEvent.change(screen.getByLabelText('Latitud'),{target:{value:'100'}});expect(save).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Latitud'),{target:{value:'-13.16'}});expect(save).not.toBeDisabled();
 fireEvent.click(screen.getByRole('button',{name:'Cancelar cambios'}));expect(onCancel).toHaveBeenCalledOnce();
});

it('Información edita únicamente nombre y contacto sin enviar coordenadas',async()=>{
 api.request.mockClear();
 render(<SiteForm section="information" site={{id:'site',institutionId:'i',name:'Sede central',location:{latitude:-13.16,longitude:-74.22}}} institutions={[{id:'i',name:'Municipalidad'}]} onSaved={vi.fn()}/>);
 expect(screen.queryByLabelText('Latitud')).not.toBeInTheDocument();
 expect(screen.queryByLabelText('Dirección')).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Nombre de sede'),{target:{value:'Sede corregida'}});
 fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
 expect(JSON.parse(api.request.mock.calls[0][1].body)).toEqual({name:'Sede corregida',contactPhone:null});
});
it('Ubicación no muestra los campos de nombre ni contacto',()=>{
 render(<SiteForm section="location" hideMap site={{id:'site',institutionId:'i',name:'Sede central',location:{latitude:-13.16,longitude:-74.22}}} institutions={[]} onSaved={vi.fn()}/>);
 expect(screen.queryByLabelText('Nombre de sede')).not.toBeInTheDocument();
 expect(screen.queryByLabelText(/Teléfono de sede/)).not.toBeInTheDocument();
 expect(screen.getByLabelText('Dirección')).toBeInTheDocument();
 expect(screen.getByLabelText('Latitud')).toBeInTheDocument();
});
