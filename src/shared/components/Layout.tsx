import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { useConectividad } from '../hooks/useConectividad'
import type { UserRole } from '../types/base'

type Tema = 'dark' | 'light'

function useTema(): [Tema, () => void] {
  const [tema, setTema] = useState<Tema>(() => {
    const saved = localStorage.getItem('tema') as Tema | null
    return saved ?? 'dark'
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema)
    localStorage.setItem('tema', tema)
  }, [tema])
  return [tema, () => setTema(t => t === 'dark' ? 'light' : 'dark')]
}

type NavItem = {
  ruta:           string
  label:          string
  labelCorto:     string
  roles?:         UserRole[]   // undefined = visible para todos
  rolesExcluidos?: UserRole[]  // ocultar para estos roles específicos
  oculto?:        boolean       // desactivar completamente de la barra
  icono:          React.ReactNode
}

// ── iconos SVG reutilizables ──────────────────────────────────────────────
const IcoSearch   = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
const IcoMap      = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="5" rx="1"/><rect x="2" y="10" width="20" height="5" rx="1"/><rect x="2" y="17" width="20" height="5" rx="1"/></svg>
const IcoNuevoProducto = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
const IcoImport   = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="12" y2="18"/><line x1="15" y1="15" x2="12" y2="18"/></svg>
const IcoNVPrep   = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
const IcoNVDesp   = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
const IcoTraslado = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M15 6l6 6-6 6"/><path d="M19 12H5"/><path d="M9 6L3 12l6 6"/></svg>
const IcoHistoria = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
const IcoUbicacion= <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>
const IcoEtiqueta = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
const IcoPicking  = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="13" width="8" height="8" rx="1"/><rect x="15" y="13" width="8" height="8" rx="1"/><rect x="7" y="4" width="10" height="8" rx="1"/><line x1="5" y1="13" x2="5" y2="21"/><line x1="19" y1="13" x2="19" y2="21"/><line x1="12" y1="4" x2="12" y2="12"/></svg>
const IcoUsuarios = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
const IcoDashboard= <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
const IcoReporte  = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
const IcoProduccion = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="12" y1="12" x2="12" y2="16"/><line x1="10" y1="14" x2="14" y2="14"/></svg>

// ─────────────────────────────────────────────────────────────────────────────
//  MATRIZ DE NAVEGACIÓN POR ROL
//
//  admin:      Dashboard BI, Busqueda, Mapa, Importación, NV Prep, NV Desp,
//              Traslados, Historial, Ubicación Inicial, Etiquetas, Picking Masivo, Usuarios
//  supervisor: Busqueda, NV Despacho, Historial, Mapa, Reporte Discrepancias,
//              Ubicación, Picking Masivo
//  operador:   Busqueda, Mapa, NV Preparación, Picking Masivo, Ubicación, Traslado
// ─────────────────────────────────────────────────────────────────────────────
const NAV_ITEMS: NavItem[] = [
  // ── Solo Admin ───────────────────────────────────────────────────────────
  {
    ruta: '/home', label: 'Dashboard BI', labelCorto: 'Dashboard', roles: ['admin', 'supervisor'],
    icono: IcoDashboard,
  },
  // ── Admin + Supervisor + Operador ────────────────────────────────────────
  {
    ruta: '/productos', label: 'Busqueda', labelCorto: 'Busqueda',
    icono: IcoSearch,
  },
  {
    ruta: '/ubicaciones', label: 'Mapa Bodega', labelCorto: 'Mapa',
    icono: IcoMap, rolesExcluidos: ['etiquetado'],
  },
  // ── Solo Admin ───────────────────────────────────────────────────────────
  {
    ruta: '/productos/nuevo', label: 'Nuevo Producto', labelCorto: 'Nuevo Prod.', roles: ['admin'],
    icono: IcoNuevoProducto,
  },
  {
    ruta: '/ingresos', label: 'Importacion', labelCorto: 'Importar', roles: ['admin'],
    icono: IcoImport,
  },
  // ── Admin + Operador ─────────────────────────────────────────────────────
  {
    ruta: '/notas', label: 'NV preparacion', labelCorto: 'NV prep', roles: ['admin', 'operador'],
    icono: IcoNVPrep,
  },
  // ── Admin + Supervisor ───────────────────────────────────────────────────
  {
    ruta: '/salidas', label: 'NV despacho', labelCorto: 'NV desp', roles: ['admin', 'supervisor'],
    icono: IcoNVDesp,
  },
  // ── Admin + Operador ─────────────────────────────────────────────────────
  {
    ruta: '/traslados', label: 'Traslado', labelCorto: 'Traslado', roles: ['admin', 'operador'],
    icono: IcoTraslado, oculto: true,
  },
  // ── Admin + Supervisor + Operador ────────────────────────────────────────
  {
    ruta: '/inventario-inicial', label: 'Ubicacion Inicial', labelCorto: 'Ubicación', roles: ['admin', 'supervisor', 'operador'],
    icono: IcoUbicacion, oculto: true,
  },
  // ── Solo Admin ───────────────────────────────────────────────────────────
  {
    ruta: '/etiquetas', label: 'Etiquetas', labelCorto: 'Etiquetas', roles: ['admin'],
    icono: IcoEtiqueta, oculto: true,
  },
  // ── Admin + Supervisor: ruta principal picking masivo ────────────────────
  {
    ruta: '/picking-masivo', label: 'Picking Masivo', labelCorto: 'Picking', roles: ['admin', 'supervisor'],
    icono: IcoPicking,
  },
  // ── Operador: ruta operador de picking masivo ─────────────────────────────
  {
    ruta: '/picking-masivo/operador', label: 'Picking Masivo', labelCorto: 'Picking', roles: ['operador'],
    icono: IcoPicking,
  },
  // ── Solo Admin ───────────────────────────────────────────────────────────
  {
    ruta: '/historial', label: 'Historial', labelCorto: 'Historial', roles: ['admin'],
    icono: IcoHistoria,
  },
  // ── Solo Admin ───────────────────────────────────────────────────────────
  {
    ruta: '/usuarios', label: 'Usuarios', labelCorto: 'Usuarios', roles: ['admin'],
    icono: IcoUsuarios,
  },
  // ── Etiquetado ────────────────────────────────────────────────────────────
  {
    ruta: '/produccion', label: 'Control Producción', labelCorto: 'Producción', roles: ['etiquetado'],
    icono: IcoProduccion,
  },
  // ── Admin: vista producción ───────────────────────────────────────────────
  {
    ruta: '/produccion/admin', label: 'Producción', labelCorto: 'Producción', roles: ['admin'],
    icono: IcoProduccion,
  },
]

