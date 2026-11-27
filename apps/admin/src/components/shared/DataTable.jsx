import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { useState } from 'react';

export function DataTable({ columns, rows, rowKey = 'id', empty = 'No hay registros para estos filtros.', label = 'Listado', pageSize = 12, paginate = true }) {
  const [page,setPage] = useState(1);
  const pages=Math.max(1,Math.ceil(rows.length/pageSize)); const current=Math.min(page,pages);
  return <div className="data-list"><Table aria-label={label}><TableHeader><TableRow>{columns.map(column=><TableHead key={column.key}>{column.label}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.slice((current-1)*pageSize,current*pageSize).map(row=><TableRow key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey]}>{columns.map(column=><TableCell key={column.key}>{column.render?column.render(row):row[column.key]??'—'}</TableCell>)}</TableRow>)}</TableBody></Table>
    {!rows.length && <div className="empty"><Inbox aria-hidden="true"/><p>{empty}</p></div>}
    {paginate && <nav className="admin-pagination" aria-label={`Paginación: ${label}`}><span>{rows.length} registros · Página {current} de {pages}</span><Button variant="outline" size="sm" disabled={current===1} onClick={()=>setPage(current-1)}><ChevronLeft data-icon="inline-start"/>Anterior</Button><Button variant="outline" size="sm" disabled={current===pages} onClick={()=>setPage(current+1)}>Siguiente<ChevronRight data-icon="inline-end"/></Button></nav>}
  </div>;
}
