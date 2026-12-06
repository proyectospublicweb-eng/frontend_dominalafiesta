import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  Camera,
  Film,
  Home,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import Portal from "../components/Portal.jsx";
import {
  getEventosRequest,
  getMisInvitacionesRequest,
  createEventoRequest,
  updateEventoRequest,
  deleteEventoRequest,
} from "../api/eventos.js";
import { obtenerCatalogoOrganizadoresRequest } from "../api/proveedores.js";
import WizardCrearEvento from "../components/dashboard/WizardCrearEvento.jsx";
import GestorEvento from "../components/dashboard/GestorEvento.jsx";
import CalendarioEventos from "../components/dashboard/CalendarioEventos.jsx";
import CatalogoPaquetesEvento from "../components/dashboard/CatalogoPaquetesEvento.jsx";
import DetalleInvitacionRecibida from "../components/dashboard/DetalleInvitacionRecibida.jsx";
import OrganizerHomePromoView from "../components/dashboard/OrganizerHomePromoView.jsx";
import {
  GESTOR_TABS,
  normalizeGestorTab,
} from "../components/dashboard/gestorTabs.js";
import camaraShortcutIcon from "../Assets/ImgIcons/Camara.png";
import mediaShortcutIcon from "../Assets/ImgIcons/Media.png";

const DEFAULT_INVITACION_THUMB = "/default-invitacion.svg";

const EVENT_CARD_THEMES = [
  {
    cardClass:
      "from-[#8FBDAA] via-[#86B59F] to-[#78A892] shadow-[0_14px_28px_rgba(134,181,159,0.38)]",
    badgeClass: "bg-white text-black shadow-2xs",
    titleClass: "text-black",
    metaClass: "text-black",
  },
  {
    cardClass:
      "from-[#535398] via-[#4A4A8A] to-[#3F3F7A] shadow-[0_14px_28px_rgba(74,74,138,0.38)]",
    badgeClass: "bg-white text-black shadow-2xs",
    titleClass: "text-black",
    metaClass: "text-black",
  },
  {
    cardClass:
      "from-[#FF685B] via-[#FF5B4D] to-[#F24C3E] shadow-[0_14px_28px_rgba(255,91,77,0.38)]",
    badgeClass: "bg-white text-black shadow-2xs",
    titleClass: "text-black",
    metaClass: "text-black",
  },
];

