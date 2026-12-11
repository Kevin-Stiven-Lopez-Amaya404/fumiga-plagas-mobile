import { useState } from 'react'
import type { Session } from '../../../iam/domain/session'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { effectiveStatus, workOf, type OrderStatus } from '../../domain/field'
import { Chips, Muted, Screen } from '../../../shared/ui'
import { techBrand } from './format'
import { OrderCard } from './OrderCard'
import type { Nav } from './TechnicianApp'

type Filter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'DONE'
const GROUP: Record<OrderStatus, Filter> = {
  SCHEDULED: 'PENDING', EN_ROUTE: 'PENDING', IN_PROGRESS: 'IN_PROGRESS', FINALIZED: 'DONE', CANCELLED: 'DONE',
}
// En ejecución primero, luego pendientes por hora, y al final el historial (lo más reciente arriba).
const RANK: Record<Filter, number> = { IN_PROGRESS: 0, PENDING: 1, DONE: 2, ALL: 3 }

/** Stitch "Mis órdenes": filtros por estado e historial de las últimas dos semanas. */
export function MyOrdersScreen({ work, state, nav, session }: { work: FieldWork; state: FieldState; nav: Nav; session: Session }) {
  const [filter, setFilter] = useState<Filter>('ALL')
  const rows = (state.day?.orders ?? []).filter((o) => o.status !== 'CANCELLED').map((o) => {
    const group = GROUP[effectiveStatus(o, workOf(o.id, state.journal, state.photos))]
    return { o, group }
  })
  const count = (f: Filter) => rows.filter((r) => f === 'ALL' || r.group === f).length
  const shown = rows.filter((r) => filter === 'ALL' || r.group === filter).sort((a, b) =>
    RANK[a.group] - RANK[b.group]
    || (a.group === 'DONE' ? -1 : 1) * (a.o.date + a.o.slotStart).localeCompare(b.o.date + b.o.slotStart))

  return (
    <Screen title="Mis órdenes" onRefresh={async () => { await work.syncNow(); await work.refresh() }} brand={techBrand(state.day?.me?.code, session.fullName, 'Mis órdenes', () => nav.tab('profile'))}>
      <Chips label="Filtrar órdenes" value={filter} onChange={setFilter} options={[
        { value: 'ALL', label: `Todas (${count('ALL')})` },
        { value: 'PENDING', label: `Pendientes (${count('PENDING')})` },
        { value: 'IN_PROGRESS', label: `En ejecución (${count('IN_PROGRESS')})` },
        { value: 'DONE', label: `Completadas (${count('DONE')})` },
      ]} />
      {!state.day && <Muted>Sincroniza para descargar tus órdenes.</Muted>}
      {state.day && shown.length === 0 && <Muted>No hay órdenes en este filtro.</Muted>}
      {shown.map(({ o }) => <OrderCard key={o.id} order={o} state={state} onOpen={() => nav.go({ name: 'order', orderId: o.id })} />)}
    </Screen>
  )
}
