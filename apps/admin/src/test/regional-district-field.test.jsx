import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import RegionalDistrictField from '../RegionalDistrictField';
const {api}=vi.hoisted(()=>({api:{request:vi.fn(async path=>path.includes('reference-boundaries')?{features:[{properties:{code:'050101',name:'AYACUCHO',provinceCode:'0501',provinceName:'HUAMANGA'}},{properties:{code:'050201',name:'CANGALLO',provinceCode:'0502',provinceName:'CANGALLO'}}]}:[{id:71,code:'050101',name:'Ayacucho'},{id:1,code:'DEMO-CA',name:'DEMO Carmen Alto'}])}}));
vi.mock('../session',()=>({useSession:()=>({api})}));
afterEach(cleanup);
it('selecciona por UBIGEO registrado y distingue referencias pendientes de datos DEMO',async()=>{
 const onChange=vi.fn();render(<RegionalDistrictField value="" onChange={onChange}/>);
 await screen.findByRole('option',{name:'HUAMANGA'});
 fireEvent.change(screen.getByLabelText('Provincia'),{target:{value:'0501'}});
 expect(screen.getByRole('option',{name:'AYACUCHO'})).toHaveValue('71');
 fireEvent.change(screen.getByLabelText('Distrito'),{target:{value:'71'}});expect(onChange).toHaveBeenLastCalledWith('71');
 fireEvent.change(screen.getByLabelText('Provincia'),{target:{value:'0502'}});
 expect(screen.getByRole('option',{name:'CANGALLO · pendiente de registrar'})).toBeDisabled();
 fireEvent.change(screen.getByLabelText('Provincia'),{target:{value:'demo'}});
 expect(screen.getByRole('option',{name:'DEMO Carmen Alto'})).not.toBeDisabled();
 expect(api.request.mock.calls.some(([path])=>path.includes('scope='))).toBe(false);
});