function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const {
    id: routeIdParam,
    eventoId: routeEventoIdParam,
    tab: routeTab,
  } = useParams();
  const routeEventoId = routeIdParam || routeEventoIdParam;

  const [searchParams] = useSearchParams();
  const sectionQuery = searchParams.get("section");

  // Control del panel lateral en dispositivos móviles
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(true);

  // Navegación principal del Dashboard de Organizador: "home" | "inicio" (Mis Eventos) | "wizard" | "gestor" | "catalogo-paquetes"
  const [activeSection, setActiveSection] = useState(() => {
    if (routeEventoId) return "gestor";
    if (sectionQuery === "paquetes" || sectionQuery === "carrito")
      return "catalogo-paquetes";
    if (sectionQuery === "eventos") return "inicio";
    if (sectionQuery === "crear") return "wizard";
    return "home";
  });

  const [catalogoTabRequest, setCatalogoTabRequest] = useState(() =>
    sectionQuery === "carrito" ? "carrito" : "menu"
  );
  const [catalogoTabSyncKey, setCatalogoTabSyncKey] = useState(0);

  // Estado de resumen de "Todo para tu Evento", Carrito y Pedidos
  const [catalogoSidebarInfo, setCatalogoSidebarInfo] = useState({
    mostrarEnMenu: true,
    totalPaquetes: 0,
    cartCount: 0,
    activeOrdersCount: 0,
  });

  // Pestaña activa dentro del Gestor del Evento Activo
  const [gestorSubTab, setGestorSubTab] = useState(() =>
    normalizeGestorTab(routeTab)
  );

  // Filtros de la vista principal
  const [folderTab, setFolderTab] = useState("all"); // "all" | "active" | "paused"
  const [searchKeyword, setSearchKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState("Todos");

  // Estado y filtros de la sección "Mis Invitaciones"
  const [misInvitaciones, setMisInvitaciones] = useState([]);
  const [loadingMisInvitaciones, setLoadingMisInvitaciones] = useState(true);
  const [invFolderTab, setInvFolderTab] = useState("all"); // "all" | "confirmed" | "pending"
  const [invSearchKeyword, setInvSearchKeyword] = useState("");
  const [invTypeFilter, setInvTypeFilter] = useState("Todos");
  const [selectedInvitacionAlbum, setSelectedInvitacionAlbum] = useState(null);

  // Estado de eventos del usuario
  const [eventos, setEventos] = useState([]);
  const [selectedEventoId, setSelectedEventoId] = useState(() =>
    routeEventoId ? Number(routeEventoId) : null
  );
  const [draftEvento, setDraftEvento] = useState(null);
  const [loadingEventos, setLoadingEventos] = useState(true);
  const [eventoToDelete, setEventoToDelete] = useState(null);
  const [deletingEvento, setDeletingEvento] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [wizardInitialDate, setWizardInitialDate] = useState("");
  const [memoriesShortcutAction, setMemoriesShortcutAction] = useState(null);

  const fetchEventos = async () => {
    try {
      const { data } = await getEventosRequest();
      setEventos(data);
      if (data.length > 0 && !selectedEventoId && !routeEventoId && !draftEvento) {
        setSelectedEventoId(data[0].idevento);
      }
    } catch (error) {
      console.error("Error al cargar eventos:", error);
    } finally {
      setLoadingEventos(false);
    }
  };

  const fetchMisInvitaciones = async () => {
    try {
      setLoadingMisInvitaciones(true);
      const { data } = await getMisInvitacionesRequest();
      setMisInvitaciones(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error al cargar mis invitaciones:", error);
    } finally {
      setLoadingMisInvitaciones(false);
    }
  };

  const fetchResumenCatalogo = async () => {
    try {
      let localCartUnits = 0;
      try {
        const rawCart = localStorage.getItem(
          `recuerdalo_organizer_cart_${user?.id || "guest"}`
        );
        const parsedCart = JSON.parse(rawCart || "[]");
        if (Array.isArray(parsedCart)) {
          localCartUnits = parsedCart.reduce(
            (acc, it) => acc + Math.max(1, Number(it.cantidad) || 1),
            0
          );
        }
      } catch {
        localCartUnits = 0;
      }

      const catRes = await obtenerCatalogoOrganizadoresRequest();
      const hab = Boolean(catRes.data?.habilitado);
      const misSols = Array.isArray(catRes.data?.misSolicitudes)
        ? catRes.data.misSolicitudes
        : [];
      const enProceso = misSols.filter(
        (s) =>
          s.estatus_solicitud === "Nueva" ||
          s.estatus_solicitud === "En seguimiento"
      ).length;

      setCatalogoSidebarInfo((prev) => ({
        ...prev,
        mostrarEnMenu: hab,
        totalPaquetes: Array.isArray(catRes.data?.paquetes)
          ? catRes.data.paquetes.length
          : 0,
        cartCount: localCartUnits,
        activeOrdersCount: enProceso,
      }));
    } catch {
      // Silencioso si no está disponible aún
    }
  };

  useEffect(() => {
    fetchEventos();
    fetchMisInvitaciones();
    fetchResumenCatalogo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (routeEventoId) return;
    if (sectionQuery === "proveedor") {
      navigate("/proveedores", { replace: true });
    } else if (sectionQuery === "paquetes") {
      setCatalogoTabRequest("menu");
      setCatalogoTabSyncKey((k) => k + 1);
      setActiveSection("catalogo-paquetes");
    } else if (sectionQuery === "carrito") {
      setCatalogoTabRequest("carrito");
      setCatalogoTabSyncKey((k) => k + 1);
      setActiveSection("catalogo-paquetes");
    } else if (sectionQuery === "eventos") {
      setActiveSection("inicio");
    } else if (sectionQuery === "crear") {
      setActiveSection("wizard");
    } else if (!sectionQuery) {
      setActiveSection("home");
    }
  }, [sectionQuery, routeEventoId, navigate]);

  // Sincronizar estado cuando cambia la URL (/events/:eventoId/:tab)
  useEffect(() => {
    if (routeEventoId) {
      const numericId = Number(routeEventoId);
      if (!Number.isNaN(numericId)) {
        setSelectedEventoId(numericId);
        setDraftEvento(null);
      }
      setActiveSection("gestor");
      setGestorSubTab(normalizeGestorTab(routeTab));
    }
  }, [routeEventoId, routeTab]);

  // Navegar hacia una pestaña del Gestor del Evento Activo sincronizando URL
  const openEventManager = (idEvento, subTab = "invitation") => {
    const validTab = normalizeGestorTab(subTab);
    if (draftEvento && !idEvento) {
      setGestorSubTab(validTab);
      setActiveSection("gestor");
      setSidebarOpen(false);
      return;
    }
    const targetId = idEvento || selectedEventoId || eventos[0]?.idevento;
    if (!targetId) {
      setActiveSection("wizard");
      navigate("/home?section=crear");
      return;
    }
    setDraftEvento(null);
    setSelectedEventoId(targetId);
    setGestorSubTab(validTab);
    setActiveSection("gestor");
    setSidebarOpen(false);
    navigate(`/events/${targetId}/${validTab}`);
  };

  // Acceso directo desde los iconos de cabecera y flotantes laterales hacia Cámara en Vivo o Creación de Reel
  const handleTriggerMemoriesShortcut = (actionType) => {
    setSelectedInvitacionAlbum(null);
    setMemoriesShortcutAction({ type: actionType, ts: Date.now() });
    openEventManager(selectedEventoId, "memories");
  };

  // Crear o actualizar el evento inmediatamente en la base de datos desde el Wizard y redirigir al Gestor con su ID real
  const handleCreateEvento = async (formData) => {
    const payload = {
      ...formData,
      estado_evento: String(formData.estado_evento || "").trim(),
      municipio: String(formData.municipio || "").trim(),
      color_secundario: formData.color_secundario || "#6C7EE1",
      imagen_portada: formData.imagen_portada || "",
      texto_boton_rsvp: "Confirmar Asistencia",
      modalidad_invitados: formData.modalidad_invitados || "Adultos + Niños",
      mesa_regalos_habilitada: Boolean(formData.mesa_regalos_habilitada),
      rsvp_habilitado: true,
    };
    const { data: savedEvento } = formData.idevento
      ? await updateEventoRequest(formData.idevento, payload)
      : await createEventoRequest(payload);
    setDraftEvento(null);
    await fetchEventos();
    openEventManager(savedEvento.idevento, "config");
  };

  const handleDraftSaved = async (savedEvento) => {
    setDraftEvento(null);
    await fetchEventos();
    openEventManager(savedEvento.idevento, "config");
  };

  const handleEventoDuplicated = async (newEventoId) => {
    await fetchEventos();
    openEventManager(newEventoId, "invitation");
  };

  const handleEventoDeleted = async (deletedId) => {
    const remaining = eventos.filter((e) => e.idevento !== deletedId);
    setEventos(remaining);
    if (activeSection === "gestor") {
      if (remaining.length > 0) {
        openEventManager(remaining[0].idevento, "invitation");
      } else {
        setSelectedEventoId(null);
        setActiveSection("inicio");
        navigate("/home?section=eventos");
      }
    } else if (selectedEventoId === deletedId) {
      setSelectedEventoId(remaining[0]?.idevento || null);
    }
  };

  const handleConfirmDeleteFromModal = async (e) => {
    e.preventDefault();
    if (!eventoToDelete) return;
    setDeletingEvento(true);
    setDeleteError("");
    try {
      await deleteEventoRequest(eventoToDelete.idevento);
      await handleEventoDeleted(eventoToDelete.idevento);
      setEventoToDelete(null);
    } catch (err) {
      setDeleteError(
        err.response?.data?.message || "No se pudo eliminar el evento."
      );
    } finally {
      setDeletingEvento(false);
    }
  };

  // Métricas globales para las 3 tarjetas superiores
  const totalInvitadosGlobal = eventos.reduce(
    (acc, ev) => acc + Number(ev.total_invitados || 0),
    0
  );
  const totalPasesConfirmados = eventos.reduce(
    (acc, ev) => acc + Number(ev.pases_confirmados || 0),
    0
  );

  // Tipos únicos de evento para el selector
  const eventTypes = useMemo(() => {
    const set = new Set(eventos.map((e) => e.tipo_evento).filter(Boolean));
    return ["Todos", ...Array.from(set)];
  }, [eventos]);

  // Eventos filtrados en la tabla/lista blanca
  const filteredEventos = useMemo(() => {
    return eventos.filter((ev) => {
      const rsvpActive = ev.rsvp_habilitado !== false;
      if (folderTab === "active" && !rsvpActive) return false;
      if (folderTab === "paused" && rsvpActive) return false;

      if (typeFilter !== "Todos" && ev.tipo_evento !== typeFilter) {
        return false;
      }

      const q = searchKeyword.trim().toLowerCase();
      if (
        q &&
        !String(ev.nombre || "").toLowerCase().includes(q) &&
        !String(ev.lugar || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [eventos, folderTab, typeFilter, searchKeyword]);

  // Tipos únicos de evento para el selector de Mis Invitaciones
  const invitacionTypes = useMemo(() => {
    const set = new Set(misInvitaciones.map((e) => e.tipo_evento).filter(Boolean));
    return ["Todos", ...Array.from(set)];
  }, [misInvitaciones]);

  // Invitaciones filtradas en la sección Mis Invitaciones
  const filteredMisInvitaciones = useMemo(() => {
    return misInvitaciones.filter((inv) => {
      const estado = inv.estado_rsvp || "Pendiente";
      if (invFolderTab === "confirmed" && estado !== "Confirmado") return false;
      if (invFolderTab === "pending" && estado !== "Pendiente") return false;

      if (invTypeFilter !== "Todos" && inv.tipo_evento !== invTypeFilter) {
        return false;
      }

      const q = invSearchKeyword.trim().toLowerCase();
      if (
        q &&
        !String(inv.nombre || "").toLowerCase().includes(q) &&
        !String(inv.lugar || "").toLowerCase().includes(q) &&
        !String(inv.anfitrion_nombre || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [misInvitaciones, invFolderTab, invTypeFilter, invSearchKeyword]);

  return (
    <div className="font-wallet flex min-h-screen bg-[#F5F6F8] text-[#090C24]">
      {/* Overlay oscuro en móviles cuando el panel izquierdo está abierto */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* =====================================================================
          SIDEBAR IZQUIERDO ESTILO "Tbk" (#17162E + BLOQUE SUPERIOR #6C7EE1)
         ===================================================================== */}
      <aside
        className={`font-wallet fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col justify-between overflow-hidden bg-[#17162E] text-white shadow-xl transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:max-w-none lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex-1 overflow-y-auto pb-4">
          {/* Botón para cerrar el panel en vista móvil/tablet */}
          <div className="flex justify-end px-4 pt-3 lg:hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center justify-center rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar menú"
            >
              <X className="h-4 w-4 stroke-[2.2]" />
            </button>
          </div>

          {/* Tarjeta superior con logo Recuérdalo y correo del organizador */}
          <div className="mx-3.5 mt-2 mb-4 rounded-2xl bg-[#23263A] p-3 sm:mx-4 sm:p-3.5 lg:mt-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/isotipo-recuerdalo-badge-dark.svg?v=1"
                alt="Recuérdalo"
                className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-inset ring-white/20 shadow-[0_3px_10px_rgba(23,22,46,0.35)]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <p className="truncate text-[11px] font-bold text-white sm:text-xs">
                    Recuerdalo.com.mx
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#6C7EE1]/25 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#A5B4FC]">
                    <span>Organizador</span>
                  </span>
                </div>
                <p className="truncate text-[10px] text-[#8E94B2]">
                  {user?.correoRegistro}
                </p>
              </div>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#4CE0B3]" />
            </div>
          </div>

          {/* Navegación Principal */}
          <nav className="mt-2 space-y-1.5 px-4">
            {/* 0. Home del Organizador (Mini Landing Publicitaria y Promociones) */}
            <button
              type="button"
              onClick={() => {
                setSelectedInvitacionAlbum(null);
                setActiveSection("home");
                setSidebarOpen(false);
                navigate("/home");
              }}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeSection === "home"
                  ? "bg-[#23263A] font-bold text-white shadow-inner"
                  : "text-[#8E94B2] hover:bg-[#23263A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Home className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>Home</span>
              </span>
              <span className="rounded-full bg-[#4CE0B3]/20 px-2 py-0.5 text-[10px] font-bold text-[#4CE0B3]">
                Inicio
              </span>
            </button>

            {/* 1. Resumen / Mis Eventos */}
            <button
              type="button"
              onClick={() => {
                setSelectedInvitacionAlbum(null);
                setActiveSection("inicio");
                setSidebarOpen(false);
                navigate("/home?section=eventos");
              }}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeSection === "inicio"
                  ? "bg-[#23263A] font-bold text-white shadow-inner"
                  : "text-[#8E94B2] hover:bg-[#23263A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <CalendarDays className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>Mis Eventos</span>
              </span>
              <span className="rounded-full bg-[#6C7EE1]/25 px-2 py-0.5 text-[10px] font-bold text-[#9BA9FF]">
                {eventos.length}
              </span>
            </button>

            {/* 2. Todo para tu Evento (Menú visual de paquetes y servicios disponibles por Recuerdalo.com.mx) */}
            <button
              type="button"
              onClick={() => {
                setCatalogoTabRequest("menu");
                setCatalogoTabSyncKey((k) => k + 1);
                setActiveSection("catalogo-paquetes");
                setSidebarOpen(false);
                navigate("/home?section=paquetes");
              }}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeSection === "catalogo-paquetes" &&
                catalogoTabRequest === "menu"
                  ? "bg-[#23263A] font-bold text-white shadow-inner"
                  : "text-[#8E94B2] hover:bg-[#23263A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <ShoppingBag className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>Todo para tu Evento</span>
              </span>
              <span className="rounded-full bg-[#4CE0B3]/20 px-2 py-0.5 text-[10px] font-bold text-[#4CE0B3]">
                {catalogoSidebarInfo.totalPaquetes > 0
                  ? catalogoSidebarInfo.totalPaquetes
                  : "Menú"}
              </span>
            </button>

            {/* 3. Carrito de Compras y Mis Pedidos del Organizador */}
            <button
              type="button"
              onClick={() => {
                const targetTab =
                  catalogoSidebarInfo.cartCount > 0 ||
                  catalogoSidebarInfo.activeOrdersCount === 0
                    ? "carrito"
                    : "en-pedido";
                setCatalogoTabRequest(targetTab);
                setCatalogoTabSyncKey((k) => k + 1);
                setActiveSection("catalogo-paquetes");
                setSidebarOpen(false);
                navigate("/home?section=carrito");
              }}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeSection === "catalogo-paquetes" &&
                catalogoTabRequest !== "menu"
                  ? "bg-[#23263A] font-bold text-white shadow-inner"
                  : "text-[#8E94B2] hover:bg-[#23263A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <ShoppingCart className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>Carrito y Pedidos</span>
              </span>
              <span className="rounded-full bg-[#6D28D9]/35 px-2 py-0.5 text-[10px] font-bold text-[#C4B5FD]">
                {catalogoSidebarInfo.cartCount +
                  catalogoSidebarInfo.activeOrdersCount}
              </span>
            </button>
          </nav>
        </div>

        {/* Bloque Inferior del Sidebar: Botón de Cerrar Sesión */}
        <div className="shrink-0 border-t border-white/10 bg-[#17162E] p-4">
          <button
            type="button"
            onClick={logout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6C7EE1] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#5A6CD0]"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* =====================================================================
          ÁREA PRINCIPAL DERECHA (ESTILO Y PALETA DE REFERENCIA: #EBF0F7, #FFFFFF, #DCE5F2, #2B7FFF)
         ===================================================================== */}
      <div className="font-wallet flex min-w-0 flex-1 flex-col bg-[#EBF0F7] text-[#1E2235]">
        {/* Barra Superior Limpia (Saludo Editorial, Iconos y Avatar) */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-3.5 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-5 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-xl border border-[#ECEEF2] bg-white p-2 text-black shadow-2xs lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-4 w-4 stroke-[2.2]" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-black sm:text-3xl">
                ¡Hola! {user?.username || "Organizador"}
              </h1>
              <p className="truncate text-[10px] font-medium text-black sm:text-xs">
                Administra tus invitaciones, confirmaciones y accesos en tiempo real
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {activeSection === "gestor" && (
              <>
                {/* Acceso directo 1: Cámara en Vivo (tomar fotos rápido) */}
                <button
                  type="button"
                  onClick={() => handleTriggerMemoriesShortcut("camera")}
                  title="Acceso directo a Cámara en Vivo para tomar fotos rápido"
                  aria-label="Abrir Cámara en Vivo"
                  className="flex aspect-square h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white p-0.5 shadow-[0_6px_16px_rgba(30,34,53,0.24)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 active:scale-95 sm:h-9 sm:w-9"
                >
                  <img
                    src={camaraShortcutIcon}
                    alt="Cámara en Vivo"
                    draggable={false}
                    className="pointer-events-none h-full w-full rounded-full object-contain select-none"
                  />
                </button>

                {/* Acceso directo 2: Formulario / Sección de Creación de Reel */}
                <button
                  type="button"
                  onClick={() => handleTriggerMemoriesShortcut("reel")}
                  title="Acceso directo al formulario de Creación de Reel"
                  aria-label="Crear Reel"
                  className="flex aspect-square h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white p-0.5 shadow-[0_6px_16px_rgba(91,33,182,0.26)] transition duration-200 hover:-translate-y-0.5 hover:brightness-105 active:scale-95 sm:h-9 sm:w-9"
                >
                  <img
                    src={mediaShortcutIcon}
                    alt="Crear Reel"
                    draggable={false}
                    className="pointer-events-none h-[82%] w-[82%] rounded-md object-contain select-none"
                  />
                </button>
              </>
            )}

            {/* Acceso rápido superior al Carrito de Compras del Organizador */}
            <button
              type="button"
              onClick={() => {
                setCatalogoTabRequest("carrito");
                setCatalogoTabSyncKey((k) => k + 1);
                setActiveSection("catalogo-paquetes");
                navigate("/home?section=carrito");
              }}
              title="Ver mi Carrito y Pedidos"
              className="relative flex aspect-square h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#6D28D9] text-xs text-white shadow-[0_6px_16px_rgba(109,40,217,0.28)] transition hover:bg-[#5B21B6] active:scale-95 sm:h-9 sm:w-9"
            >
              <ShoppingCart className="h-4 w-4 stroke-[2]" />
              {catalogoSidebarInfo.cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF4D6D] px-1 text-[9px] font-extrabold text-white ring-2 ring-white">
                  {catalogoSidebarInfo.cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => openEventManager(selectedEventoId, "settings")}
              title="Ajustes del evento"
              className="flex aspect-square h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#4A4A8A] text-xs text-white shadow-[0_6px_16px_rgba(74,74,138,0.28)] transition hover:bg-[#3F3F7A] active:scale-95 sm:h-9 sm:w-9"
            >
              <Settings className="h-4 w-4 stroke-[2]" />
            </button>

            <div className="flex items-center gap-2 rounded-full border border-[#ECEEF2] bg-white p-0.5 shadow-2xs sm:gap-2.5 sm:p-1 sm:pl-1.5 sm:pr-3.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF5B4D] text-xs font-extrabold text-black shadow-2xs">
                {String(user?.username || "U")
                  .slice(0, 1)
                  .toUpperCase()}
              </div>
              <span className="hidden text-xs font-bold text-black sm:inline">
                {user?.username || "Organizador"}
              </span>
            </div>
          </div>
        </header>

        {/* Contenido Dinámico */}
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 pb-10 sm:px-6 lg:px-8">
          {/* =================================================================
              SECCIÓN 0: HOME DEL ORGANIZADOR (MINI LANDING PUBLICITARIA Y PROMOS)
             ================================================================= */}
          {activeSection === "home" && (
            <OrganizerHomePromoView
              username={user?.username || "Organizador"}
              totalEventos={eventos.length}
              totalInvitadosConfirmados={totalPasesConfirmados}
              totalPaquetesCatalogo={catalogoSidebarInfo.totalPaquetes}
              onGoMisEventos={() => {
                setSelectedInvitacionAlbum(null);
                setActiveSection("inicio");
                navigate("/home?section=eventos");
              }}
              onGoCrearEvento={() => {
                setWizardInitialDate("");
                setActiveSection("wizard");
                navigate("/home?section=crear");
              }}
              onGoCatalogo={() => {
                setCatalogoTabRequest("menu");
                setCatalogoTabSyncKey((k) => k + 1);
                setActiveSection("catalogo-paquetes");
                navigate("/home?section=paquetes");
              }}
            />
          )}

          {/* =================================================================
              SECCIÓN 1: INICIO / MIS EVENTOS (PESTAÑAS Y CONTENEDOR ESTILO IMAGEN DE REFERENCIA)
             ================================================================= */}
          {activeSection === "inicio" && (
            <div className="space-y-6 text-[#1E2235]">
              {/* PESTAÑAS TIPO CARPETA CURVA + CONTENEDOR BLANCO GENERAL */}
              <div>
                {/* Pestañas Superiores Estilo Carpeta (Activa en Blanco #FFFFFF, Inactivas en Azul Pastel) */}
                <div className="flex flex-nowrap items-end gap-0">
                  {[
                    {
                      id: "all",
                      label: `Mis Eventos (${eventos.length})`,
                      mobileLabel: `Eventos (${eventos.length})`,
                      inactiveBg: "#DCE5F2",
                      zIndexBase: "z-10",
                    },
                    {
                      id: "active",
                      label: "Eventos Activos/En Curso",
                      mobileLabel: "Activos",
                      inactiveBg: "#CBD7EB",
                      zIndexBase: "z-[9]",
                    },
                    {
                      id: "paused",
                      label: "Eventos Pausados",
                      mobileLabel: "Pausados",
                      inactiveBg: "#C1CEE6",
                      zIndexBase: "z-[8]",
                    },
                    {
                      id: "calendar",
                      label: "Calendario",
                      mobileLabel: "Calendario",
                      inactiveBg: "#B6C5E0",
                      zIndexBase: "z-[7]",
                    },
                    {
                      id: "invitations",
                      label: `Mis Invitaciones (${misInvitaciones.length})`,
                      mobileLabel: `Invitaciones (${misInvitaciones.length})`,
                      inactiveBg: "#ACBCD9",
                      zIndexBase: "z-[6]",
                    },
                  ].map((tab, idx) => {
                    const isTabActive = folderTab === tab.id;
                    const fillHex = isTabActive ? "#D6E4FF" : tab.inactiveBg;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setFolderTab(tab.id);
                          if (tab.id === "invitations") {
                            setSelectedInvitacionAlbum(null);
                            fetchMisInvitaciones();
                          }
                        }}
                        style={{ backgroundColor: fillHex }}
                        className={`group relative min-w-0 flex-1 cursor-pointer rounded-t-[14px] rounded-b-none px-1.5 py-2.5 text-center text-[9.5px] tracking-tight transition sm:flex-initial sm:rounded-t-[18px] sm:px-4 sm:py-3 sm:text-[11px] md:px-5 md:py-3.5 md:text-xs xl:px-7 xl:text-[13px] ${
                          idx > 0 ? "-ml-1.5 sm:-ml-2" : ""
                        } ${
                          isTabActive
                            ? "z-20 -mb-px font-extrabold text-[#1B254B] shadow-[0_-4px_12px_rgba(30,42,70,0.04)]"
                            : `${tab.zIndexBase} font-medium text-[#55617C] hover:text-[#1B254B]`
                        }`}
                      >
                        {/* Curva cóncava izquierda estilo pestaña de carpeta */}
                        {idx > 0 && (
                          <svg
                            viewBox="0 0 12 12"
                            className="pointer-events-none absolute bottom-0 -left-2.5 h-2.5 w-2.5 sm:-left-3 sm:h-3 sm:w-3"
                            fill="none"
                          >
                            <path
                              d="M12 0C12 6.62742 6.62742 12 0 12H12V0Z"
                              fill={fillHex}
                            />
                          </svg>
                        )}
                        <span className="block truncate sm:hidden">
                          {tab.mobileLabel}
                        </span>
                        <span className="hidden truncate sm:block">
                          {tab.label}
                        </span>
                        {/* Curva cóncava derecha estilo pestaña de carpeta */}
                        <svg
                          viewBox="0 0 12 12"
                          className="pointer-events-none absolute -right-2.5 bottom-0 h-2.5 w-2.5 sm:-right-3 sm:h-3 sm:w-3"
                          fill="none"
                        >
                          <path
                            d="M0 0C0 6.62742 5.37258 12 12 12H0V0Z"
                            fill={fillHex}
                          />
                        </svg>
                      </button>
                    );
                  })}
                </div>

                {/* Contenedor General Unificado de "Mis Eventos" con Degradado Azul-Lavanda y Transparencia Acrílica */}
                <div
                  className={`relative overflow-hidden rounded-b-[28px] rounded-tr-[28px] border border-white/95 bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-4 text-[#1B254B] shadow-[0_20px_50px_rgba(122,140,192,0.22)] sm:p-6 lg:p-7 ${
                    folderTab === "all"
                      ? "rounded-tl-none"
                      : "rounded-tl-[16px] sm:rounded-tl-[20px]"
                  }`}
                >
                  {/* Esferas ambientales azul/lavanda detrás del contenedor para reflejarse en la transparencia acrílica */}
                  <div className="pointer-events-none absolute -top-16 left-12 h-72 w-96 rounded-full bg-[#60A5FA]/42 blur-3xl" />
                  <div className="pointer-events-none absolute top-36 right-10 h-80 w-96 rounded-full bg-[#A855F7]/34 blur-3xl" />
                  <div className="pointer-events-none absolute top-1/2 left-1/3 h-72 w-80 -translate-y-1/2 rounded-full bg-[#818CF8]/38 blur-3xl" />
                  <div className="pointer-events-none absolute -bottom-16 left-16 h-64 w-80 rounded-full bg-[#38BDF8]/36 blur-3xl" />
                  <div className="pointer-events-none absolute right-1/4 bottom-6 h-64 w-72 rounded-full bg-[#C084FC]/36 blur-3xl" />

                  <div className="relative z-10">
                  {folderTab === "calendar" ? (
                    <CalendarioEventos
                      eventos={eventos}
                      onOpenEvento={(id) => openEventManager(id, "invitation")}
                      onCreateNew={(dateStr) => {
                        setWizardInitialDate(
                          typeof dateStr === "string" ? dateStr : ""
                        );
                        setActiveSection("wizard");
                        navigate("/home?section=crear");
                      }}
                    />
                  ) : folderTab === "invitations" ? (
                    selectedInvitacionAlbum ? (
                      <DetalleInvitacionRecibida
                        invitacionInicial={selectedInvitacionAlbum}
                        onBack={() => setSelectedInvitacionAlbum(null)}
                        onInvitacionUpdated={fetchMisInvitaciones}
                      />
                    ) : (
                      <div className="space-y-5">
                        {/* Barra Acrílica de Filtros rápidos + Búsqueda de Mis Invitaciones */}
                        <div className="space-y-4 rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_12px_30px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-5">
                          <div className="flex flex-wrap items-center gap-2">
                            {[
                              {
                                id: "all",
                                label: `Todas (${misInvitaciones.length})`,
                              },
                              {
                                id: "confirmed",
                                label: "Asistencia Confirmada",
                              },
                              {
                                id: "pending",
                                label: "Pendientes / Por Confirmar",
                              },
                            ].map((subTab) => {
                              const active = invFolderTab === subTab.id;
                              return (
                                <button
                                  key={subTab.id}
                                  type="button"
                                  onClick={() => setInvFolderTab(subTab.id)}
                                  className={`cursor-pointer rounded-none px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                                    active
                                      ? "bg-[#6D28D9] text-white shadow-[0_8px_18px_rgba(109,40,217,0.32)] hover:bg-[#4338CA]"
                                      : "border border-white/80 bg-white/55 text-[#1B254B] backdrop-blur-md hover:-translate-y-0.5 hover:bg-[#6D28D9] hover:text-white"
                                  }`}
                                >
                                  {subTab.label}
                                </button>
                              );
                            })}
                          </div>

                          {/* Barra de Búsqueda, Filtro y Botón Actualizar */}
                          <div className="flex flex-col justify-between gap-4 border-t border-white/55 pt-4 lg:flex-row lg:items-center">
                            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
                                <label className="text-xs font-extrabold text-[#1B254B]">
                                  Nombre del Evento
                                </label>
                                <input
                                  type="text"
                                  value={invSearchKeyword}
                                  onChange={(e) =>
                                    setInvSearchKeyword(e.target.value)
                                  }
                                  placeholder="Buscar por evento o lugar..."
                                  className="w-full rounded-xl border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-medium text-[#1B254B] placeholder:text-[#6E7891] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white sm:w-56"
                                />
                              </div>

                              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
                                <label className="text-xs font-extrabold text-[#1B254B]">
                                  Categoría
                                </label>
                                <select
                                  value={invTypeFilter}
                                  onChange={(e) =>
                                    setInvTypeFilter(e.target.value)
                                  }
                                  className="w-full cursor-pointer rounded-xl border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-bold text-[#1B254B] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white sm:w-48"
                                >
                                  {invitacionTypes.map((t) => (
                                    <option key={t} value={t}>
                                      {t}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setInvSearchKeyword("");
                                  setInvTypeFilter("Todos");
                                  setInvFolderTab("all");
                                }}
                                className="inline-flex w-fit cursor-pointer items-center justify-center self-start rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] sm:self-auto"
                              >
                                Ver Todas
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={fetchMisInvitaciones}
                              className="inline-flex w-fit cursor-pointer items-center justify-center gap-1.5 self-start rounded-none bg-[#6D28D9] px-5 py-2.5 text-center text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] lg:self-auto"
                            >
                              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                              <span>Actualizar Invitaciones</span>
                            </button>
                          </div>
                        </div>

                        {/* Cuadrícula de Tarjetas de Invitaciones en Acrílico */}
                        {loadingMisInvitaciones ? (
                          <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 py-12 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] backdrop-blur-2xl backdrop-saturate-[1.85]">
                            <p className="text-sm font-bold text-[#1B254B]">
                              Cargando tus invitaciones vinculadas a{" "}
                              <strong>{user?.correoRegistro}</strong>...
                            </p>
                          </div>
                        ) : filteredMisInvitaciones.length === 0 ? (
                          <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-10 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_16px_38px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                            <h3 className="text-lg font-extrabold text-[#1B254B]">
                              Aún no tienes invitaciones registradas en esta
                              vista
                            </h3>
                            <p className="mx-auto mt-1.5 max-w-lg text-xs font-medium text-[#4E5A78]">
                              Cuando alguien te envíe una invitación y confirmes
                              tu asistencia usando tu correo{" "}
                              <strong className="text-[#1B254B]">
                                {user?.correoRegistro}
                              </strong>
                              , aparecerá automáticamente aquí con tu pase y
                              código QR.
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 sm:gap-5 xl:grid-cols-3">
                            {filteredMisInvitaciones.map((inv) => {
                              const fechaStr = String(
                                inv.fecha_evento || ""
                              ).slice(0, 10);
                              const coverThumb =
                                String(inv.imagen_portada || "").trim() ||
                                DEFAULT_INVITACION_THUMB;
                              const puedeVerAlbum = Boolean(
                                inv.compartir_album_invitados
                              );
                              const numFotos = Number(
                                inv.total_fotos_evento || 0
                              );
                              const numReels = Number(
                                inv.total_reels_evento || 0
                              );
                              const statusDotColor =
                                inv.estado_rsvp === "Confirmado"
                                  ? "bg-[#10B981]"
                                  : inv.estado_rsvp === "Rechazado"
                                  ? "bg-[#EF4444]"
                                  : "bg-[#F59E0B]";

                              return (
                                <div
                                  key={`${inv.idevento}-${inv.idinvitado}`}
                                  onClick={() =>
                                    setSelectedInvitacionAlbum(inv)
                                  }
                                  className="group relative flex w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[18px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] transition duration-300 hover:-translate-y-1 hover:from-white/75 hover:via-white/60 hover:to-white/48 hover:shadow-[0_20px_42px_rgba(67,56,202,0.18)] sm:rounded-[22px]"
                                >
                                  {/* Imagen superior del evento */}
                                  <div className="relative h-28 w-full overflow-hidden bg-[#1B254B] sm:h-48 xl:h-52">
                                    <img
                                      src={coverThumb}
                                      alt={`Invitación de ${inv.nombre}`}
                                      loading="lazy"
                                      onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src =
                                          DEFAULT_INVITACION_THUMB;
                                      }}
                                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                  </div>

                                  {/* Cuerpo inferior con transparencia acrílica */}
                                  <div className="relative -mt-3.5 flex flex-1 flex-col justify-between rounded-t-[14px] border-t border-white/75 bg-white/58 px-2.5 pt-2.5 pb-3 text-left backdrop-blur-xl sm:-mt-4 sm:rounded-t-[18px] sm:px-5 sm:pt-4 sm:pb-5">
                                    {/* Avatar circular superpuesto en el borde derecho */}
                                    <div className="absolute -top-4 right-2.5 h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-[#1B254B] shadow-md sm:-top-6 sm:right-5 sm:h-12 sm:w-12 sm:border-[3px]">
                                      <img
                                        src={coverThumb}
                                        alt={inv.nombre}
                                        onError={(e) => {
                                          e.currentTarget.onerror = null;
                                          e.currentTarget.src =
                                            DEFAULT_INVITACION_THUMB;
                                        }}
                                        className="h-full w-full object-cover"
                                      />
                                    </div>

                                    <div>
                                      <div className="flex items-center gap-1 pr-9 sm:gap-1.5 sm:pr-14">
                                        <span className="truncate text-[9px] font-semibold text-[#4E5A78] sm:text-xs">
                                          {inv.tipo_evento || "Evento"} •{" "}
                                          {inv.estado_rsvp === "Confirmado"
                                            ? `Confirmado (${inv.pases})`
                                            : inv.estado_rsvp === "Rechazado"
                                            ? "No asistiré"
                                            : "Pendiente"}
                                        </span>
                                        <span
                                          className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2 ${statusDotColor}`}
                                        />
                                      </div>

                                      <h3 className="mt-1 truncate pr-1 text-[12px] font-extrabold tracking-tight text-[#1B254B] sm:mt-1.5 sm:pr-2 sm:text-[17px]">
                                        {inv.nombre}
                                      </h3>
                                    </div>

                                    <div className="mt-2 grid grid-cols-2 gap-1.5 pt-0.5 sm:mt-4 sm:gap-3 sm:pt-1">
                                      <div className="min-w-0">
                                        <span className="block truncate text-[8px] font-semibold text-[#5E6B8A] sm:text-[11px]">
                                          Fecha del Evento
                                        </span>
                                        <span className="mt-0.5 block truncate text-[10px] font-extrabold text-[#1B254B] sm:text-[15px]">
                                          {fechaStr || "Por definir"}
                                        </span>
                                      </div>
                                      <div className="min-w-0">
                                        <span className="block truncate text-[8px] font-semibold text-[#5E6B8A] sm:text-[11px]">
                                          Hora / Pase QR
                                        </span>
                                        <span className="mt-0.5 block truncate text-[10px] font-extrabold text-[#1B254B] sm:text-[15px]">
                                          {inv.hora_evento || "20:00"} hrs ↗
                                        </span>
                                      </div>
                                    </div>

                                    {puedeVerAlbum && (
                                      <div className="mt-2 flex flex-col items-start border-t border-white/60 pt-2 sm:mt-3.5 sm:pt-3">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedInvitacionAlbum(inv);
                                          }}
                                          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 self-start rounded-none bg-[#6D28D9] px-2.5 py-2 text-center text-[9px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] sm:w-[60%] sm:min-w-fit sm:px-3.5 sm:text-[11px]"
                                          title="El anfitrión compartió las fotos y reels de este evento contigo"
                                        >
                                          <Camera className="h-3 w-3 shrink-0 text-[#6EE7B7] sm:h-3.5 sm:w-3.5" />
                                          <span className="truncate">
                                            Ver Fotos y Reels
                                          </span>
                                          {(numFotos > 0 || numReels > 0) && (
                                            <span className="inline-flex shrink-0 items-center gap-1 bg-white/18 px-1 py-0.5 text-[8px] text-white sm:px-1.5 sm:text-[9px]">
                                              <span>{numFotos}</span>
                                              <span>·</span>
                                              <span>{numReels}</span>
                                            </span>
                                          )}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )
                  ) : (
                    <div className="space-y-5">
                      {/* Barra Acrílica de Búsqueda, Filtro y Botón "+ Crear Evento" */}
                      <div className="flex flex-col justify-between gap-4 rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_12px_30px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-5 lg:flex-row lg:items-center">
                        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
                            <label className="text-xs font-extrabold text-[#1B254B]">
                              Nombre del Evento
                            </label>
                            <input
                              type="text"
                              value={searchKeyword}
                              onChange={(e) => setSearchKeyword(e.target.value)}
                              placeholder="Buscar por nombre o lugar..."
                              className="w-full rounded-xl border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-medium text-[#1B254B] placeholder:text-[#6E7891] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white sm:w-56"
                            />
                          </div>

                          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
                            <label className="text-xs font-extrabold text-[#1B254B]">
                              Categoría
                            </label>
                            <select
                              value={typeFilter}
                              onChange={(e) => setTypeFilter(e.target.value)}
                              className="w-full cursor-pointer rounded-xl border border-white/80 bg-white/65 px-3.5 py-2 text-xs font-bold text-[#1B254B] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white sm:w-48"
                            >
                              {eventTypes.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSearchKeyword("");
                              setTypeFilter("Todos");
                              setFolderTab("all");
                            }}
                            className="inline-flex w-fit cursor-pointer items-center justify-center self-start rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] sm:self-auto"
                          >
                            Ver Todos
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setWizardInitialDate("");
                            setActiveSection("wizard");
                            navigate("/home?section=crear");
                          }}
                          className="inline-flex w-fit cursor-pointer items-center justify-center gap-1.5 self-start rounded-none bg-[#6D28D9] px-5 py-2.5 text-center text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] lg:self-auto"
                        >
                          <span>＋ Crear Evento</span>
                        </button>
                      </div>

                      {/* Cuadrícula de Tarjetas de Eventos en Acrílico */}
                      {loadingEventos ? (
                        <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 py-12 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] backdrop-blur-2xl backdrop-saturate-[1.85]">
                          <p className="text-sm font-bold text-[#1B254B]">
                            Cargando tus eventos...
                          </p>
                        </div>
                      ) : filteredEventos.length === 0 ? (
                        <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-10 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_16px_38px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                          <h3 className="text-lg font-extrabold text-[#1B254B]">
                            No se encontraron eventos en esta vista
                          </h3>
                          <p className="mt-1 text-xs font-medium text-[#4E5A78]">
                            Crea un nuevo evento con el Wizard paso a paso o
                            cambia los filtros de búsqueda.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setWizardInitialDate("");
                              setActiveSection("wizard");
                              navigate("/home?section=crear");
                            }}
                            className="mt-5 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-6 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                          >
                            ＋ Iniciar Wizard de Creación
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 sm:gap-5 xl:grid-cols-3">
                          {filteredEventos.map((ev) => {
                            const fechaStr = String(
                              ev.fecha_evento || ""
                            ).slice(0, 10);
                            const coverThumb =
                              String(ev.imagen_portada || "").trim() ||
                              DEFAULT_INVITACION_THUMB;
                            const rsvpActive = ev.rsvp_habilitado !== false;

                            return (
                              <div
                                key={ev.idevento}
                                onClick={() =>
                                  openEventManager(ev.idevento, "invitation")
                                }
                                className="group relative flex w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[18px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] transition duration-300 hover:-translate-y-1 hover:from-white/75 hover:via-white/60 hover:to-white/48 hover:shadow-[0_20px_42px_rgba(67,56,202,0.18)] sm:rounded-[22px]"
                              >
                                {/* Imagen superior del evento */}
                                <div className="relative h-28 w-full overflow-hidden bg-[#1B254B] sm:h-48 xl:h-52">
                                  <img
                                    src={coverThumb}
                                    alt={`Invitación de ${ev.nombre}`}
                                    loading="lazy"
                                    onError={(e) => {
                                      e.currentTarget.onerror = null;
                                      e.currentTarget.src =
                                        DEFAULT_INVITACION_THUMB;
                                    }}
                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                  />
                                </div>

                                {/* Cuerpo inferior con transparencia acrílica */}
                                <div className="relative -mt-3.5 flex flex-1 flex-col justify-between rounded-t-[14px] border-t border-white/75 bg-white/58 px-2.5 pt-2.5 pb-3 text-left backdrop-blur-xl sm:-mt-4 sm:rounded-t-[18px] sm:px-5 sm:pt-4 sm:pb-5">
                                  {/* Avatar circular superpuesto en el borde derecho */}
                                  <div className="absolute -top-4 right-2.5 h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-[#1B254B] shadow-md sm:-top-6 sm:right-5 sm:h-12 sm:w-12 sm:border-[3px]">
                                    <img
                                      src={coverThumb}
                                      alt={ev.nombre}
                                      onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src =
                                          DEFAULT_INVITACION_THUMB;
                                      }}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>

                                  <div>
                                    <div className="flex items-center gap-1 pr-9 sm:gap-1.5 sm:pr-14">
                                      <span className="truncate text-[9px] font-semibold text-[#4E5A78] sm:text-xs">
                                        {ev.tipo_evento || "Evento"}
                                      </span>
                                      <span
                                        className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2 ${
                                          rsvpActive
                                            ? "bg-[#10B981]"
                                            : "bg-[#EF4444]"
                                        }`}
                                        title={
                                          rsvpActive
                                            ? "Evento Activo"
                                            : "Evento Pausado"
                                        }
                                      />
                                    </div>

                                    <h3 className="mt-1 truncate pr-1 text-[12px] font-extrabold tracking-tight text-[#1B254B] sm:mt-1.5 sm:pr-2 sm:text-[17px]">
                                      {ev.nombre}
                                    </h3>
                                  </div>

                                  <div className="mt-2 flex items-end justify-between gap-1.5 pt-0.5 sm:mt-4 sm:gap-3 sm:pt-1">
                                    <div className="min-w-0 flex-1">
                                      <span className="block truncate text-[8px] font-semibold text-[#5E6B8A] sm:text-[11px]">
                                        Fecha del Evento
                                      </span>
                                      <span className="mt-0.5 block truncate text-[10px] font-extrabold text-[#1B254B] sm:text-[15px]">
                                        {fechaStr || "Por definir"}
                                      </span>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <span className="block truncate text-[8px] font-semibold text-[#5E6B8A] sm:text-[11px]">
                                        Hora / Lugar
                                      </span>
                                      <span className="mt-0.5 block truncate text-[10px] font-extrabold text-[#1B254B] sm:text-[15px]">
                                        {ev.hora_evento || "20:00"} hrs
                                      </span>
                                    </div>

                                    {/* Botón eliminar evento homologado */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDeleteError("");
                                        setEventoToDelete(ev);
                                      }}
                                      title={`Eliminar evento "${ev.nombre}"`}
                                      aria-label={`Eliminar evento ${ev.nombre}`}
                                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-none bg-[#6D28D9] text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)] active:scale-95 sm:h-8 sm:w-8"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              SECCIÓN 2: FLUJO DE CREACIÓN DE EVENTO (WIZARD PASO A PASO)
             ================================================================= */}
          {activeSection === "wizard" && (
            <WizardCrearEvento
              initialDate={wizardInitialDate}
              onCreateEvento={handleCreateEvento}
              onCancel={() => {
                setWizardInitialDate("");
                setActiveSection("inicio");
                navigate("/home?section=eventos");
              }}
            />
          )}

          {/* =================================================================
              SECCIÓN 3: GESTOR DEL EVENTO ACTIVO (/events/[id]/[tab])
             ================================================================= */}
          {activeSection === "gestor" && (
            <GestorEvento
              eventos={eventos}
              selectedEventoId={selectedEventoId}
              draftEvento={draftEvento}
              onDraftSaved={handleDraftSaved}
              onSelectEvento={(newId) => openEventManager(newId, gestorSubTab)}
              activeSubTab={gestorSubTab}
              onChangeSubTab={(newTab) =>
                openEventManager(selectedEventoId, newTab)
              }
              onEventoUpdated={fetchEventos}
              onEventoDuplicated={handleEventoDuplicated}
              onEventoDeleted={handleEventoDeleted}
              onRequestDeleteEvento={(ev) => {
                setDeleteError("");
                setEventoToDelete(ev);
              }}
              onGoToWizard={() => {
                setWizardInitialDate("");
                setActiveSection("wizard");
                navigate("/home?section=crear");
              }}
              mostrarAccesoPaquetes={catalogoSidebarInfo.mostrarEnMenu}
              onOpenCatalogoPaquetes={() => {
                setCatalogoTabRequest("menu");
                setCatalogoTabSyncKey((k) => k + 1);
                setActiveSection("catalogo-paquetes");
                navigate("/home?section=paquetes");
              }}
              memoriesShortcutAction={memoriesShortcutAction}
              onConsumeMemoriesShortcut={() => setMemoriesShortcutAction(null)}
            />
          )}

          {/* =================================================================
              SECCIÓN 4.5: TODO PARA TU EVENTO + CARRITO Y PEDIDOS DEL ORGANIZADOR
             ================================================================= */}
          {activeSection === "catalogo-paquetes" && (
            <CatalogoPaquetesEvento
              eventos={eventos}
              selectedEventoId={selectedEventoId}
              user={user}
              initialTab={catalogoTabRequest}
              tabSyncKey={catalogoTabSyncKey}
              onCountsChange={({
                cartCount,
                activeOrdersCount,
                totalPackages,
              }) => {
                setCatalogoSidebarInfo((prev) => ({
                  ...prev,
                  cartCount,
                  activeOrdersCount,
                  totalPaquetes: totalPackages,
                }));
              }}
            />
          )}
        </main>
      </div>

      {/* =====================================================================
          ICONOS FLOTANTES FIJOS DEL LADO DERECHO (CENTRADOS VERTICALMENTE EN COLUMNA: CÁMARA ARRIBA, REEL ABAJO)
          Solo visibles cuando el usuario entra a la configuración/gestor de un evento desde Mis Eventos
         ===================================================================== */}
      {activeSection === "gestor" && (
        <div className="fixed right-2 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-2 sm:right-3.5 sm:gap-3 lg:right-5">
          {/* Icono 1 (Arriba): Acceso directo a Cámara en Vivo */}
          <button
            type="button"
            onClick={() => handleTriggerMemoriesShortcut("camera")}
            title="Abrir Cámara en Vivo para tomar fotos rápido"
            aria-label="Abrir Cámara en Vivo"
            className="group relative flex aspect-square h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-white p-0.5 shadow-[0_8px_22px_rgba(30,34,53,0.34)] transition duration-200 hover:scale-110 hover:brightness-105 active:scale-95 sm:h-11 sm:w-11 lg:h-12 lg:w-12"
          >
            <img
              src={camaraShortcutIcon}
              alt="Cámara en Vivo"
              draggable={false}
              className="pointer-events-none h-full w-full rounded-full object-contain select-none"
            />
            <span className="pointer-events-none absolute right-full mr-2.5 hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1E2235] px-2.5 py-1 text-[11px] font-bold text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 sm:flex">
              <img
                src={camaraShortcutIcon}
                alt=""
                draggable={false}
                className="h-3.5 w-3.5 rounded-full object-contain"
              />
              <span>Cámara en Vivo</span>
            </span>
          </button>

          {/* Icono 2 (Abajo): Acceso directo a Creación de Reel */}
          <button
            type="button"
            onClick={() => handleTriggerMemoriesShortcut("reel")}
            title="Ir directo a Creación de Reel"
            aria-label="Crear Reel"
            className="group relative flex aspect-square h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-white p-0.5 shadow-[0_8px_22px_rgba(91,33,182,0.36)] transition duration-200 hover:scale-110 hover:brightness-105 active:scale-95 sm:h-11 sm:w-11 lg:h-12 lg:w-12"
          >
            <img
              src={mediaShortcutIcon}
              alt="Crear Reel"
              draggable={false}
              className="pointer-events-none h-[80%] w-[80%] rounded-md object-contain select-none"
            />
            <span className="pointer-events-none absolute right-full mr-2.5 hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1E2235] px-2.5 py-1 text-[11px] font-bold text-white opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100 sm:flex">
              <img
                src={mediaShortcutIcon}
                alt=""
                draggable={false}
                className="h-3.5 w-3.5 rounded-xs object-contain"
              />
              <span>Crear Reel</span>
            </span>
          </button>
        </div>
      )}

      {/* Formulario Flotante de Confirmación para Eliminar Evento (Estilo Acrílico Unificado) */}
      {eventoToDelete && (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B254B]/55 p-4 backdrop-blur-xs"
          onClick={() => !deletingEvento && setEventoToDelete(null)}
        >
          <form
            onSubmit={handleConfirmDeleteFromModal}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-none border border-white/85 bg-gradient-to-br from-[#EEF3FF]/92 via-white/86 to-[#F3E8FF]/88 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_24px_60px_rgba(27,37,75,0.26)] ring-1 ring-inset ring-white/60 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-7"
          >
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/80 bg-[#FDE8E8] text-2xl text-[#D94343] shadow-2xs">
                <Trash2 className="h-6 w-6 shrink-0" />
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-[#1B254B] sm:text-2xl">
                ¿Eliminar este evento?
              </h3>
              <p className="mt-2 text-xs font-medium leading-relaxed text-[#4E5A78] sm:text-sm">
                Estás a punto de eliminar permanentemente el evento{" "}
                <strong className="text-[#1B254B]">
                  &ldquo;{eventoToDelete.nombre}&rdquo;
                </strong>{" "}
                y toda su lista de invitados
                <span className="hidden">, mesas y presupuesto</span>{" "}
                y registros asociados.
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-white/80 bg-white/65 p-3.5 text-xs text-[#4E5A78] backdrop-blur-md sm:mt-5 sm:p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="shrink-0 font-bold text-[#1B254B]">Evento:</span>
                <span className="truncate text-right font-semibold text-[#1B254B]">
                  {eventoToDelete.nombre}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <span className="shrink-0 font-bold text-[#1B254B]">Fecha:</span>
                <span className="truncate text-right">
                  {String(eventoToDelete.fecha_evento || "").slice(0, 10)} •{" "}
                  {eventoToDelete.hora_evento || "20:00"} hrs
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <span className="shrink-0 font-bold text-[#1B254B]">Lugar:</span>
                <span className="truncate text-right">
                  {eventoToDelete.nombre_lugar || eventoToDelete.lugar || "Por definir"}
                </span>
              </div>
            </div>

            {deleteError && (
              <p className="mt-4 rounded-xl bg-[#FDE8E8] px-3.5 py-2.5 text-xs font-bold text-[#D94343]">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:mt-6 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
              <button
                type="button"
                disabled={deletingEvento}
                onClick={() => setEventoToDelete(null)}
                className="w-full cursor-pointer rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] disabled:opacity-60 sm:flex-1"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={deletingEvento}
                className="w-full cursor-pointer rounded-none bg-[#D94343] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B91C1C] hover:shadow-[0_10px_22px_rgba(217,67,67,0.38)] disabled:opacity-60 sm:flex-1"
              >
                {deletingEvento ? "Eliminando..." : "Sí, Eliminar Evento"}
              </button>
            </div>
          </form>
        </div>
        </Portal>
      )}
    </div>
  );
}

export default HomePage;