const IconLogout = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" width={20} height={20}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
)
const IconMenu = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={18} height={18}>
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
)
const IconClose = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={18} height={18}>
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)
const IconUser = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width={18} height={18}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
)
const IconSun = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" width={18} height={18}>
    <circle cx="12" cy="12" r="5"/>
    <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
    <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>
)
const IconMoon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" width={18} height={18}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>
)

interface Props { children: React.ReactNode }

export function Layout({ children }: Props) {
  const navigate           = useNavigate()
  const location           = useLocation()
  const { sesion, logout } = useAuth()
  const { offline }        = useConectividad()
  const [tema, toggleTema] = useTema()

  const logoSrc = '/LOGO GRANTT G COLOR Y LETRAS BLANCAS.png'

  const rol           = sesion.rol as UserRole | null
  const esOperador    = rol === 'operador'
  const esEtiquetado  = rol === 'etiquetado'
  const nombre     = localStorage.getItem('user_nombre') ?? ''

  const itemsVisibles = NAV_ITEMS.filter((item) => {
    if (item.oculto) return false
    if (item.roles && (rol === null || !item.roles.includes(rol))) return false
    if (item.rolesExcluidos && rol !== null && item.rolesExcluidos.includes(rol)) return false
    return true
  })

  const expandido = false
  const esAdmin   = rol === 'admin'

  // Breadcrumb: busca el label del item activo en NAV_ITEMS
  const moduloActual = NAV_ITEMS.find((item) =>
    location.pathname === item.ruta ||
    (item.ruta !== '/' && location.pathname.startsWith(item.ruta.split('?')[0]))
  )?.label ?? null

  const ROL_LABELS: Record<string, string> = {
    admin:      'Administrador',
    supervisor: 'Supervisor de Bodega',
    operador:   'Operador',
    etiquetado: 'Etiquetado',
  }

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  // ── Sidebar item — admin/supervisor ──────────────────────────────────────
  function SidebarItem({ item }: { item: NavItem }) {
    const activo = location.pathname.startsWith(item.ruta.split('?')[0])
    return (
      <button
        onClick={() => navigate(item.ruta)}
        title={!expandido ? item.label : undefined}
        className={`
          group flex items-center gap-3 w-full rounded-lg transition-all duration-150
          ${expandido ? 'px-3 py-2.5' : 'justify-center p-2.5'}
          ${activo
            ? 'bg-[rgba(125,211,252,0.15)] text-[#7DD3FC] font-bold shadow-[inset_3px_0_0_#7DD3FC]'
            : 'text-[#F1F5F9] opacity-75 hover:opacity-100 hover:bg-[rgba(255,255,255,0.07)]'
          }
        `}
      >
        <span className="w-5 h-5 flex items-center justify-center shrink-0 [&_svg]:w-5 [&_svg]:h-5">
          {item.icono}
        </span>
        {expandido && (
          <span className="text-sm font-semibold font-[Inter] truncate leading-none">
            {item.label}
          </span>
        )}
      </button>
    )
  }

  // ── Sidebar (todos los roles) ─────────────────────────────────────────────
  const SidebarAdminSupervisor = () => (
    <aside
      className={`
        hidden tablet:flex flex-col shrink-0 sticky top-0 h-svh z-50
        bg-[#1E2E38]
        border-r border-[rgba(255,255,255,0.06)]
        shadow-[2px_0_16px_rgba(0,0,0,0.35)]
        transition-[width] duration-200 ease-in-out overflow-hidden
        ${expandido ? 'w-52' : 'w-16'}
      `}
    >
      {/* Logo */}
      <div className="flex items-center justify-center border-b border-[rgba(255,255,255,0.06)] shrink-0 h-16">
        <button onClick={() => navigate('/home')} title="Inicio">
          <img src={logoSrc} alt="Grantt" className="h-9 w-auto object-contain" />
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 flex flex-col gap-0.5 p-2 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {itemsVisibles.map(item => (
          <SidebarItem key={item.ruta} item={item} />
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-[rgba(255,255,255,0.06)] p-2 flex flex-col gap-1">
        {expandido && nombre && (
          <div className="flex items-center gap-2 px-3 py-2">
            <IconUser />
            <span className="truncate text-sm font-bold text-white">{nombre}</span>
          </div>
        )}
        <button
          onClick={toggleTema}
          title={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          className={`flex items-center gap-3 rounded-lg text-[#94a3b8] hover:text-[#00A0DF] hover:bg-[rgba(0,160,223,0.1)] transition-all duration-150 ${expandido ? 'px-3 py-2.5' : 'justify-center p-2.5'}`}
        >
          <span className="shrink-0">{tema === 'dark' ? <IconSun /> : <IconMoon />}</span>
          {expandido && <span className="text-sm font-semibold font-[Inter]">{tema === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>}
        </button>
        <button
          onClick={handleLogout}
          title={!expandido ? 'Salir' : undefined}
          className={`flex items-center gap-3 rounded-lg text-[#94a3b8] hover:text-red-400 hover:bg-[rgba(239,68,68,0.1)] transition-all duration-150 ${expandido ? 'px-3 py-2.5' : 'justify-center p-2.5'}`}
        >
          <span className="shrink-0"><IconLogout /></span>
          {expandido && <span className="text-sm font-semibold font-[Inter]">Salir</span>}
        </button>
      </div>
    </aside>
  )


  // ── Barra inferior mobile — admin/supervisor (iconos pequeños) ────────────
  const MobileNavAdminSupervisor = () => (
    <nav className="tablet:hidden fixed left-0 top-0 h-svh w-14 z-50 flex flex-col bg-[#1E2E38] border-r border-[rgba(255,255,255,0.06)] shadow-[2px_0_16px_rgba(0,0,0,0.35)]">
      <button onClick={() => navigate('/home')} className="h-14 flex items-center justify-center shrink-0 border-b border-[rgba(255,255,255,0.06)]">
        <img src={logoSrc} alt="Grantt" className="h-7 w-auto object-contain" />
      </button>
      <div className="flex-1 flex flex-col gap-0.5 py-2 px-1.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {itemsVisibles.map(item => {
          const activo = location.pathname.startsWith(item.ruta.split('?')[0])
          return (
            <button
              key={item.ruta}
              onClick={() => navigate(item.ruta)}
              title={item.label}
              className={`flex items-center justify-center p-2.5 rounded-lg transition-all duration-150 [&_svg]:w-5 [&_svg]:h-5
                ${activo
                  ? 'bg-[rgba(125,211,252,0.15)] text-[#7DD3FC] shadow-[inset_3px_0_0_#7DD3FC]'
                  : 'text-[#F1F5F9] opacity-60 hover:opacity-100 hover:bg-[rgba(255,255,255,0.07)]'
                }`}
            >
              {item.icono}
            </button>
          )
        })}
      </div>
      <div className="shrink-0 border-t border-[rgba(255,255,255,0.06)] p-1.5 flex flex-col gap-1">
        {nombre && <div className="flex items-center justify-center py-1.5 text-[#94a3b8]"><IconUser /></div>}
        <button onClick={toggleTema} title={tema === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          className="flex items-center justify-center w-full p-2.5 rounded-lg text-[#94a3b8] hover:text-[#00A0DF] hover:bg-[rgba(0,160,223,0.1)] transition-all duration-150 [&_svg]:w-5 [&_svg]:h-5">
          {tema === 'dark' ? <IconSun /> : <IconMoon />}
        </button>
        <button onClick={handleLogout} title="Salir"
          className="flex items-center justify-center w-full p-2.5 rounded-lg text-[#94a3b8] hover:text-red-400 hover:bg-[rgba(239,68,68,0.1)] transition-all duration-150 [&_svg]:w-5 [&_svg]:h-5">
          <IconLogout />
        </button>
      </div>
    </nav>
  )

  // ── Header top mobile — etiquetado ──────────────────────────────────────
  const MobileHeaderEtiquetado = () => {
    const iniciales = nombre.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()
    return (
      <header className="ep-top-header">
        <div className="ep-top-logo">
          <span className="ep-top-logo-g">G</span>
          <span className="ep-top-logo-txt">rantt</span>
        </div>
        <div className="ep-top-avatar" title={nombre}>{iniciales}</div>
      </header>
    )
  }

  // ── Barra inferior mobile — operador (botones grandes táctiles) ───────────
  const MobileNavOperador = () => (
    <nav className="tablet:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0f1e29] border-t border-[rgba(255,255,255,0.08)] shadow-[0_-2px_16px_rgba(0,0,0,0.4)]">
      <div className="flex items-stretch">
        {itemsVisibles.map(item => {
          const activo = location.pathname.startsWith(item.ruta.split('?')[0])
          return (
            <button
              key={item.ruta}
              onClick={() => navigate(item.ruta)}
              className={`
                flex-1 flex flex-col items-center justify-center gap-1 py-3 px-1
                transition-all duration-150 text-center
                ${activo
                  ? 'text-[#7DD3FC] bg-[rgba(125,211,252,0.1)]'
                  : 'text-[#94a3b8] hover:text-white hover:bg-[rgba(255,255,255,0.06)]'
                }
              `}
            >
              <span className="[&_svg]:w-6 [&_svg]:h-6">{item.icono}</span>
              <span className="text-[10px] font-bold leading-tight line-clamp-1">{item.labelCorto}</span>
            </button>
          )
        })}
        {/* Botón salir */}
        <button
          onClick={handleLogout}
          className="flex-1 flex flex-col items-center justify-center gap-1 py-3 px-1 text-[#94a3b8] hover:text-red-400 transition-all duration-150"
        >
          <span className="[&_svg]:w-6 [&_svg]:h-6"><IconLogout /></span>
          <span className="text-[10px] font-bold leading-tight">Salir</span>
        </button>
      </div>
    </nav>
  )

  const AdminTopBar = () => {
    const iniciales = nombre.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase()
    return (
      <header className="admin-topbar">
        <div className="admin-topbar-breadcrumb">
          <span className="admin-topbar-bc-root">Gestión de Operaciones</span>
          {moduloActual && (
            <>
              <span className="admin-topbar-bc-sep">›</span>
              <span className="admin-topbar-bc-current">{moduloActual}</span>
            </>
          )}
        </div>
        <div className="admin-topbar-perfil">
          <div className="admin-topbar-info">
            <span className="admin-topbar-nombre">{nombre}</span>
            <span className="admin-topbar-rol">{ROL_LABELS[rol ?? ''] ?? rol}</span>
          </div>
          <div className="admin-topbar-avatar" title={nombre}>{iniciales}</div>
        </div>
      </header>
    )
  }

  return (
    <div className="flex min-h-svh bg-[var(--bg-base)]">

      {/* ── Sidebar desktop/tablet (igual para todos los roles) ── */}
      <SidebarAdminSupervisor />

      {/* ── Header top etiquetado (mobile) ───────────────────── */}
      {esEtiquetado && <MobileHeaderEtiquetado />}

      {/* ── Navegación mobile por rol ────────────────────────── */}
      {(esOperador || esEtiquetado) ? <MobileNavOperador /> : <MobileNavAdminSupervisor />}

      {/* ── Contenido principal ──────────────────────────── */}
      <div className={`layout-content flex-1 flex flex-col min-w-0 ${esEtiquetado ? 'pt-14 pb-20 tablet:pt-0 tablet:pb-0' : esOperador ? 'pb-20 tablet:pb-0 tablet:pl-0' : 'pl-14 tablet:pl-0'}`}>

        {esAdmin && <AdminTopBar />}

        {offline && (
          <div className="offline-banner bg-[rgba(239,68,68,0.15)] border-b border-[rgba(239,68,68,0.3)] text-red-300 text-sm text-center py-2 px-4">
            Sin conexión — modo solo lectura
          </div>
        )}
        <main className="layout-main flex-1">
          {children}
        </main>
      </div>

      {/* ── Nombre de usuario fijo esquina inferior derecha (no admin) ── */}
      {nombre && !esAdmin && (
        <div className="layout-nombre-fijo">
          <IconUser />
          <span>{nombre}</span>
        </div>
      )}

    </div>
  )
}
