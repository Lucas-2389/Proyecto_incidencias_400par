import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Notifications from '../components/layout/Notifications';
import { ErrorBoundaryContent, useRemote } from '../components/shared/ui';

const { api } = vi.hoisted(() => ({ api:{request:vi.fn()} }));
vi.mock('../lib/session',()=>({useSession:()=>({api})}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
beforeEach(()=>{api.request.mockReset();api.request.mockResolvedValue([]);});
const renderNotices=()=>render(<MemoryRouter><Notifications/></MemoryRouter>);
const notice={id:'n1',incidentId:'i1',title:'Reporte urgente',message:'Revisa el incidente autorizado.',createdAt:'2026-11-27T18:00:00Z'};

it('el centro de avisos cierra con Escape y devuelve el foco al botón',async()=>{
 renderNotices();await waitFor(()=>expect(api.request).toHaveBeenCalledTimes(1));
 const trigger=screen.getByRole('button',{name:'Avisos: 0 sin leer'});
 fireEvent.click(trigger);await screen.findByRole('dialog',{name:'Avisos sin leer'});
 expect(screen.getByText('No tienes avisos pendientes.')).toBeInTheDocument();
 fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
 await waitFor(()=>expect(trigger).toHaveFocus());
});
it('dos clics no duplican la confirmación de lectura ni muestran éxito antes de respuesta',async()=>{
 let rejectRead;api.request.mockImplementation(path=>path.includes('/read')?new Promise((_,reject)=>{rejectRead=reject;}):Promise.resolve([notice]));
 renderNotices();await screen.findByRole('button',{name:'Avisos: 1 sin leer'});
 fireEvent.click(screen.getByRole('button',{name:'Avisos: 1 sin leer'}));
 const entry=await screen.findByRole('button',{name:/Reporte urgente/});
 fireEvent.click(entry);fireEvent.click(entry);
 expect(api.request.mock.calls.filter(([path])=>path.endsWith('/read'))).toHaveLength(1);
 expect(entry).toBeDisabled();expect(screen.getByRole('dialog')).toBeInTheDocument();
 await act(async()=>rejectRead(new Error('Network error')));
 expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo confirmar la apertura');
 expect(screen.getByRole('button',{name:'Avisos: 1 sin leer'})).toBeInTheDocument();
});
it('pulsar fuera cierra Avisos sin marcar ninguna notificación',async()=>{
 renderNotices();await waitFor(()=>expect(api.request).toHaveBeenCalledTimes(1));
 fireEvent.click(screen.getByRole('button',{name:'Avisos: 0 sin leer'}));
 await screen.findByRole('dialog',{name:'Avisos sin leer'});
 fireEvent.click(document.body);
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
 expect(api.request).toHaveBeenCalledTimes(1);
});
it('una actualización concurrente comparte solicitud y mantiene visibles los datos anteriores',async()=>{
 let resolveRequest;api.request.mockResolvedValueOnce([{id:1}]).mockImplementation(()=>new Promise(resolve=>{resolveRequest=resolve;}));
 const {result}=renderHook(()=>useRemote('/read-only'));
 await waitFor(()=>expect(result.current.data).toEqual([{id:1}]));
 let first,second;act(()=>{first=result.current.reload({background:true});second=result.current.reload({background:true});});
 expect(first).toBe(second);expect(api.request).toHaveBeenCalledTimes(2);
 expect(result.current.loading).toBe(false);expect(result.current.data).toEqual([{id:1}]);
 await act(async()=>resolveRequest([{id:2}]));
 expect(result.current.data).toEqual([{id:2}]);
});
it('un error de conexión explica cómo recuperarse y permite reintentar',()=>{
 const retry=vi.fn();render(<ErrorBoundaryContent error="Failed to fetch" onRetry={retry}/>);
 expect(screen.getByRole('alert')).toHaveTextContent('Revisa tu conexión');
 expect(screen.queryByText('Failed to fetch')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Reintentar'}));expect(retry).toHaveBeenCalledOnce();
});
it('avisos comparte la actualización pendiente ante varios eventos de foco',async()=>{
 let resolveList;api.request.mockImplementation(()=>new Promise(resolve=>{resolveList=resolve;}));
 renderNotices();fireEvent(window,new Event('focus'));fireEvent(window,new Event('focus'));
 expect(api.request).toHaveBeenCalledTimes(1);
 await act(async()=>resolveList([]));
 fireEvent(window,new Event('focus'));
 expect(api.request).toHaveBeenCalledTimes(2);
 await act(async()=>resolveList([]));
});
