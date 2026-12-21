import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotas } from '../hooks/useNotas'
import { useConectividad } from '../../../shared/hooks/useConectividad'
import { ImportarNotaFlow } from '../components/ImportarNotaFlow'
import type { NotaResumen } from '../services/notas.api'

type Vista = 'activas' | 'anteriores'
type Prioridad = 'default' | 'mas_antigua' | 'mas_nueva'

// ── Íconos ────────────────────────────────────────────────────────────────────
function IcoClock({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  )
}
function IcoBox({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  )
}
function IcoCheck({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>
    </svg>
  )
}
function IcoTrend({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  )
}
function IcoUser({ size = 13 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  )
}
function IcoSearch({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}
function IcoFilter({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
    </svg>
  )
}
function IcoCheckbox({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}

// ── Prioridad dinámica ────────────────────────────────────────────────────────
type NivelPrioridad = 'baja' | 'media' | 'alta'

function getPrioridad(creadoEn: string): NivelPrioridad {
  const horas = (Date.now() - new Date(creadoEn).getTime()) / 3_600_000
  if (horas < 24) return 'baja'
  if (horas < 48) return 'media'
  return 'alta'
}

function BadgePrioridad({ nivel }: { nivel: NivelPrioridad }) {
  const map = { baja: 'Baja', media: 'Media', alta: 'Alta' }
  return <span className={`nv-badge-prioridad nv-badge-prioridad--${nivel}`}>{map[nivel]}</span>
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function tiempoRelativo(fecha: string): string {
  const diff = Date.now() - new Date(fecha).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return `Hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `Hace ${h} h`
  const d = Math.floor(h / 24)
  return `Hace ${d} día${d !== 1 ? 's' : ''}`
}

function horaCompletada(fecha: string): string {
  return new Date(fecha).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
}

function fechaHoy(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatFechaLabel(iso: string): string {
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })
}

// ── Subcomponentes ────────────────────────────────────────────────────────────
function KpiCard({
  icon, count, label, badge, badgeVariant, variant,
}: {
  icon: React.ReactNode
  count: number
  label: string
  badge?: string
  badgeVariant?: 'amber' | 'cyan' | 'green'
  variant: 'amber' | 'cyan' | 'green'
}) {
  return (
    <div className={`nv-kpi nv-kpi--${variant}`}>
      <div className={`nv-kpi-icon nv-kpi-icon--${variant}`}>{icon}</div>
      <div className="nv-kpi-body">
        <span className="nv-kpi-num">{count}</span>
        <span className="nv-kpi-lbl">{label}</span>
      </div>
      {badge && (
        <span className={`nv-kpi-badge nv-kpi-badge--${badgeVariant ?? variant}`}>{badge}</span>
      )}
    </div>
  )
}

function BarraProgreso({ completados, total }: { completados: number; total: number }) {
  const pct = total > 0 ? Math.round((completados / total) * 100) : 0
  return (
    <div className="nv-progress">
      <div className="nv-progress-track">
        <div className="nv-progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="nv-progress-pct">{pct}%</span>
    </div>
  )
}

function BadgeEstado({ estado }: { estado: string }) {
  const map: Record<string, string> = {
    pendiente:   'Pendiente',
    preparacion: 'En preparación',
    completa:    'Completa',
    despachada:  'Despachada',
    anulada:     'Anulada',
  }
  return <span className={`nv-badge-estado nv-badge-estado--${estado}`}>{map[estado] ?? estado}</span>
}

// ── Componente principal ──────────────────────────────────────────────────────
export function NotasPage() {
  const navigate    = useNavigate()
  const { offline } = useConectividad()
  const ADMIN_ID    = localStorage.getItem('user_id') ?? ''
  const ROL         = localStorage.getItem('user_rol') ?? ''

  useEffect(() => {
    if (ROL && !['admin', 'supervisor', 'operador'].includes(ROL)) navigate('/', { replace: true })
  }, [ROL, navigate])

  const [vista,       setVista]       = useState<Vista>('activas')
  const [busqueda,    setBusqueda]    = useState('')
  const [fechaFiltro, setFechaFiltro] = useState(fechaHoy())
  const [prioridad,   setPrioridad]   = useState<Prioridad>('default')
  const [importar,    setImportar]    = useState(false)
  const [selId,       setSelId]       = useState<string | null>(null)
  const [filtroAbierto, setFiltroAbierto] = useState(false)

  const { data, isLoading, isError, refetch } = useNotas(undefined)
  const notas = data ?? []

  const hoy = fechaHoy()

  const kpis = useMemo(() => ({
    pendiente:      notas.filter((n) => n.estado === 'pendiente').length,
    enPreparacion:  notas.filter((n) => n.estado === 'preparacion').length,
    completadasHoy: notas.filter((n) => n.estado === 'completa' && n.fechaPreparacion?.startsWith(hoy)).length,
  }), [notas, hoy])

  const notasFiltradas = useMemo(() => {
    let lista = vista === 'activas'
      ? notas.filter((n) => n.estado === 'pendiente' || n.estado === 'preparacion')
      : notas.filter((n) => n.estado === 'completa')

    // Filtro por fecha solo en anteriores (fechaPreparacion)
    if (vista === 'anteriores' && fechaFiltro) {
      lista = lista.filter((n) => n.fechaPreparacion?.startsWith(fechaFiltro))
    }

    if (busqueda.trim()) {
      const q = busqueda.trim().toLowerCase()
      lista = lista.filter((n) =>
        n.numeroNota.toLowerCase().includes(q) ||
        n.nombreCliente.toLowerCase().includes(q)
      )
    }

    // En preparación siempre primero, luego pendientes; dentro de cada grupo más reciente primero
    if (vista === 'activas') {
      lista = [...lista].sort((a, b) => {
        if (a.estado === b.estado) return b.creadoEn.localeCompare(a.creadoEn)
        return a.estado === 'preparacion' ? -1 : 1
      })
    } else {
      if (prioridad === 'mas_antigua') lista = [...lista].sort((a, b) => a.creadoEn.localeCompare(b.creadoEn))
      else lista = [...lista].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn))
    }

    return lista
  }, [notas, vista, busqueda, fechaFiltro, prioridad])

  if (importar && ROL === 'admin') {
    return (
      <ImportarNotaFlow
        adminId={ADMIN_ID}
        onVolver={() => setImportar(false)}
        onCreada={(notaId) => { setImportar(false); refetch(); navigate(`/notas/${notaId}`) }}
      />
    )
  }

  if (ROL && !['admin', 'supervisor', 'operador'].includes(ROL)) return null

  return (
    <div className="nv-page">
      {/* Título */}
      <div className="nv-header">
        <div>
          <h1 className="nv-titulo">NV Preparación</h1>
          <p className="nv-subtitulo">
            Gestión de órdenes de preparación. Revisa y completa cada nota de venta asignando
            operadores y confirmando los ítems despachados.
          </p>
        </div>
      </div>

      {offline && <div className="aviso-offline">Sin conexión — modo solo lectura.</div>}

      {/* KPIs */}
      {!isLoading && !isError && (
        <div className="nv-kpis-row">
          <KpiCard
            variant="amber"
            icon={<IcoClock size={18} />}
            count={kpis.pendiente}
            label="Pendientes"
            badge={undefined}
          />
          <KpiCard
            variant="cyan"
            icon={<IcoBox size={18} />}
            count={kpis.enPreparacion}
            label="En preparación"
            badge={kpis.enPreparacion > 0 ? '● Activo' : undefined}
            badgeVariant="cyan"
          />
          <KpiCard
            variant="green"
            icon={<IcoCheck size={18} />}
            count={kpis.completadasHoy}
            label="Completadas hoy"
            badge={kpis.completadasHoy > 0 ? '↑' : undefined}
            badgeVariant="green"
          />
        </div>
      )}

      {/* Toolbar */}
      <div className="nv-toolbar">
        <div className="nv-toolbar-izq">
          <div className="nv-search-wrap">
            <IcoSearch />
            <input
              type="search"
              className="nv-search"
              placeholder="Buscar por número de NV, cliente o SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              autoComplete="off"
            />
            {busqueda && (
              <button className="nv-search-clear" onClick={() => setBusqueda('')}>✕</button>
            )}
          </div>

          <button
            className={`nv-btn-filtro ${filtroAbierto ? 'nv-btn-filtro--active' : ''}`}
            type="button"
            onClick={() => setFiltroAbierto((v) => !v)}
          >
            <IcoFilter /> Filtro
          </button>
        </div>

        <button
          className="nv-btn-nueva"
          type="button"
          onClick={() => setImportar(true)}
          disabled={offline}
        >
          + Nueva NV
        </button>
      </div>

      {/* Panel de filtros (colapsable) */}
      {filtroAbierto && (
        <div className="nv-filtros-panel">
          <div className="nv-filtros-row">
            <div className="nv-filtro-grupo">
              <label className="nv-filtro-label">Fecha</label>
              <input
                type="date"
                className="nv-date-input"
                value={fechaFiltro}
                onChange={(e) => setFechaFiltro(e.target.value)}
                title={fechaFiltro ? formatFechaLabel(fechaFiltro) : 'Seleccionar fecha'}
              />
            </div>
            <div className="nv-filtro-grupo">
              <label className="nv-filtro-label">Prioridad</label>
              <select
                className="nv-select-prioridad"
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value as Prioridad)}
              >
                <option value="default">Todas</option>
                <option value="mas_antigua">Más antigua primero</option>
                <option value="mas_nueva">Más nueva primero</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Vista header */}
      <div className="nv-vista-header">
        <div className="nv-vista-titulo">
          {vista === 'activas'
            ? <>Todas las notas activas <span className="nv-vista-count">{kpis.pendiente + kpis.enPreparacion}</span></>
            : <>Notas completadas</>
          }
        </div>
        <button
          type="button"
          className="nv-btn-anteriores"
          onClick={() => { setVista((v) => v === 'activas' ? 'anteriores' : 'activas'); setSelId(null) }}
        >
          {vista === 'activas' ? 'Ver anteriores' : '← Volver a activas'}
        </button>
      </div>

      {/* Lista */}
      {isLoading && <p className="cargando">Cargando notas…</p>}
      {isError   && <p className="error">Error al cargar notas</p>}

      {!isLoading && !isError && notasFiltradas.length === 0 && (
        <div className="notas-vacio">
          <p>
            {vista === 'activas'
              ? 'No hay notas activas'
              : 'No hay notas completadas para esta fecha'}
          </p>
          {vista === 'anteriores' && (
            <button className="nv-ver-todas" onClick={() => setFechaFiltro('')}>
              Ver todas las fechas
            </button>
          )}
        </div>
      )}

      {!isLoading && !isError && notasFiltradas.length > 0 && (
        <div className="nv-cards">
          {notasFiltradas.map((nota: NotaResumen) => {
            const sel       = nota.notaId === selId
            const bloq      = !!nota.tomadaPor && nota.tomadaPor !== ADMIN_ID
            const prioNivel = nota.estado !== 'completa' ? getPrioridad(nota.creadoEn) : null
            const pct       = nota.totalProductos > 0
              ? Math.round((nota.productosCompletos / nota.totalProductos) * 100) : 0

            return (
              <div
                key={nota.notaId}
                className={`nv-card ${sel ? 'nv-card--sel' : ''} ${bloq ? 'nv-card--bloq' : ''} ${prioNivel ? `nv-card--prio-${prioNivel}` : ''}`}
                onClick={() => setSelId((c) => c === nota.notaId ? null : nota.notaId)}
              >
                {/* Fila superior */}
                <div className="nv-card-top">
                  <div className="nv-card-left">
                    <button
                      type="button"
                      className={`nv-checkbox ${sel ? 'nv-checkbox--on' : ''}`}
                      onClick={(e) => { e.stopPropagation(); setSelId((c) => c === nota.notaId ? null : nota.notaId) }}
                      aria-pressed={sel}
                    >
                      {sel && <IcoCheckbox size={11} />}
                    </button>
                    <div>
                      <span className="nv-card-num">{nota.numeroNota}</span>
                      <span className="nv-card-cliente">{nota.nombreCliente}</span>
                    </div>
                  </div>
                  <div className="nv-card-right">
                    <div className="nv-card-badges">
                      <BadgeEstado estado={nota.estado} />
                      {prioNivel && <BadgePrioridad nivel={prioNivel} />}
                    </div>
                    <button
                      className="nv-btn-accion nv-btn-accion--detalle"
                      onClick={(e) => { e.stopPropagation(); navigate(`/notas/${nota.notaId}`) }}
                    >
                      Ver Detalles
                    </button>
                  </div>
                </div>

                {/* Fila progreso + meta */}
                <div className="nv-card-mid">
                  <div className="nv-card-items">
                    <IcoBox size={13} />
                    <span>{nota.productosCompletos}/{nota.totalProductos} ítems</span>
                    <BarraProgreso completados={nota.productosCompletos} total={nota.totalProductos} />
                  </div>

                  <span className={`nv-card-tiempo ${pct === 0 && nota.estado !== 'completa' ? 'nv-card-tiempo--amber' : ''}`}>
                    <IcoClock size={13} />
                    {nota.estado === 'completa' && nota.fechaPreparacion
                      ? horaCompletada(nota.fechaPreparacion)
                      : tiempoRelativo(nota.creadoEn)
                    }
                  </span>

                  <span className="nv-card-operador">
                    <IcoUser size={13} />
                    {nota.tomadaPor
                      ? (bloq ? 'En preparación' : 'Asignado')
                      : 'Sin asignar'
                    }
                    {!nota.tomadaPor && nota.estado === 'pendiente' && (
                      <button
                        className="nv-btn-asignar-plus"
                        type="button"
                        onClick={(e) => { e.stopPropagation(); navigate(`/notas/${nota.notaId}`) }}
                        title="Asignar operador"
                      >+</button>
                    )}
                  </span>
                </div>

              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
