import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotasParaRevision } from '../hooks/useSalidas'
import { useDetalleNota } from '../../notas/hooks/useNotas'
import { RevisionFlow } from '../components/RevisionFlow'
import { ImportarNotaRevisionFlow } from '../components/ImportarNotaRevisionFlow'
import { DevolucionFlow } from '../components/DevolucionFlow'
import { useConectividad } from '../../../shared/hooks/useConectividad'
import type { NotaParaRevision } from '../services/salidas.api'
import type { ItemRevision } from '../components/RevisionFlow'

type VistaFlow =
  | { tipo: 'lista' }
  | { tipo: 'importar' }
  | { tipo: 'revision';   notaId: string; estadoNota: 'completa' | 'revisada' | 'despachada'; nombreChofer: string | null; tieneDev: boolean }
  | { tipo: 'devolucion'; notaId: string }

type TabActivo = 'revision' | 'en_despacho' | 'despachadas'

type NivelPrioridad = 'baja' | 'media' | 'alta'
function getPrioridad(creadoEn: string): NivelPrioridad {
  const horas = (Date.now() - new Date(creadoEn).getTime()) / 3_600_000
  if (horas < 24) return 'baja'
  if (horas < 48) return 'media'
  return 'alta'
}

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const DIAS  = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'))

// ── Iconos ─────────────────────────────────────────────────────────────────
function IcoSearch() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={15} height={15}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
}
function IcoFilter({ size = 14 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
}
function IcoScan({ size = 16 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="12" x2="17" y2="12"/></svg>
}
function IcoTruck({ size = 20 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
}
function IcoClock({ size = 14 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
}
function IcoBox({ size = 14 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
}
function IcoDoc({ size = 14 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
}
function IcoGauge({ size = 20 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><path d="M12 2a10 10 0 0 1 7.07 17.07"/><path d="M5 19A10 10 0 0 1 12 2"/><line x1="12" y1="12" x2="15" y2="9"/><circle cx="12" cy="12" r="1.5"/></svg>
}
function IcoUser({ size = 14 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
}

// ── Helpers ────────────────────────────────────────────────────────────────
function tiempoRelativo(fecha: string): string {
  const diff = Date.now() - new Date(fecha).getTime()
  const min  = Math.floor(diff / 60000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return `Hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `Hace ${h} h`
  const d = Math.floor(h / 24)
  return `Hace ${d} día${d !== 1 ? 's' : ''}`
}
function horaDespacho(fecha: string): string {
  return new Date(fecha).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
}
function fmtFechaCorta(fecha: string): string {
  const d = new Date(fecha)
  return d.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
}

function BadgePrioridad({ nivel }: { nivel: NivelPrioridad }) {
  const map = { baja: 'Prioridad: Baja', media: 'Prioridad: Media', alta: 'Prioridad: Alta' }
  return <span className={`sd-badge-prio sd-badge-prio--${nivel}`}>{map[nivel]}</span>
}

// ── RevisionConDetalle ─────────────────────────────────────────────────────
function RevisionConDetalle({
  notaId, estadoNota, nombreChofer, adminId, offline, tieneDev, onCerrar,
}: {
  notaId: string; estadoNota: 'completa' | 'revisada' | 'despachada'
  nombreChofer: string | null; adminId: string; offline: boolean; tieneDev: boolean; onCerrar: () => void
}) {
  const { data, isLoading, isError } = useDetalleNota(notaId)
  if (isLoading) return <p className="cargando">Cargando productos…</p>
  if (isError || !data) return <p className="error">Error al cargar la nota</p>

  const items: ItemRevision[] = data.productos.map((p) => ({
    notaProductoId:         p.notaProductoId,
    sku:                    p.sku,
    nombre:                 p.nombre,
    codigoBarra:            p.codigoBarra,
    codigoBarraAlternativo: p.codigoBaRalternativo ?? null,
    cantidadSolicitada:     p.cantidadSolicitada,
    cantidadDespachada:     p.cantidadDespachada,
    revisadoAdmin:          p.revisadoAdmin || p.estado === 'sin_stock',
    estado:                 p.estado,
    skuEquivalente:         p.skuEquivalente ?? null,
    cutcase:                (p as any).cutcase ?? 1,
    master:                 (p as any).master  ?? 1,
  }))

  return (
    <RevisionFlow
      notaId={notaId}
      numeroNota={data.numeroNota}
      nombreCliente={data.nombreCliente}
      rutCliente={data.rutCliente}
      numeroOc={data.numeroOc}
      comentarioDespacho={data.comentarioDespacho}
      adminId={adminId}
      items={items}
      estadoNota={estadoNota}
      nombreChofer={nombreChofer}
      fechaPreparacion={(data as any).fechaPreparacion ?? null}
      fechaDespacho={(data as any).fechaDespacho ?? null}
      tieneDev={tieneDev}
      devolucion={(data as any).devolucion ?? null}
      offline={offline}
      onCerrar={onCerrar}
    />
  )
}

// ── Página principal ───────────────────────────────────────────────────────
export function SalidasPage() {
  const navigate    = useNavigate()
  const adminId     = localStorage.getItem('user_id') ?? ''
  const ROL         = localStorage.getItem('user_rol') ?? ''
  const esAdmin     = ['admin', 'supervisor'].includes(ROL)
  const { offline } = useConectividad()

  useEffect(() => {
    if (ROL && !['admin', 'supervisor'].includes(ROL)) navigate('/', { replace: true })
  }, [ROL, navigate])

  const [vistaFlow, setVistaFlow] = useState<VistaFlow>({ tipo: 'lista' })
  const { data, isLoading, isError } = useNotasParaRevision()

  const [busqueda,       setBusqueda]       = useState('')
  const [tabActivo,      setTabActivo]      = useState<TabActivo>('revision')
  const [filtroAbierto,  setFiltroAbierto]  = useState(false)
  const [filtroAnio,     setFiltroAnio]     = useState<string | undefined>(undefined)
  const [filtroMes,      setFiltroMes]      = useState<string | undefined>(undefined)
  const [filtroDia,      setFiltroDia]      = useState<string | undefined>(undefined)
  const [filtroCliente,  setFiltroCliente]  = useState('')
  const [ordenPrioridad, setOrdenPrioridad] = useState(false)

  const notas = useMemo(() => data ?? [], [data])
  const hoy   = new Date().toLocaleDateString('sv') // YYYY-MM-DD en hora local

  const kpis = useMemo(() => {
    const porRevisar     = notas.filter((n) => n.estado === 'completa' || n.estado === 'revisada').length
    const enDespacho     = notas.filter((n) => n.estado === 'despachada' && n.fechaDespacho?.startsWith(hoy)).length
    const totalDespachadas = notas.filter((n) => n.estado === 'despachada').length
    const eficiencia     = totalDespachadas + porRevisar > 0
      ? Math.round((totalDespachadas / (totalDespachadas + porRevisar)) * 100)
      : 0
    return { porRevisar, enDespacho, despachadasHoy: enDespacho, eficiencia }
  }, [notas, hoy])

  const aniosDisponibles = useMemo(() => {
    const años = new Set(notas.map((n) => n.creadoEn?.slice(0, 4)).filter(Boolean))
    return Array.from(años).sort().reverse()
  }, [notas])

  const clientesDisponibles = useMemo(() => {
    const set = new Set(notas.map((n) => n.nombreCliente).filter(Boolean))
    return Array.from(set).sort()
  }, [notas])

  const tieneFiltrFecha = !!(filtroAnio || filtroMes || filtroDia)
  const filtrosActivos  = [filtroAnio, filtroMes, filtroDia, filtroCliente].filter(Boolean).length

  const PRIO_ORD: Record<NivelPrioridad, number> = { alta: 0, media: 1, baja: 2 }

  const notasFiltradas = useMemo(() => {
    let lista = notas.filter((n) => {
      if (tabActivo === 'revision')    return n.estado === 'completa' || n.estado === 'revisada'
      if (tabActivo === 'en_despacho') return n.estado === 'despachada' && !!n.fechaDespacho?.startsWith(hoy)
      return n.estado === 'despachada'
    })

    if (busqueda.trim()) {
      const q = busqueda.trim().toLowerCase()
      lista = lista.filter((n) => n.numeroNota.toLowerCase().includes(q) || n.nombreCliente.toLowerCase().includes(q))
    }
    if (filtroCliente) lista = lista.filter((n) => n.nombreCliente === filtroCliente)
    if (filtroAnio)    lista = lista.filter((n) => n.fechaDespacho?.slice(0, 4) === filtroAnio)
    if (filtroMes)     lista = lista.filter((n) => n.fechaDespacho?.slice(5, 7) === filtroMes)
    if (filtroDia)     lista = lista.filter((n) => n.fechaDespacho?.slice(8, 10) === filtroDia)

    if (tabActivo !== 'despachadas' && ordenPrioridad) {
      lista = [...lista].sort((a, b) => PRIO_ORD[getPrioridad(a.creadoEn)] - PRIO_ORD[getPrioridad(b.creadoEn)])
    }

    return lista
  }, [notas, tabActivo, busqueda, filtroAnio, filtroMes, filtroDia, filtroCliente, tieneFiltrFecha, hoy, ordenPrioridad])

  function limpiarFiltros() {
    setFiltroAnio(undefined); setFiltroMes(undefined)
    setFiltroDia(undefined);  setFiltroCliente('')
  }

  function abrirRevision(nota: NotaParaRevision) {
    setVistaFlow({ tipo: 'revision', notaId: nota.notaId, estadoNota: nota.estado, nombreChofer: nota.nombreChofer, tieneDev: nota.tieneDev })
  }

  if (ROL && !['admin', 'supervisor'].includes(ROL)) return null

  if (vistaFlow.tipo === 'importar') {
    return (
      <ImportarNotaRevisionFlow
        adminId={adminId}
        onVolver={() => setVistaFlow({ tipo: 'lista' })}
        onCreada={(notaId) => setVistaFlow({ tipo: 'revision', notaId, estadoNota: 'completa', nombreChofer: null, tieneDev: false })}
      />
    )
  }
  if (vistaFlow.tipo === 'revision') {
    return (
      <RevisionConDetalle
        notaId={vistaFlow.notaId}
        estadoNota={vistaFlow.estadoNota}
        nombreChofer={vistaFlow.nombreChofer}
        adminId={adminId}
        offline={offline}
        tieneDev={vistaFlow.tieneDev}
        onCerrar={() => setVistaFlow({ tipo: 'lista' })}
      />
    )
  }
  if (vistaFlow.tipo === 'devolucion') {
    return (
      <DevolucionFlow
        notaId={vistaFlow.notaId}
        adminId={adminId}
        onCerrar={() => setVistaFlow({ tipo: 'lista' })}
      />
    )
  }

  const fechaHoy = new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <div className="sd-page">

      {/* Encabezado */}
      <div className="sd-header">
        <div>
          <h1 className="sd-titulo">NV Despacho</h1>
          <p className="sd-subtitulo">
            Revisión y despacho de notas de venta. Verifica cada ítem escaneando su código,
            asigna el chofer y confirma el despacho al cliente.
          </p>
        </div>
      </div>

      {offline && <div className="aviso-offline">Sin conexión — modo solo lectura.</div>}

      {/* KPIs */}
      {!isLoading && !isError && (
        <div className="sd-kpis">
          <div className="sd-kpi sd-kpi--amber">
            <div className="sd-kpi-icon sd-kpi-icon--amber"><IcoScan size={20} /></div>
            <div className="sd-kpi-body">
              <span className="sd-kpi-num">{kpis.porRevisar}</span>
              <span className="sd-kpi-lbl">Por Revisar</span>
            </div>
            {kpis.porRevisar > 0 && <span className="sd-kpi-badge sd-kpi-badge--amber">Requiere acción</span>}
          </div>
          <div className="sd-kpi sd-kpi--green">
            <div className="sd-kpi-icon sd-kpi-icon--green"><IcoTruck size={20} /></div>
            <div className="sd-kpi-body">
              <span className="sd-kpi-num">{kpis.despachadasHoy}</span>
              <span className="sd-kpi-lbl">Despachadas hoy</span>
            </div>
            {kpis.despachadasHoy > 0 && <span className="sd-kpi-badge sd-kpi-badge--green">En ruta</span>}
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="sd-toolbar">
        <div className="sd-search-wrap">
          <IcoSearch />
          <input
            type="search"
            className="sd-search"
            placeholder="Buscar por número de NV, cliente o transportista..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            autoComplete="off"
          />
          {busqueda && <button className="sd-search-clear" onClick={() => setBusqueda('')}>✕</button>}
        </div>
        <div className="sd-toolbar-dcha">
          <button
            type="button"
            className={`sd-btn-filtro ${filtroAbierto ? 'sd-btn-filtro--active' : ''}`}
            onClick={() => setFiltroAbierto((v) => !v)}
          >
            <IcoFilter /> Filtrar por
            {filtrosActivos > 0 && <span className="sd-filtro-count">{filtrosActivos}</span>}
          </button>
          <button
            type="button"
            className={`sd-btn-filtro ${ordenPrioridad ? 'sd-btn-filtro--active' : ''}`}
            onClick={() => setOrdenPrioridad((v) => !v)}
            title="Ordenar por prioridad (Alta → Media → Baja)"
          >
            ↑ Prioridad
          </button>
        </div>
      </div>

      {/* Panel filtros */}
      {filtroAbierto && (
        <div className="sd-filtros-panel">
          <div className="sd-filtros-row">
            <div className="sd-filtro-grupo">
              <label className="sd-filtro-label">Fecha despacho</label>
              <div className="sd-filtro-fecha">
                <select className="sd-select" value={filtroDia ?? ''} onChange={(e) => setFiltroDia(e.target.value || undefined)}>
                  <option value="">Día</option>
                  {DIAS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select className="sd-select" value={filtroMes ?? ''} onChange={(e) => setFiltroMes(e.target.value || undefined)}>
                  <option value="">Mes</option>
                  {MESES.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
                </select>
                <select className="sd-select" value={filtroAnio ?? ''} onChange={(e) => setFiltroAnio(e.target.value || undefined)}>
                  <option value="">Año</option>
                  {aniosDisponibles.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            </div>
            <div className="sd-filtro-grupo">
              <label className="sd-filtro-label">Cliente</label>
              <select className="sd-select sd-select--wide" value={filtroCliente} onChange={(e) => setFiltroCliente(e.target.value)}>
                <option value="">Todos los clientes</option>
                {clientesDisponibles.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            {filtrosActivos > 0 && (
              <button className="sd-btn-limpiar" onClick={limpiarFiltros}>
                Limpiar ({filtrosActivos})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="sd-tabs">
        <button
          type="button"
          className={`sd-tab ${tabActivo === 'revision' ? 'sd-tab--active' : ''}`}
          onClick={() => { setTabActivo('revision'); limpiarFiltros() }}
        >
          Listas para revisar
          <span className="sd-tab-badge">{kpis.porRevisar}</span>
        </button>
        <button
          type="button"
          className={`sd-tab ${tabActivo === 'en_despacho' ? 'sd-tab--active' : ''}`}
          onClick={() => { setTabActivo('en_despacho'); limpiarFiltros() }}
        >
          En despacho
          <span className="sd-tab-badge">{kpis.enDespacho}</span>
        </button>
        <button
          type="button"
          className={`sd-tab ${tabActivo === 'despachadas' ? 'sd-tab--active sd-tab--despachada' : ''}`}
          onClick={() => { setTabActivo('despachadas'); limpiarFiltros() }}
        >
          Despachadas
        </button>
      </div>

      {/* Lista */}
      {isLoading && <p className="cargando">Cargando notas…</p>}
      {isError   && <p className="error">Error al cargar notas</p>}

      {/* Banner informativo en tab En despacho */}
      {tabActivo === 'en_despacho' && (
        <div className="sd-hoy-banner">
          Despachos de hoy · {new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
      )}

      {!isLoading && !isError && notasFiltradas.length === 0 && (
        <div className="notas-vacio">
          <p>{tabActivo === 'despachadas' ? 'No hay notas despachadas' : tabActivo === 'en_despacho' ? 'No hay notas despachadas hoy' : 'No hay notas listas para revisar'}</p>
        </div>
      )}

      {!isLoading && !isError && notasFiltradas.length > 0 && (
        <>
          <div className="sd-cards">
            {notasFiltradas.map((nota: NotaParaRevision) => {
              const esDespachada = nota.estado === 'despachada'
              const esRevisada   = nota.estado === 'revisada'
              const prioNivel    = !esDespachada ? getPrioridad(nota.creadoEn) : null

              return (
                <div key={nota.notaId} className={`sd-card${prioNivel ? ` sd-card--prio-${prioNivel}` : ''}`}>
                  <div className="sd-card-top">
                    <div className="sd-card-info">
                      <span className="sd-card-num">{nota.numeroNota}</span>
                      <span className="sd-card-cliente">{nota.nombreCliente}</span>
                    </div>
                    <div className="sd-card-badges">
                      {prioNivel && <BadgePrioridad nivel={prioNivel} />}
                      <span className={`sd-badge-estado sd-badge-estado--${nota.estado}`}>
                        {esDespachada ? 'Despachada' : esRevisada ? 'Revisada' : 'Lista para revisar'}
                      </span>
                    </div>
                  </div>

                  <div className="sd-card-mid">
                    <div className="sd-card-meta">
                      <span className="sd-meta-item"><IcoBox size={13} />{nota.totalProductos} ítem{nota.totalProductos !== 1 ? 's' : ''}</span>
                      <span className="sd-meta-sep">|</span>
                      <span className="sd-meta-item">
                        <IcoClock size={13} />
                        {esDespachada && nota.fechaDespacho ? horaDespacho(nota.fechaDespacho) : tiempoRelativo(nota.actualizadoEn ?? nota.creadoEn)}
                      </span>
                      {nota.nombreChofer && (
                        <>
                          <span className="sd-meta-sep">|</span>
                          <span className="sd-meta-item">
                            <IcoUser size={13} />
                            {nota.nombreChofer}
                          </span>
                        </>
                      )}
                      {nota.comentarioDespacho && (
                        <>
                          <span className="sd-meta-sep">|</span>
                          <span className="sd-meta-item sd-meta-comentario" title={nota.comentarioDespacho}>{nota.comentarioDespacho}</span>
                        </>
                      )}
                    </div>

                    <div className="sd-card-acciones">
                      <button
                        className="sd-btn-revisar"
                        disabled={offline}
                        onClick={() => abrirRevision(nota)}
                      >
                        {esDespachada ? <><IcoDoc size={14} /> Ver despacho</> : <><IcoScan size={14} /> Revisar NV</>}
                      </button>
                      {esDespachada && esAdmin && !nota.tieneDev && (
                        <button
                          className="sd-btn-devolucion"
                          disabled={offline}
                          onClick={() => setVistaFlow({ tipo: 'devolucion', notaId: nota.notaId })}
                        >
                          Devolución
                        </button>
                      )}
                      {esDespachada && nota.tieneDev && (
                        <span className={`sd-badge-dev sd-badge-dev--${nota.tipoDev ?? 'parcial'}`}>
                          {nota.tipoDev === 'total' ? 'Dev. total' : 'Dev. parcial'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pie de tabla */}
          <p className="sd-footer-txt">
            Mostrando {notasFiltradas.length} {tabActivo === 'revision' ? 'órdenes por revisar' : tabActivo === 'en_despacho' ? 'en despacho' : 'despachadas'}
            {tabActivo === 'despachadas' && !tieneFiltrFecha && ` · ${fechaHoy}`}
          </p>
        </>
      )}
    </div>
  )
}
