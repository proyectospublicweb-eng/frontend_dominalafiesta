import { useEffect, useMemo, useState } from "react";
import { cleanFeedbackMessage } from "../../utils/feedback.js";
import NotificationModal from "../NotificationModal.jsx";
import Portal from "../Portal.jsx";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CakeSlice,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CupSoda,
  Eye,
  ExternalLink,
  Gift,
  Hourglass,
  Layers,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Music,
  Navigation,
  Package,
  PartyPopper,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sofa,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  Users,
  X,
} from "lucide-react";
import catalogosMexico from "../../utils/catalogosMexico.json";
import { useGoogleMapsLocation } from "../../utils/googleMaps.js";
import {
  obtenerCatalogoOrganizadoresRequest,
  registrarVistaPaqueteRequest,
  crearSolicitudPaqueteOrganizadorRequest,
} from "../../api/proveedores.js";

function formatMXN(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  });
}

function formatFechaCorta(rawDate) {
  if (!rawDate) return "—";
  try {
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return String(rawDate).slice(0, 10);
    return d.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(rawDate).slice(0, 10);
  }
}

function normalizarTextoZona(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();
}

function esValorZonaValido(val) {
  const norm = normalizarTextoZona(val);
  return Boolean(norm && norm !== "NINGUNO" && norm !== "TODOS");
}

function paqueteCoincideConZona(paq, zona) {
  if (
    !zona ||
    !esValorZonaValido(zona.estado) ||
    !esValorZonaValido(zona.municipio)
  ) {
    return false;
  }
  if (Boolean(paq.es_cobertura_nacional)) {
    return true;
  }
  const targetEst = normalizarTextoZona(zona.estado);
  const targetMun = normalizarTextoZona(zona.municipio);

  if (Array.isArray(paq.zonas_cobertura) && paq.zonas_cobertura.length > 0) {
    return paq.zonas_cobertura.some(
      (z) =>
        normalizarTextoZona(z?.estado) === targetEst &&
        normalizarTextoZona(z?.municipio) === targetMun
    );
  }

  const fallbackEst = normalizarTextoZona(paq.estado_cobertura);
  const fallbackMun = normalizarTextoZona(paq.municipio_cobertura);
  return fallbackEst === targetEst && fallbackMun === targetMun;
}

/**
 * Anillo circular de progreso idéntico al estilo de las vistas de Proveedores
 */
function MetricRing({ percent = 0, color = "#5246F5", labelText, textColor }) {
  const safePct = Math.max(6, Math.min(100, Number(percent) || 0));
  const size = 50;
  const stroke = 4;
  const radius = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePct / 100) * circumference;

  const angleRad = ((safePct / 100) * 360 - 90) * (Math.PI / 180);
  const dotX = size / 2 + radius * Math.cos(angleRad);
  const dotY = size / 2 + radius * Math.sin(angleRad);

  return (
    <div className="relative flex h-[50px] w-[50px] shrink-0 items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#ECEEFA"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
        style={{
          left: `${dotX}px`,
          top: `${dotY}px`,
          backgroundColor: color,
        }}
      />
      <span
        className="absolute text-[10px] font-extrabold tracking-tight"
        style={{ color: textColor || "#18192B" }}
      >
        {labelText}
      </span>
    </div>
  );
}

const MENU_SERVICIOS_CONFIG = [
  {
    categoria: "Mesas de Dulces y Postres",
    tituloMenu: "Dulces, Postres y Snacks",
    subtitulo:
      "Paquetes de bolsas de dulces mix, mesas de dulces temáticas, pastelería y postres para tus invitados.",
    ejemplos: ["Bolsas de dulces mix", "Mesas de postres", "Snacks y botanas"],
    icon: CakeSlice,
    accentBar: "#FF4D6D",
    iconBg: "bg-[#FFF0F3] text-[#E11D48]",
    badgeBg: "bg-[#FFF0F3] text-[#BE123C]",
  },
  {
    categoria: "Espacios, Quintas y Albercas",
    tituloMenu: "Renta de Lugares y Quintas",
    subtitulo:
      "Quintas con alberca, jardines, terrazas y salones equipados listos para tu celebración.",
    ejemplos: ["Quintas con alberca", "Salones y jardines", "Terrazas privadas"],
    icon: Building2,
    accentBar: "#5246F5",
    iconBg: "bg-[#EEF0FF] text-[#5246F5]",
    badgeBg: "bg-[#EEF0FF] text-[#4338CA]",
  },
  {
    categoria: "Banquetes, Taquizas y Bebidas",
    tituloMenu: "Paquetes de Comida y Bebidas",
    subtitulo:
      "Taquizas, banquetes completos, parrilladas, bocadillos y barras de bebidas para tu evento.",
    ejemplos: ["Taquizas y parrilladas", "Banquetes en tiempos", "Barras de bebidas"],
    icon: UtensilsCrossed,
    accentBar: "#F59E0B",
    iconBg: "bg-[#FEF3C7] text-[#B45309]",
    badgeBg: "bg-[#FEF3C7] text-[#92400E]",
  },
  {
    categoria: "Mobiliario, Carpas e Inflables",
    tituloMenu: "Mobiliario, Carpas e Inflables",
    subtitulo:
      "Renta de mesas, sillas, salas lounge, carpas elegantes, mantelería, brincolines e inflables.",
    ejemplos: ["Mesas y sillas", "Salas lounge y carpas", "Juegos inflables"],
    icon: Sofa,
    accentBar: "#16C784",
    iconBg: "bg-[#E8FBF3] text-[#0F9D65]",
    badgeBg: "bg-[#DCFCE7] text-[#15803D]",
  },
  {
    categoria: "Utilería, Vasos y Artículos de Fiesta",
    tituloMenu: "Utilería, Vasos y Recuerdos",
    subtitulo:
      "Vasos personalizados, termos, kits de batucada, souvenirs y artículos de animación.",
    ejemplos: ["Vasos y termos", "Kits de fiesta", "Recuerdos para invitados"],
    icon: CupSoda,
    accentBar: "#06B6D4",
    iconBg: "bg-[#ECFEFF] text-[#0E7490]",
    badgeBg: "bg-[#CFFAFE] text-[#155E75]",
  },
  {
    categoria: "DJ, Audio, Foto y Animación",
    tituloMenu: "DJ, Audio, Foto y Animación",
    subtitulo:
      "Sonido e iluminación profesional, DJ en vivo, cabina 360°, fotografía, video y shows.",
    ejemplos: ["DJ e iluminación", "Foto y cabina 360°", "Shows y animación"],
    icon: Music,
    accentBar: "#8B5CF6",
    iconBg: "bg-[#F3E8FF] text-[#6D28D9]",
    badgeBg: "bg-[#F3E8FF] text-[#6D28D9]",
  },
  {
    categoria: "Decoración, Globos y Flores",
    tituloMenu: "Decoración, Globos y Flores",
    subtitulo:
      "Arcos orgánicos de globos, sets fotográficos, centros de mesa y ambientación floral.",
    ejemplos: ["Arcos de globos", "Backdrops para fotos", "Arreglos florales"],
    icon: PartyPopper,
    accentBar: "#EC4899",
    iconBg: "bg-[#FCE7F3] text-[#BE185D]",
    badgeBg: "bg-[#FCE7F3] text-[#9D174D]",
  },
  {
    categoria: "Paquetes Integrales Todo en Uno",
    tituloMenu: "Combos Integrales Todo en Uno",
    subtitulo:
      "Paquetes completos coordinados por Recuerdalo.com.mx que combinan múltiples servicios listos para tu fiesta.",
    ejemplos: ["Combos Oficiales", "Fiesta llave en mano", "Ahorro integral"],
    icon: Gift,
    accentBar: "#6D28D9",
    iconBg: "bg-[#EEF0FF] text-[#5335FF]",
    badgeBg: "bg-[#E0E7FF] text-[#3730A3]",
  },
];

function getCartStorageKey(userId) {
  return `recuerdalo_organizer_cart_${userId || "guest"}`;
}

export default function CatalogoPaquetesEvento({
  eventos = [],
  selectedEventoId = null,
  user = null,
  initialTab = "menu",
  tabSyncKey = 0,
  onCountsChange,
}) {
  const [loading, setLoading] = useState(true);
  const [habilitado, setHabilitado] = useState(true);
  const [isAdminPreview, setIsAdminPreview] = useState(false);
  const [paquetes, setPaquetes] = useState([]);
  const [misSolicitudes, setMisSolicitudes] = useState([]);
  const [categoriasBackend, setCategoriasBackend] = useState([]);

  // Pestañas estilo carpeta curva (idénticas a Proveedores):
  // "menu" | "carrito" | "en-pedido" | "realizadas"
  const [activeFolderTab, setActiveFolderTab] = useState(initialTab || "menu");

  // Dentro de "menu": null = Vista Menú de Categorías; string = Vista Opciones de esa Categoría ("__ALL__" = todas)
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState(null);

  // Carrito de compras persistente por organizador
  const [cartItems, setCartItems] = useState(() => {
    try {
      const raw = localStorage.getItem(getCartStorageKey(user?.id));
      const parsed = JSON.parse(raw || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Selector superior obligatorio en Menú de Servicios:
  // "" = sin seleccionar (categorías bloqueadas), "__NONE__" = Ningún Evento, "<id>" = evento del usuario
  const [eventoActivoId, setEventoActivoId] = useState("");
  const [zonaManual, setZonaManual] = useState({ estado: "", municipio: "" });
  const [modalZonaOpen, setModalZonaOpen] = useState(false);
  const [zonaDraft, setZonaDraft] = useState({ estado: "", municipio: "" });
  const [zonaModalError, setZonaModalError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [cantidadesRapidas, setCantidadesRapidas] = useState({});

  // Modal de detalle de un paquete
  const [detallePaquete, setDetallePaquete] = useState(null);
  const [fotoActivaIdx, setFotoActivaIdx] = useState(0);

  // Formulario flotante de pedido (individual o carrito completo)
  // checkoutMode: null | { type: "single", item: paq, cantidad: number } | { type: "cart" }
  const [checkoutModal, setCheckoutModal] = useState(null);
  const [enviandoPedido, setEnviandoPedido] = useState(false);
  const [resultadoPedido, setResultadoPedido] = useState(null);

  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [pedidoForm, setPedidoForm] = useState({
    idevento: "",
    nombre_contacto: "",
    telefono_organizador: "",
    direccion_entrega: "",
    ubicacion_mapa: "",
    evento_nombre: "",
    tipo_evento: "",
    fecha_evento: "",
    invitados_estimados: "",
    estado_evento: "Ningúno",
    municipio_evento: "Ningúno",
    mensaje_organizador: "",
  });

  useEffect(() => {
    if (initialTab) {
      setActiveFolderTab(initialTab);
    }
  }, [initialTab, tabSyncKey]);

  // Recargar carrito si cambia el usuario autenticado
  useEffect(() => {
    try {
      const raw = localStorage.getItem(getCartStorageKey(user?.id));
      const parsed = JSON.parse(raw || "[]");
      setCartItems(Array.isArray(parsed) ? parsed : []);
    } catch {
      setCartItems([]);
    }
  }, [user?.id]);

  // Persistir carrito en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        getCartStorageKey(user?.id),
        JSON.stringify(cartItems)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [cartItems, user?.id]);

  const showToast = (msg, isErr = false) => {
    if (isErr) {
      setNotice("");
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 5000);
    } else {
      setErrorMsg("");
      setNotice(msg);
      setTimeout(() => setNotice(""), 4500);
    }
  };

  const cargarCatalogo = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const { data } = await obtenerCatalogoOrganizadoresRequest();
      setHabilitado(Boolean(data?.habilitado));
      setIsAdminPreview(Boolean(data?.isAdminPreview));
      const paqList = Array.isArray(data?.paquetes) ? data.paquetes : [];
      const solList = Array.isArray(data?.misSolicitudes)
        ? data.misSolicitudes
        : [];
      setPaquetes(paqList);
      setMisSolicitudes(solList);
      if (Array.isArray(data?.categoriasDisponibles)) {
        setCategoriasBackend(data.categoriasDisponibles);
      }
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "No se pudo cargar el catálogo de servicios de Recuerdalo.com.mx.",
        true
      );
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    cargarCatalogo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const eventoSeleccionado = useMemo(() => {
    if (!eventoActivoId || eventoActivoId === "__NONE__") return null;
    return (
      eventos.find((e) => String(e.idevento) === String(eventoActivoId)) || null
    );
  }, [eventos, eventoActivoId]);

  const zonaActiva = useMemo(() => {
    if (!eventoActivoId) return null;
    if (eventoActivoId === "__NONE__") {
      return esValorZonaValido(zonaManual.estado) &&
        esValorZonaValido(zonaManual.municipio)
        ? { estado: zonaManual.estado, municipio: zonaManual.municipio }
        : null;
    }
    if (
      eventoSeleccionado &&
      esValorZonaValido(eventoSeleccionado.estado_evento) &&
      esValorZonaValido(eventoSeleccionado.municipio)
    ) {
      return {
        estado: eventoSeleccionado.estado_evento,
        municipio: eventoSeleccionado.municipio,
      };
    }
    return esValorZonaValido(zonaManual.estado) &&
      esValorZonaValido(zonaManual.municipio)
      ? { estado: zonaManual.estado, municipio: zonaManual.municipio }
      : null;
  }, [eventoActivoId, eventoSeleccionado, zonaManual]);

  const hasEventoSelection = Boolean(eventoActivoId && zonaActiva);

  const estadosLista = useMemo(
    () =>
      Array.isArray(catalogosMexico?.estados) ? catalogosMexico.estados : [],
    []
  );

  const municipiosZonaDraft = useMemo(() => {
    if (!zonaDraft.estado) return [];
    const list = catalogosMexico?.municipiosPorEstado?.[zonaDraft.estado];
    return Array.isArray(list) ? list : [];
  }, [zonaDraft.estado]);

  const municipiosPedidoForm = useMemo(() => {
    if (!esValorZonaValido(pedidoForm.estado_evento)) return [];
    const list =
      catalogosMexico?.municipiosPorEstado?.[pedidoForm.estado_evento];
    return Array.isArray(list) ? list : [];
  }, [pedidoForm.estado_evento]);

  const handleCambiarSeleccionEvento = (val) => {
    setZonaModalError("");
    if (!val) {
      setEventoActivoId("");
      setZonaManual({ estado: "", municipio: "" });
      setCategoriaSeleccionada(null);
      setModalZonaOpen(false);
      return;
    }
    if (val === "__NONE__") {
      setEventoActivoId("__NONE__");
      setZonaManual({ estado: "", municipio: "" });
      setZonaDraft({ estado: "", municipio: "" });
      setCategoriaSeleccionada(null);
      setModalZonaOpen(true);
      return;
    }
    const ev = eventos.find((e) => String(e.idevento) === String(val));
    setEventoActivoId(val);
    if (
      ev &&
      esValorZonaValido(ev.estado_evento) &&
      esValorZonaValido(ev.municipio)
    ) {
      setZonaManual({ estado: "", municipio: "" });
      setModalZonaOpen(false);
    } else {
      const estPrefill =
        ev && esValorZonaValido(ev.estado_evento) ? ev.estado_evento : "";
      setZonaManual({ estado: "", municipio: "" });
      setZonaDraft({ estado: estPrefill, municipio: "" });
      setCategoriaSeleccionada(null);
      setModalZonaOpen(true);
    }
  };

  const abrirModalCambiarZonaManual = () => {
    setZonaModalError("");
    setZonaDraft({
      estado: zonaActiva?.estado || "",
      municipio: zonaActiva?.municipio || "",
    });
    setModalZonaOpen(true);
  };

  const handleConfirmarZonaModal = (e) => {
    e.preventDefault();
    if (
      !esValorZonaValido(zonaDraft.estado) ||
      !esValorZonaValido(zonaDraft.municipio)
    ) {
      setZonaModalError(
        "Selecciona obligatoriamente el Estado y el Municipio para ver los servicios disponibles en tu zona."
      );
      return;
    }
    setZonaManual({
      estado: zonaDraft.estado,
      municipio: zonaDraft.municipio,
    });
    setZonaModalError("");
    setModalZonaOpen(false);
  };

  const handleCerrarZonaModal = () => {
    setZonaModalError("");
    setModalZonaOpen(false);
    // Si aún no había zona válida completada, regresamos el select a sin selección
    // para que las categorías sigan bloqueadas y pueda volver a elegir "Ningún Evento"
    if (!zonaActiva) {
      setEventoActivoId("");
      setCategoriaSeleccionada(null);
    }
  };

  // Paquetes filtrados estrictamente a la misma zona (Estado + Municipio) de la sucursal del proveedor
  const paquetesZonaActiva = useMemo(() => {
    if (!zonaActiva) return [];
    return paquetes.filter((p) => paqueteCoincideConZona(p, zonaActiva));
  }, [paquetes, zonaActiva]);

  // Clasificación de pedidos del organizador
  const pedidosEnProceso = useMemo(
    () =>
      misSolicitudes.filter(
        (s) =>
          s.estatus_solicitud === "Nueva" ||
          s.estatus_solicitud === "En seguimiento"
      ),
    [misSolicitudes]
  );

  const comprasRealizadas = useMemo(
    () =>
      misSolicitudes.filter((s) => s.estatus_solicitud === "Venta cerrada"),
    [misSolicitudes]
  );

  const pedidosDescartados = useMemo(
    () => misSolicitudes.filter((s) => s.estatus_solicitud === "Descartada"),
    [misSolicitudes]
  );

  const totalUnidadesCarrito = useMemo(
    () =>
      cartItems.reduce(
        (acc, it) => acc + Math.max(1, Number(it.cantidad) || 1),
        0
      ),
    [cartItems]
  );

  const totalMontoCarrito = useMemo(
    () =>
      cartItems.reduce(
        (acc, it) =>
          acc +
          (Number(it.precio_publico_final) || 0) *
            Math.max(1, Number(it.cantidad) || 1),
        0
      ),
    [cartItems]
  );

  // Notificar conteos al Dashboard padre (para badges del menú izquierdo)
  useEffect(() => {
    if (typeof onCountsChange === "function") {
      onCountsChange({
        cartCount: totalUnidadesCarrito,
        activeOrdersCount: pedidosEnProceso.length,
        completedOrdersCount: comprasRealizadas.length,
        totalPackages: paquetes.length,
      });
    }
  }, [
    totalUnidadesCarrito,
    pedidosEnProceso.length,
    comprasRealizadas.length,
    paquetes.length,
    onCountsChange,
  ]);

  // Tarjetas del Menú de Servicios (conteo exclusivo de la zona activa del organizador)
  const tarjetasMenuServicios = useMemo(() => {
    const baseList = MENU_SERVICIOS_CONFIG.map((cfg) => {
      const count = paquetesZonaActiva.filter(
        (p) => p.categoria === cfg.categoria
      ).length;
      return { ...cfg, totalOpciones: count };
    });

    const knownSet = new Set(MENU_SERVICIOS_CONFIG.map((c) => c.categoria));
    const extras = categoriasBackend
      .filter((c) => c && !knownSet.has(c))
      .map((cat) => ({
        categoria: cat,
        tituloMenu: cat,
        subtitulo: `Opciones disponibles y coordinadas directamente por Recuerdalo.com.mx para tu celebración.`,
        ejemplos: ["Servicio verificado", "Atención integral"],
        icon: Sparkles,
        accentBar: "#5246F5",
        iconBg: "bg-[#EEF0FF] text-[#5246F5]",
        badgeBg: "bg-[#EEF0FF] text-[#4338CA]",
        totalOpciones: paquetesZonaActiva.filter((p) => p.categoria === cat)
          .length,
      }));

    return [...baseList, ...extras];
  }, [paquetesZonaActiva, categoriasBackend]);

  const metaCategoriaActiva = useMemo(() => {
    if (!categoriaSeleccionada || categoriaSeleccionada === "__ALL__") {
      return {
        tituloMenu: "Todos los Servicios y Paquetes para tu Evento",
        subtitulo:
          "Explora todas las opciones disponibles en Recuerdalo.com.mx listas para agregar a tu carrito o pedir al instante.",
      };
    }
    return (
      tarjetasMenuServicios.find(
        (c) => c.categoria === categoriaSeleccionada
      ) || {
        tituloMenu: categoriaSeleccionada,
        subtitulo:
          "Selecciona el paquete ideal para tu evento y realiza tu pedido con garantía Recuerdalo.com.mx.",
      }
    );
  }, [categoriaSeleccionada, tarjetasMenuServicios]);

  // Paquetes filtrados dentro de la Vista 2 (únicamente los disponibles en la zona activa del organizador)
  const paquetesCategoriaFiltrados = useMemo(() => {
    return paquetesZonaActiva
      .filter((p) => {
        if (
          categoriaSeleccionada &&
          categoriaSeleccionada !== "__ALL__" &&
          p.categoria !== categoriaSeleccionada
        ) {
          return false;
        }

        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          String(p.titulo || "").toLowerCase().includes(q) ||
          String(p.categoria || "").toLowerCase().includes(q) ||
          String(p.incluye || "").toLowerCase().includes(q) ||
          String(p.descripcion || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.es_combo_oficial) !== Boolean(b.es_combo_oficial)) {
          return a.es_combo_oficial ? -1 : 1;
        }
        return (Number(b.idpaquete) || 0) - (Number(a.idpaquete) || 0);
      });
  }, [paquetesZonaActiva, categoriaSeleccionada, searchQuery]);

  const getCantidadCard = (idpaquete) =>
    Math.max(1, Number(cantidadesRapidas[idpaquete]) || 1);

  const cambiarCantidadCard = (idpaquete, delta) => {
    setCantidadesRapidas((prev) => {
      const actual = Math.max(1, Number(prev[idpaquete]) || 1);
      return {
        ...prev,
        [idpaquete]: Math.max(1, Math.min(200, actual + delta)),
      };
    });
  };

  const agregarAlCarrito = (paq, cantidadAgregar = 1) => {
    const cant = Math.max(1, Math.round(Number(cantidadAgregar) || 1));
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (x) => Number(x.idpaquete) === Number(paq.idpaquete)
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          titulo: paq.titulo,
          categoria: paq.categoria,
          folio_paquete: paq.folio_paquete,
          precio_publico_final: Number(paq.precio_publico_final) || 0,
          foto: Array.isArray(paq.fotos) && paq.fotos[0] ? paq.fotos[0] : "",
          cantidad: Math.min(500, (Number(copy[idx].cantidad) || 1) + cant),
        };
        return copy;
      }
      return [
        ...prev,
        {
          idpaquete: paq.idpaquete,
          folio_paquete: paq.folio_paquete,
          titulo: paq.titulo,
          categoria: paq.categoria,
          precio_publico_final: Number(paq.precio_publico_final) || 0,
          foto: Array.isArray(paq.fotos) && paq.fotos[0] ? paq.fotos[0] : "",
          cantidad: cant,
        },
      ];
    });
    showToast(`🛒 "${paq.titulo}" (${cant}x) agregado a tu carrito.`);
  };

  const actualizarCantidadCarrito = (idpaquete, nuevaCant) => {
    const cant = Math.round(Number(nuevaCant) || 0);
    if (cant <= 0) {
      setCartItems((prev) =>
        prev.filter((x) => Number(x.idpaquete) !== Number(idpaquete))
      );
      return;
    }
    setCartItems((prev) =>
      prev.map((x) =>
        Number(x.idpaquete) === Number(idpaquete)
          ? { ...x, cantidad: Math.min(500, cant) }
          : x
      )
    );
  };

  const eliminarDelCarrito = (idpaquete) => {
    setCartItems((prev) =>
      prev.filter((x) => Number(x.idpaquete) !== Number(idpaquete))
    );
  };

  const inicializarFormularioPedido = (evRef) => {
    const ev = evRef || eventoSeleccionado;
    const estInicial =
      ev?.estado_evento && esValorZonaValido(ev.estado_evento)
        ? ev.estado_evento
        : zonaActiva?.estado || "Ningúno";
    const munInicial =
      ev?.municipio && esValorZonaValido(ev.municipio)
        ? ev.municipio
        : zonaActiva?.municipio || "Ningúno";
    const linkMapaEvento = /^https?:\/\//i.test(
      String(ev?.direccion || "").trim()
    )
      ? String(ev.direccion).trim()
      : "";
    setPedidoForm({
      idevento: ev?.idevento ? String(ev.idevento) : "",
      nombre_contacto: user?.username || "",
      telefono_organizador: "",
      direccion_entrega: ev?.lugar || "",
      ubicacion_mapa: linkMapaEvento,
      evento_nombre: ev?.nombre || "",
      tipo_evento: ev?.tipo_evento || "Celebración",
      fecha_evento: ev?.fecha_evento
        ? String(ev.fecha_evento).slice(0, 10)
        : "",
      invitados_estimados: ev?.capacidad ? String(ev.capacidad) : "",
      estado_evento: estInicial,
      municipio_evento: munInicial,
      mensaje_organizador: "",
    });
  };

  const abrirPedidoDirecto = (paq, cantidadInicial = 1) => {
    setResultadoPedido(null);
    inicializarFormularioPedido(eventoSeleccionado);
    setCheckoutModal({
      type: "single",
      item: paq,
      cantidad: Math.max(1, Math.round(Number(cantidadInicial) || 1)),
    });
  };

  const abrirPedidoDesdeCarrito = () => {
    if (cartItems.length === 0) return;
    setResultadoPedido(null);
    inicializarFormularioPedido(eventoSeleccionado);
    setCheckoutModal({
      type: "cart",
    });
  };

  const handleSeleccionarEventoEnModal = (nuevoIdEv) => {
    const ev = eventos.find((e) => String(e.idevento) === String(nuevoIdEv));
    const linkMapaEvento = /^https?:\/\//i.test(
      String(ev?.direccion || "").trim()
    )
      ? String(ev.direccion).trim()
      : "";
    setPedidoForm((prev) => ({
      ...prev,
      idevento: nuevoIdEv,
      evento_nombre: ev?.nombre || prev.evento_nombre,
      tipo_evento: ev?.tipo_evento || prev.tipo_evento,
      fecha_evento: ev?.fecha_evento
        ? String(ev.fecha_evento).slice(0, 10)
        : prev.fecha_evento,
      invitados_estimados: ev?.capacidad
        ? String(ev.capacidad)
        : prev.invitados_estimados,
      direccion_entrega: ev?.lugar || prev.direccion_entrega,
      ubicacion_mapa: linkMapaEvento || prev.ubicacion_mapa,
      estado_evento: ev?.estado_evento || prev.estado_evento,
      municipio_evento: ev?.municipio || prev.municipio_evento,
    }));
  };

  const abrirDetallePaquete = (paq) => {
    setDetallePaquete(paq);
    setFotoActivaIdx(0);
    registrarVistaPaqueteRequest(paq.idpaquete).catch(() => {});
  };

  const itemsEnCheckout = useMemo(() => {
    if (!checkoutModal) return [];
    if (checkoutModal.type === "cart") {
      return cartItems;
    }
    const p = checkoutModal.item;
    return p
      ? [
          {
            idpaquete: p.idpaquete,
            folio_paquete: p.folio_paquete,
            titulo: p.titulo,
            categoria: p.categoria,
            precio_publico_final: Number(p.precio_publico_final) || 0,
            cantidad: Math.max(1, Number(checkoutModal.cantidad) || 1),
          },
        ]
      : [];
  }, [checkoutModal, cartItems]);

  const totalCheckoutMXN = useMemo(
    () =>
      itemsEnCheckout.reduce(
        (acc, it) =>
          acc +
          (Number(it.precio_publico_final) || 0) *
            Math.max(1, Number(it.cantidad) || 1),
        0
      ),
    [itemsEnCheckout]
  );

  const checkoutMapLocation = useGoogleMapsLocation(
    pedidoForm.evento_nombre,
    String(pedidoForm.ubicacion_mapa || "").trim() ||
      String(pedidoForm.direccion_entrega || "").trim()
  );

  const handleUsarGpsCheckout = () => {
    if (!navigator.geolocation) {
      showToast("Tu navegador no soporta geolocalización.", true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(
          6
        )},${pos.coords.longitude.toFixed(6)}`;
        setPedidoForm((p) => ({
          ...p,
          ubicacion_mapa: `https://www.google.com/maps?q=${coords}`,
        }));
        showToast("✓ Link generado con tu GPS.");
      },
      () => {
        showToast(
          "No se pudo obtener el GPS. Busca tu dirección en Google Maps y pega el enlace.",
          true
        );
      }
    );
  };

  const handleConfirmarPedidoFlotante = async (e) => {
    e.preventDefault();
    if (itemsEnCheckout.length === 0) return;
    try {
      setEnviandoPedido(true);
      setErrorMsg("");
      const payload = {
        items: itemsEnCheckout.map((it) => ({
          idpaquete: it.idpaquete,
          cantidad: Math.max(1, Number(it.cantidad) || 1),
        })),
        idevento: pedidoForm.idevento ? Number(pedidoForm.idevento) : null,
        nombre_contacto: pedidoForm.nombre_contacto,
        telefono_organizador: pedidoForm.telefono_organizador,
        direccion_entrega: pedidoForm.direccion_entrega,
        ubicacion_mapa: pedidoForm.ubicacion_mapa,
        evento_nombre: pedidoForm.evento_nombre,
        tipo_evento: pedidoForm.tipo_evento,
        fecha_evento: pedidoForm.fecha_evento,
        invitados_estimados: Number(pedidoForm.invitados_estimados) || 0,
        estado_evento: pedidoForm.estado_evento || "Ningúno",
        municipio_evento: pedidoForm.municipio_evento || "Ningúno",
        mensaje_organizador: pedidoForm.mensaje_organizador,
      };

      const { data } = await crearSolicitudPaqueteOrganizadorRequest(payload);
      if (checkoutModal?.type === "cart") {
        setCartItems([]);
      }
      setResultadoPedido(data);
      showToast(`✓ ${data?.message || "Pedido registrado en Recuerdalo.com.mx"}`);
      await cargarCatalogo(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "No se pudo procesar tu pedido.",
        true
      );
    } finally {
      setEnviandoPedido(false);
    }
  };

  // Métricas resumidas para las tarjetas estilo Proveedores
  const inversionEnPedidoMXN = useMemo(
    () =>
      pedidosEnProceso.reduce(
        (acc, s) => acc + (Number(s.precio_publico_cotizado) || 0),
        0
      ),
    [pedidosEnProceso]
  );

  const inversionRealizadaMXN = useMemo(
    () =>
      comprasRealizadas.reduce(
        (acc, s) => acc + (Number(s.precio_publico_cotizado) || 0),
        0
      ),
    [comprasRealizadas]
  );

  const TABS_MARKETPLACE = [
    {
      id: "menu",
      label: "Menú de Servicios",
      mobileLabel: "Servicios",
      inactiveBg: "#DCE5F2",
      zIndexBase: "z-10",
    },
    {
      id: "carrito",
      label: `Mi Carrito (${totalUnidadesCarrito})`,
      mobileLabel: `Carrito (${totalUnidadesCarrito})`,
      hasAlert: totalUnidadesCarrito > 0,
      inactiveBg: "#CBD7EB",
      zIndexBase: "z-[9]",
    },
    {
      id: "en-pedido",
      label: `En Pedido (${pedidosEnProceso.length})`,
      mobileLabel: `Pedidos (${pedidosEnProceso.length})`,
      inactiveBg: "#C1CEE6",
      zIndexBase: "z-[8]",
    },
    {
      id: "realizadas",
      label: `Compras Realizadas (${comprasRealizadas.length})`,
      mobileLabel: `Realizadas (${comprasRealizadas.length})`,
      inactiveBg: "#B6C5E0",
      zIndexBase: "z-[7]",
    },
  ];

  if (loading) {
    return (
      <div className="rounded-[28px] border border-white/95 bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-10 text-center shadow-[0_20px_50px_rgba(122,140,192,0.22)]">
        <p className="inline-flex items-center justify-center gap-2.5 text-sm font-extrabold text-[#1B254B]">
          <Hourglass className="h-4 w-4 shrink-0 animate-pulse text-[#6D28D9]" />
          <span>Cargando Todo para tu Evento por Recuerdalo.com.mx...</span>
        </p>
      </div>
    );
  }

  if (!habilitado && !isAdminPreview) {
    return (
      <div className="rounded-[28px] border border-white/95 bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-10 text-center shadow-[0_20px_50px_rgba(122,140,192,0.22)]">
        <div className="mx-auto max-w-lg rounded-[24px] border-[7px] border-transparent bg-white/60 p-8 backdrop-blur-2xl">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#6D28D9]" />
          <h3 className="mt-3 text-lg font-extrabold text-[#1B254B]">
            Catálogo en Actualización
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs font-medium text-[#6E7891]">
            Estamos actualizando los paquetes y servicios disponibles en
            Recuerdalo.com.mx para tu celebración. Vuelve en unos minutos.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-5 text-[#18192B]">
      {/* NOTIFICACIONES EMERGENTES */}
      <NotificationModal
        open={Boolean(notice)}
        type="success"
        message={cleanFeedbackMessage(notice)}
        onClose={() => setNotice("")}
      />
      <NotificationModal
        open={Boolean(errorMsg)}
        type="error"
        message={cleanFeedbackMessage(errorMsg)}
        onClose={() => setErrorMsg("")}
      />

      {isAdminPreview && (
        <div className="flex flex-col justify-between gap-2 rounded-none border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-amber-600" />
            <span>
              <strong>Modo Vista Previa SuperAdmin:</strong> El interruptor de
              visibilidad está apagado en Configuración Global; actívalo para que
              todos los organizadores vean los paquetes.
            </span>
          </div>
        </div>
      )}

      {/* CABECERA CON PALETA Y ESTILO DEL HOME DEL ORGANIZADOR */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FF] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Garantía y Coordinación Directa • Recuerdalo.com.mx</span>
            </span>
          </div>
          <h2 className="mt-1.5 truncate text-lg font-extrabold tracking-tight text-[#1B254B] sm:text-2xl">
            Todo para tu Evento
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#8F9BBA]">
            Elige una categoría del menú, arma tu carrito o solicita paquetes de
            dulces, lugares, comida y mobiliario directamente con Recuerdalo.com.mx.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 self-start sm:w-auto sm:gap-2.5 sm:self-center">
          <button
            type="button"
            onClick={() => cargarCatalogo()}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFolderTab("carrito")}
            className="inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] sm:flex-initial"
          >
            <ShoppingCart className="h-4 w-4 shrink-0" />
            <span className="truncate">
              Mi Carrito ({totalUnidadesCarrito})
              {totalUnidadesCarrito > 0
                ? ` • ${formatMXN(totalMontoCarrito)}`
                : ""}
            </span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          PESTAÑAS CURVAS TIPO CARPETA + CONTENEDOR GENERAL BLANCO
          (Mismo diseño aplicado en las vistas de Proveedores)
         ===================================================================== */}
      <div>
        <div className="flex flex-nowrap items-end gap-0">
          {TABS_MARKETPLACE.map((tab, idx) => {
            const isTabActive = activeFolderTab === tab.id;
            const fillHex = isTabActive ? "#D6E4FF" : tab.inactiveBg;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFolderTab(tab.id)}
                style={{ backgroundColor: fillHex }}
                className={`group relative min-w-0 flex-1 cursor-pointer rounded-t-[14px] rounded-b-none px-2 py-2.5 text-center text-[9.5px] tracking-tight transition sm:flex-initial sm:rounded-t-[18px] sm:px-5 sm:py-3 sm:text-xs md:px-6 md:py-3.5 md:text-[13px] lg:px-8 ${
                  idx > 0 ? "-ml-1.5 sm:-ml-2" : ""
                } ${
                  isTabActive
                    ? "z-20 -mb-px font-extrabold text-[#1B254B] shadow-[0_-4px_12px_rgba(30,42,70,0.04)]"
                    : `${tab.zIndexBase} font-medium text-[#55617C] hover:text-[#1B254B]`
                }`}
              >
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

                <span className="inline-flex max-w-full items-center gap-1.5 truncate">
                  <span className="truncate sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden truncate sm:inline">{tab.label}</span>
                  {tab.hasAlert && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF4D6D]" />
                  )}
                </span>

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

        {/* CONTENEDOR GENERAL UNIFICADO PARA TODAS LAS VISTAS DE "TODO PARA TU EVENTO" */}
        <div
          className={`relative overflow-hidden rounded-b-[28px] rounded-tr-[28px] border border-white/95 bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-4 text-[#1B254B] shadow-[0_20px_50px_rgba(122,140,192,0.22)] sm:p-6 lg:p-7 ${
            activeFolderTab === "menu"
              ? "rounded-tl-none"
              : "rounded-tl-[16px] sm:rounded-tl-[20px]"
          }`}
        >
          {/* Ondas y esferas de color azul/lavanda detrás del contenedor para reflejarse en la transparencia acrílica */}
          <div className="pointer-events-none absolute -top-16 left-12 h-72 w-96 rounded-full bg-[#60A5FA]/42 blur-3xl" />
          <div className="pointer-events-none absolute top-36 right-10 h-80 w-96 rounded-full bg-[#A855F7]/34 blur-3xl" />
          <div className="pointer-events-none absolute top-1/2 left-1/3 h-72 w-80 -translate-y-1/2 rounded-full bg-[#818CF8]/38 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-16 h-64 w-80 rounded-full bg-[#38BDF8]/36 blur-3xl" />
          <div className="pointer-events-none absolute right-1/4 bottom-6 h-64 w-72 rounded-full bg-[#C084FC]/36 blur-3xl" />

          {/* =================================================================
              PESTAÑA 1: MENÚ VISUAL DE CATEGORÍAS -> VISTA DE OPCIONES
              (Con efecto de transparencia Acrílica clara estilo referencia en las tarjetas)
             ================================================================= */}
          {activeFolderTab === "menu" && (
            <div className="relative z-10">
              <div>
                {categoriaSeleccionada === null ? (
                  /* ---------------- PASO 1: VISTA TIPO MENÚ DE SERVICIOS ---------------- */
                  <div>
                    {/* Barra Superior Obligatoria "Mis Eventos:" con transparencia acrílica */}
                    <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_12px_30px_rgba(104,124,184,0.14)] backdrop-blur-2xl backdrop-saturate-[1.8] sm:p-5 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                        <div className="relative shrink-0">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-full ${
                              hasEventoSelection
                                ? "bg-[#DDF7EC] text-[#17875D]"
                                : "bg-[#EEF3FF] text-[#1652F0]"
                            }`}
                          >
                            {hasEventoSelection ? (
                              <CheckCircle2 className="h-5 w-5 shrink-0" />
                            ) : (
                              <Lock className="h-5 w-5 shrink-0" />
                            )}
                          </div>
                          {hasEventoSelection && (
                            <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#10B981] ring-2 ring-white" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#1B254B] sm:text-sm">
                            {hasEventoSelection
                              ? eventoActivoId === "__NONE__"
                                ? "Opción seleccionada: Ningún Evento"
                                : `Evento seleccionado: ${
                                    eventoSeleccionado?.nombre || "Mi Evento"
                                  }`
                              : "Selecciona una opción en «Mis Eventos:» para desbloquear las categorías"}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-[#8F9BBA]">
                            {hasEventoSelection
                              ? `Mostrando productos y servicios disponibles en tu zona: ${zonaActiva.municipio}, ${zonaActiva.estado}.`
                              : "Las categorías permanecerán bloqueadas hasta elegir uno de tus eventos o «Ningún Evento» y definir Estado y Municipio."}
                          </p>
                          {hasEventoSelection && zonaActiva && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#DDF7EC] px-3 py-1 text-[11px] font-bold text-[#17875D]">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                  Zona activa: {zonaActiva.municipio},{" "}
                                  {zonaActiva.estado}
                                </span>
                              </span>
                              {(eventoActivoId === "__NONE__" ||
                                !esValorZonaValido(
                                  eventoSeleccionado?.estado_evento
                                ) ||
                                !esValorZonaValido(
                                  eventoSeleccionado?.municipio
                                )) && (
                                <button
                                  type="button"
                                  onClick={abrirModalCambiarZonaManual}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-3 py-1.5 text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)] active:translate-y-0 active:scale-[0.98]"
                                >
                                  Cambiar Estado / Municipio
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex w-full flex-col gap-1.5 border-t border-[#EDF1F9] pt-3 lg:w-auto lg:min-w-[320px] lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                        <label
                          htmlFor="select-mis-eventos-menu"
                          className="text-[11px] font-extrabold uppercase tracking-wider text-[#8F9BBA]"
                        >
                          Mis Eventos:
                        </label>
                        <select
                          id="select-mis-eventos-menu"
                          value={eventoActivoId}
                          onChange={(e) =>
                            handleCambiarSeleccionEvento(e.target.value)
                          }
                          className="w-full cursor-pointer rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 text-xs font-bold text-[#1B254B] outline-none transition hover:bg-[#E9EFFD] focus:border-[#1652F0] focus:bg-white"
                        >
                          <option value="">— Selecciona una opción —</option>
                          <option value="__NONE__">Ningún Evento</option>
                          {eventos.map((ev) => (
                            <option
                              key={ev.idevento}
                              value={String(ev.idevento)}
                            >
                              {ev.nombre}
                              {ev.fecha_evento
                                ? ` (${String(ev.fecha_evento).slice(0, 10)})`
                                : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Encabezado de Sección + Botón Cápsula Azul Rey (#1652F0) */}
                    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white bg-white text-[#1652F0] shadow-[0_8px_20px_rgba(140,156,194,0.12)]">
                          <Layers className="h-5 w-5 stroke-[2.2]" />
                        </div>
                        <div>
                          <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#8F9BBA]">
                            MENÚ DE CATEGORÍAS • RECUERDALO.COM.MX
                          </span>
                          <h3 className="text-sm font-extrabold tracking-tight text-[#1B254B] sm:text-lg">
                            ¿Qué necesitas contratar o rentar para tu evento?
                          </h3>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!hasEventoSelection}
                        onClick={() => {
                          if (!hasEventoSelection) return;
                          setSearchQuery("");
                          setCategoriaSeleccionada("__ALL__");
                        }}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-none px-5 py-2.5 text-xs font-semibold text-white transition-all duration-200 sm:w-fit ${
                          hasEventoSelection
                            ? "cursor-pointer bg-[#6D28D9] shadow-2xs hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                            : "cursor-not-allowed bg-[#6D28D9]/55 opacity-75"
                        }`}
                      >
                        {hasEventoSelection ? (
                          <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>
                          Ver Todos los Paquetes (
                          {hasEventoSelection ? paquetesZonaActiva.length : 0})
                        </span>
                      </button>
                    </div>

                    {/* Cuadrícula de Tarjetas con Efecto de Transparencia Acrílica (Estilo imagen de referencia) */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                      {tarjetasMenuServicios.map((srv) => {
                        const IconComp = srv.icon;
                        return (
                          <button
                            key={srv.categoria}
                            type="button"
                            disabled={!hasEventoSelection}
                            onClick={() => {
                              if (!hasEventoSelection) return;
                              setSearchQuery("");
                              setCategoriaSeleccionada(srv.categoria);
                            }}
                            className={`group relative flex flex-col justify-between rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-5 text-left text-[#1B254B] shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] transition-all duration-200 ${
                              hasEventoSelection
                                ? "cursor-pointer hover:-translate-y-1 hover:from-white/72 hover:via-white/58 hover:to-white/46 hover:shadow-[inset_0_1px_2px_rgba(255,255,255,0.98),0_20px_42px_rgba(67,56,202,0.18)]"
                                : "cursor-not-allowed opacity-85 select-none"
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="relative shrink-0">
                                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white/55 text-[#1652F0] shadow-2xs backdrop-blur-md">
                                    <IconComp className="h-5 w-5 stroke-[2.1]" />
                                  </div>
                                  {hasEventoSelection && (
                                    <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#10B981] ring-2 ring-white" />
                                  )}
                                </div>

                                {hasEventoSelection ? (
                                  <span
                                    className={`inline-flex shrink-0 items-center rounded-lg border border-white/70 px-2.5 py-1 text-[10px] font-bold backdrop-blur-md ${
                                      srv.totalOpciones > 0
                                        ? "bg-[#DDF7EC]/80 text-[#17875D]"
                                        : "bg-white/55 text-[#2457C5]"
                                    }`}
                                  >
                                    {srv.totalOpciones > 0
                                      ? `${srv.totalOpciones} opcion${
                                          srv.totalOpciones === 1 ? "" : "es"
                                        }`
                                      : "Explorar"}
                                  </span>
                                ) : (
                                  <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/65 bg-white/48 px-2.5 py-1 text-[10px] font-bold text-[#5E6B8A] backdrop-blur-md">
                                    <Lock className="h-3 w-3 shrink-0" />
                                    <span>Bloqueado</span>
                                  </span>
                                )}
                              </div>

                              <h4
                                className={`mt-4 text-sm font-extrabold tracking-tight text-[#1B254B] sm:text-[15px] ${
                                  hasEventoSelection
                                    ? "group-hover:text-[#1652F0]"
                                    : ""
                                }`}
                              >
                                {srv.tituloMenu}
                              </h4>

                              <p className="mt-1.5 line-clamp-3 text-xs font-medium leading-relaxed text-[#4E5A78]">
                                {srv.subtitulo}
                              </p>
                            </div>

                            <div className="mt-4 flex flex-col items-start border-t border-white/55 pt-3.5">
                              <div className="flex flex-wrap gap-1.5">
                                {srv.ejemplos.map((ej) => (
                                  <span
                                    key={ej}
                                    className="rounded-lg border border-white/65 bg-white/48 px-2.5 py-0.5 text-[10px] font-semibold text-[#3E4A68] backdrop-blur-xs"
                                  >
                                    • {ej}
                                  </span>
                                ))}
                              </div>

                              {hasEventoSelection ? (
                                <div className="mt-3.5 flex w-[60%] items-center justify-between gap-1.5 self-start rounded-none bg-[#6D28D9] px-3 py-2 text-[11px] font-semibold text-white transition-all duration-200 group-hover:bg-[#4338CA] group-hover:shadow-[0_8px_20px_rgba(67,56,202,0.38)] hover:bg-[#3730A3]">
                                  <span className="truncate">
                                    Ver paquetes disponibles
                                  </span>
                                  <span className="shrink-0 transition-transform duration-200 group-hover:translate-x-1">
                                    →
                                  </span>
                                </div>
                              ) : (
                                <div className="mt-3.5 flex w-[60%] items-center justify-between gap-1.5 self-start rounded-none bg-[#6D28D9]/55 px-3 py-2 text-[11px] font-semibold text-white">
                                  <span className="truncate">
                                    Elige en «Mis Eventos:»
                                  </span>
                                  <Lock className="h-3.5 w-3.5 shrink-0" />
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* ---------------- PASO 2: VISTA DE OPCIONES DE LA CATEGORÍA SELECCIONADA (ACRÍLICO UNIFICADO) ---------------- */
                  <div className="space-y-5">
                    {/* Tarjeta Superior Acrílica: Regreso + Título + Selector Mis Eventos */}
                    <div className="flex flex-col justify-between gap-4 rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-5 lg:flex-row lg:items-center">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setCategoriaSeleccionada(null)}
                          className="mb-2.5 inline-flex cursor-pointer items-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                        >
                          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                          <span>Volver al Menú de Servicios</span>
                        </button>

                        <h3 className="text-base font-extrabold tracking-tight text-[#1B254B] sm:text-xl">
                          {metaCategoriaActiva.tituloMenu}
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-[#4E5A78]">
                          {metaCategoriaActiva.subtitulo}
                        </p>
                      </div>

                      <div className="w-full rounded-2xl border border-white/75 bg-white/50 p-3.5 backdrop-blur-md lg:w-80">
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
                          Mis Eventos:
                        </label>
                        <select
                          value={eventoActivoId}
                          onChange={(e) =>
                            handleCambiarSeleccionEvento(e.target.value)
                          }
                          className="mt-1 w-full cursor-pointer rounded-xl border border-white/80 bg-white/75 px-3 py-2 text-xs font-bold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                        >
                          <option value="__NONE__">Ningún Evento</option>
                          {eventos.map((ev) => (
                            <option
                              key={ev.idevento}
                              value={String(ev.idevento)}
                            >
                              {ev.nombre}
                              {ev.fecha_evento
                                ? ` (${String(ev.fecha_evento).slice(0, 10)})`
                                : ""}
                            </option>
                          ))}
                        </select>
                        {zonaActiva && (
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                            <span className="inline-flex items-center gap-1 font-bold text-[#17875D]">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                              <span className="truncate">
                                Zona: {zonaActiva.municipio},{" "}
                                {zonaActiva.estado}
                              </span>
                            </span>
                            {(eventoActivoId === "__NONE__" ||
                              !esValorZonaValido(
                                eventoSeleccionado?.estado_evento
                              ) ||
                              !esValorZonaValido(
                                eventoSeleccionado?.municipio
                              )) && (
                              <button
                                type="button"
                                onClick={abrirModalCambiarZonaManual}
                                className="cursor-pointer rounded-none bg-[#6D28D9] px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)] active:translate-y-0 active:scale-[0.98]"
                              >
                                Cambiar zona
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Barra Acrílica de Buscador, Categoría y Zona Activa */}
                    <div className="rounded-2xl border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_12px_30px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-4">
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="relative md:col-span-5">
                          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5E6B8A]" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Ej. Paquete de 5 bolsas de dulces mix, mobiliario..."
                            className="w-full rounded-xl border border-white/80 bg-white/65 py-2.5 pr-3.5 pl-9 text-xs font-medium text-[#1B254B] placeholder-[#6E7891] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white"
                          />
                        </div>

                        <div className="md:col-span-4">
                          <select
                            value={categoriaSeleccionada}
                            onChange={(e) =>
                              setCategoriaSeleccionada(e.target.value)
                            }
                            className="w-full cursor-pointer rounded-xl border border-white/80 bg-white/65 px-3 py-2.5 text-xs font-bold text-[#1B254B] outline-none backdrop-blur-md transition hover:bg-white/80 focus:border-[#1652F0] focus:bg-white"
                          >
                            <option value="__ALL__">
                              Categoría: Todos los Servicios (
                              {paquetesZonaActiva.length})
                            </option>
                            {tarjetasMenuServicios.map((c) => (
                              <option key={c.categoria} value={c.categoria}>
                                {c.tituloMenu} ({c.totalOpciones})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center rounded-xl border border-white/70 bg-[#DDF7EC]/80 px-3.5 py-2 text-xs font-bold text-[#17875D] backdrop-blur-md md:col-span-3">
                          <MapPin className="mr-1.5 h-4 w-4 shrink-0 text-[#17875D]" />
                          <span className="truncate">
                            {zonaActiva
                              ? `${zonaActiva.municipio}, ${zonaActiva.estado}`
                              : "Selecciona tu zona"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Cuadrícula de Paquetes de la Categoría Seleccionada */}
                    {paquetesCategoriaFiltrados.length === 0 ? (
                      <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-10 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_16px_38px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/80 bg-white/60 text-[#1652F0] shadow-2xs backdrop-blur-md">
                          <Package className="h-6 w-6" />
                        </div>
                        <h4 className="mt-3.5 text-sm font-extrabold text-[#1B254B] sm:text-base">
                          Aún no hay paquetes publicados en tu zona para esta
                          categoría
                        </h4>
                        <p className="mx-auto mt-1 max-w-md text-xs font-medium text-[#4E5A78]">
                          {zonaActiva
                            ? `Por el momento no hay proveedores con sucursal activa en ${zonaActiva.municipio}, ${zonaActiva.estado} dentro de esta categoría.`
                            : "Selecciona tu evento o define Estado y Municipio para ver opciones en tu zona."}
                        </p>
                        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setCategoriaSeleccionada(null)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                          >
                            ← Volver al Menú
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setCategoriaSeleccionada("__ALL__");
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                          >
                            Ver Todos en mi Zona ({paquetesZonaActiva.length})
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
                        {paquetesCategoriaFiltrados.map((paq) => {
                          const coverImg =
                            Array.isArray(paq.fotos) && paq.fotos.length > 0
                              ? paq.fotos[0]
                              : "";
                          const ubicacionTxt = paq.es_cobertura_nacional
                            ? "Cobertura Nacional / Entrega a domicilio"
                            : zonaActiva
                            ? `${zonaActiva.municipio}, ${zonaActiva.estado}`
                            : paq.estado_cobertura &&
                              paq.estado_cobertura !== "Ningúno"
                            ? `${
                                paq.municipio_cobertura &&
                                paq.municipio_cobertura !== "Ningúno"
                                  ? `${paq.municipio_cobertura}, `
                                  : ""
                              }${paq.estado_cobertura}`
                            : "Disponible en tu zona";
                          const cantActual = getCantidadCard(paq.idpaquete);

                          return (
                            <div
                              key={paq.idpaquete}
                              className="group relative flex flex-col justify-between overflow-hidden rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 text-[#1B254B] shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] transition duration-200 hover:-translate-y-1 hover:from-white/75 hover:via-white/60 hover:to-white/48 hover:shadow-[0_20px_42px_rgba(67,56,202,0.18)]"
                            >
                              <div>
                                {/* Imagen del paquete */}
                                <div
                                  onClick={() => abrirDetallePaquete(paq)}
                                  className="relative h-48 w-full cursor-pointer overflow-hidden bg-gradient-to-br from-[#1E3A8A] to-[#1B254B]"
                                >
                                  {coverImg ? (
                                    <img
                                      src={coverImg}
                                      alt={paq.titulo}
                                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center text-white/80">
                                      <ShoppingBag className="h-10 w-10" />
                                      <span className="mt-1 text-[11px] font-bold">
                                        Servicio Oficial Recuerdalo.com.mx
                                      </span>
                                    </div>
                                  )}

                                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                                    <span className="rounded-lg bg-[#1B254B]/90 px-2.5 py-1 font-mono text-[10px] font-extrabold text-white backdrop-blur-xs">
                                      {paq.folio_paquete}
                                    </span>
                                    <span
                                      className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                                        paq.es_combo_oficial
                                          ? "bg-[#FEF6E0] text-[#B45309]"
                                          : "bg-[#DDF7EC] text-[#17875D]"
                                      }`}
                                    >
                                      {paq.es_combo_oficial
                                        ? "★ Combo Oficial Recuerdalo.com.mx"
                                        : "✓ Disponible por Recuerdalo.com.mx"}
                                    </span>
                                  </div>

                                  {Array.isArray(paq.fotos) &&
                                    paq.fotos.length > 1 && (
                                      <span className="absolute right-3 bottom-3 rounded-lg bg-[#1B254B]/75 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                                        {paq.fotos.length} fotos
                                      </span>
                                    )}
                                </div>

                                {/* Cuerpo del paquete (SIN ningún dato del proveedor) */}
                                <div className="p-5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="truncate rounded-lg bg-[#EEF3FF] px-2.5 py-1 text-[10px] font-extrabold text-[#1652F0]">
                                      {paq.categoria}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => abrirDetallePaquete(paq)}
                                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-none bg-[#6D28D9] px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)] active:translate-y-0 active:scale-[0.98]"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      <span>Ver detalle</span>
                                    </button>
                                  </div>

                                  <h4 className="mt-2.5 line-clamp-2 text-base font-extrabold text-[#1B254B]">
                                    {paq.titulo}
                                  </h4>

                                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#8F9BBA]">
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                                      <span>{ubicacionTxt}</span>
                                    </span>
                                    {paq.capacidad_sugerida && (
                                      <span className="inline-flex items-center gap-1">
                                        <Users className="h-3.5 w-3.5 shrink-0 text-[#17875D]" />
                                        <span>{paq.capacidad_sugerida}</span>
                                      </span>
                                    )}
                                  </div>

                                  {paq.incluye && (
                                    <p className="mt-2.5 line-clamp-2 text-xs font-medium text-[#8F9BBA]">
                                      <strong className="font-bold text-[#1B254B]">
                                        Incluye:
                                      </strong>{" "}
                                      {paq.incluye}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Pie de Tarjeta con Transparencia Acrílica */}
                              <div className="border-t border-white/60 bg-white/45 p-4 backdrop-blur-md sm:px-5">
                                <div className="mb-3.5 flex items-center justify-between gap-2">
                                  <div>
                                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#8F9BBA]">
                                      Precio Recuerdalo.com.mx
                                    </span>
                                    <span className="text-lg font-black text-[#1B254B]">
                                      {formatMXN(paq.precio_publico_final)}
                                    </span>
                                  </div>

                                  {/* Selector de cantidad rápida */}
                                  <div className="inline-flex items-center overflow-hidden rounded-none border border-[#D4D8F8] bg-white">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        cambiarCantidadCard(paq.idpaquete, -1)
                                      }
                                      className="cursor-pointer bg-[#6D28D9] px-2.5 py-1.5 text-white transition-colors duration-200 hover:bg-[#4338CA] active:scale-95"
                                      aria-label="Disminuir cantidad"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <span className="min-w-[28px] text-center text-xs font-extrabold text-[#1B254B]">
                                      {cantActual}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        cambiarCantidadCard(paq.idpaquete, 1)
                                      }
                                      className="cursor-pointer bg-[#6D28D9] px-2.5 py-1.5 text-white transition-colors duration-200 hover:bg-[#4338CA] active:scale-95"
                                      aria-label="Aumentar cantidad"
                                    >
                                      <Plus className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:grid-cols-1 md:grid-cols-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      agregarAlCarrito(paq, cantActual)
                                    }
                                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-none bg-[#6D28D9] px-3 py-2.5 text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] xl:text-xs"
                                  >
                                    <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                                    <span>+ Al Carrito</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      abrirPedidoDirecto(paq, cantActual)
                                    }
                                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-none bg-[#6D28D9] px-3 py-2.5 text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] xl:text-xs"
                                  >
                                    <Send className="h-3.5 w-3.5 shrink-0" />
                                    <span>Realizar Pedido</span>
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
          )}

          {/* =================================================================
              PESTAÑA 2: CARRITO DE COMPRAS DEL ORGANIZADOR (ACRÍLICO UNIFICADO)
             ================================================================= */}
          {activeFolderTab === "carrito" && (
            <div className="relative z-10 space-y-5">
              <div className="flex flex-col justify-between gap-3 rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_12px_30px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:flex-row sm:items-center sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/55 text-[#1652F0] shadow-2xs backdrop-blur-md">
                    <ShoppingCart className="h-5 w-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#5E6B8A]">
                      CARRITO DE SERVICIOS Y PAQUETES
                    </span>
                    <h3 className="text-sm font-extrabold tracking-tight text-[#1B254B] sm:text-lg">
                      Mi Carrito de Compras ({totalUnidadesCarrito}{" "}
                      {totalUnidadesCarrito === 1 ? "artículo" : "artículos"})
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveFolderTab("menu")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>Agregar más servicios</span>
                  </button>
                  {cartItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCartItems([])}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Vaciar carrito</span>
                    </button>
                  )}
                </div>
              </div>

              {cartItems.length === 0 ? (
                <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-10 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_16px_38px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/80 bg-white/55 text-[#1652F0] shadow-2xs backdrop-blur-md">
                    <ShoppingCart className="h-6 w-6" />
                  </div>
                  <h4 className="mt-3.5 text-base font-extrabold text-[#1B254B]">
                    Tu carrito está vacío
                  </h4>
                  <p className="mx-auto mt-1 max-w-md text-xs font-medium text-[#4E5A78]">
                    Explora el Menú de Servicios para agregar paquetes de dulces,
                    lugares, banquetes, mobiliario o artículos para tu fiesta.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveFolderTab("menu")}
                    className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                  >
                    <ShoppingBag className="h-4 w-4 shrink-0" />
                    <span>Ir al Menú de Servicios</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                  <div className="space-y-3.5 xl:col-span-8">
                    {cartItems.map((item) => {
                      const cant = Math.max(1, Number(item.cantidad) || 1);
                      const subtotal =
                        (Number(item.precio_publico_final) || 0) * cant;
                      return (
                        <div
                          key={item.idpaquete}
                          className="relative flex flex-col justify-between gap-3 rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] transition duration-200 hover:-translate-y-0.5 hover:from-white/70 hover:via-white/56 hover:to-white/44 sm:flex-row sm:items-center sm:p-5"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            {item.foto ? (
                              <img
                                src={item.foto}
                                alt={item.titulo}
                                className="h-16 w-16 shrink-0 rounded-2xl border border-white/80 object-cover shadow-2xs"
                              />
                            ) : (
                              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-white/55 text-[#1652F0] backdrop-blur-md">
                                <Package className="h-6 w-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <span className="inline-block max-w-full truncate rounded-lg border border-white/70 bg-white/55 px-2.5 py-0.5 text-[10px] font-extrabold text-[#1652F0] backdrop-blur-xs">
                                {item.folio_paquete} • {item.categoria}
                              </span>
                              <h4 className="mt-1 line-clamp-2 break-words text-sm font-extrabold text-[#1B254B] sm:truncate">
                                {item.titulo}
                              </h4>
                              <p className="mt-0.5 text-xs font-medium text-[#4E5A78]">
                                Precio unitario:{" "}
                                <strong className="font-extrabold text-[#1B254B]">
                                  {formatMXN(item.precio_publico_final)}
                                </strong>
                              </p>
                            </div>
                          </div>

                          <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-white/55 pt-2.5 sm:w-auto sm:justify-end sm:border-0 sm:pt-0">
                            <div className="inline-flex items-center overflow-hidden rounded-none border border-white/80 bg-white/70 backdrop-blur-md">
                              <button
                                type="button"
                                onClick={() =>
                                  actualizarCantidadCarrito(
                                    item.idpaquete,
                                    cant - 1
                                  )
                                }
                                className="cursor-pointer bg-[#6D28D9] px-2.5 py-1.5 text-white transition-colors duration-200 hover:bg-[#4338CA] active:scale-95"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[34px] text-center text-xs font-extrabold text-[#1B254B]">
                                {cant}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  actualizarCantidadCarrito(
                                    item.idpaquete,
                                    cant + 1
                                  )
                                }
                                className="cursor-pointer bg-[#6D28D9] px-2.5 py-1.5 text-white transition-colors duration-200 hover:bg-[#4338CA] active:scale-95"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="text-right">
                              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
                                Subtotal
                              </span>
                              <strong className="text-sm font-black text-[#1B254B]">
                                {formatMXN(subtotal)}
                              </strong>
                            </div>

                            <button
                              type="button"
                              onClick={() => eliminarDelCarrito(item.idpaquete)}
                              className="cursor-pointer rounded-none bg-[#6D28D9] p-2 text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)] active:translate-y-0 active:scale-95"
                              title="Quitar del carrito"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Resumen lateral en Acrílico */}
                  <div className="xl:col-span-4">
                    <div className="flex flex-col items-start rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_16px_38px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-6">
                      <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#5E6B8A]">
                        RESUMEN DE TU PEDIDO
                      </span>
                      <h4 className="mt-1 text-base font-extrabold text-[#1B254B]">
                        Orden directa con Recuerdalo.com.mx
                      </h4>

                      <div className="mt-4 w-full space-y-2 border-y border-white/60 py-3.5 text-xs">
                        <div className="flex flex-wrap justify-between gap-x-2">
                          <span className="font-medium text-[#4E5A78]">
                            Paquetes / Unidades:
                          </span>
                          <strong className="font-extrabold text-[#1B254B]">
                            {totalUnidadesCarrito}
                          </strong>
                        </div>
                        <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                          <span className="font-bold text-[#1B254B]">
                            Total Estimado:
                          </span>
                          <strong className="text-base font-black text-[#6D28D9]">
                            {formatMXN(totalMontoCarrito)}
                          </strong>
                        </div>
                      </div>

                      <p className="mt-3.5 rounded-xl border border-white/65 bg-[#DDF7EC]/75 p-3 text-[11px] font-medium leading-relaxed text-[#17875D] backdrop-blur-xs">
                        <BadgeCheck className="mr-1 inline h-3.5 w-3.5 text-[#17875D]" />
                        Nuestro equipo de <strong>Recuerdalo.com.mx</strong>{" "}
                        recibe tu orden completa, confirma agenda y coordina la
                        entrega para tu evento.
                      </p>

                      <button
                        type="button"
                        onClick={abrirPedidoDesdeCarrito}
                        className="mt-4 inline-flex w-[60%] cursor-pointer items-center justify-between gap-1.5 self-start rounded-none bg-[#6D28D9] px-3.5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                      >
                        <span className="truncate">Realizar Pedido</span>
                        <Send className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =================================================================
              PESTAÑAS 3 Y 4: PEDIDOS EN PROCESO Y COMPRAS REALIZADAS (ACRÍLICO UNIFICADO)
             ================================================================= */}
          {(activeFolderTab === "en-pedido" ||
            activeFolderTab === "realizadas") && (
            <div className="relative z-10 space-y-5">
              {/* Tarjetas Superiores de Resumen Operativo en Transparencia Acrílica */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex items-center justify-between rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#5E6B8A]">
                      COMPRAS EN PEDIDO / PROCESO
                    </span>
                    <p className="mt-1 text-2xl font-black text-[#1B254B]">
                      {pedidosEnProceso.length}
                    </p>
                    <span className="text-[11px] font-bold text-[#1652F0]">
                      {formatMXN(inversionEnPedidoMXN)} en revisión
                    </span>
                  </div>
                  <MetricRing
                    percent={
                      misSolicitudes.length > 0
                        ? Math.round(
                            (pedidosEnProceso.length / misSolicitudes.length) *
                              100
                          )
                        : 0
                    }
                    color="#1652F0"
                    labelText={`${pedidosEnProceso.length}`}
                  />
                </div>

                <div className="flex items-center justify-between rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#5E6B8A]">
                      COMPRAS REALIZADAS / CONFIRMADAS
                    </span>
                    <p className="mt-1 text-2xl font-black text-[#1B254B]">
                      {comprasRealizadas.length}
                    </p>
                    <span className="text-[11px] font-bold text-[#17875D]">
                      {formatMXN(inversionRealizadaMXN)} confirmados
                    </span>
                  </div>
                  <MetricRing
                    percent={
                      misSolicitudes.length > 0
                        ? Math.round(
                            (comprasRealizadas.length / misSolicitudes.length) *
                              100
                          )
                        : 0
                    }
                    color="#10B981"
                    labelText={`${comprasRealizadas.length}`}
                  />
                </div>

                <div className="flex items-center justify-between rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#5E6B8A]">
                      TOTAL REGISTROS DE PEDIDOS
                    </span>
                    <p className="mt-1 text-2xl font-black text-[#1B254B]">
                      {misSolicitudes.length}
                    </p>
                    <span className="text-[11px] font-medium text-[#4E5A78]">
                      Coordinados por Recuerdalo.com.mx
                    </span>
                  </div>
                  <MetricRing
                    percent={misSolicitudes.length > 0 ? 100 : 8}
                    color="#6D28D9"
                    labelText={`${misSolicitudes.length}`}
                  />
                </div>
              </div>

              {(() => {
                const listaActiva =
                  activeFolderTab === "en-pedido"
                    ? pedidosEnProceso
                    : comprasRealizadas;

                if (listaActiva.length === 0) {
                  return (
                    <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-10 text-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_16px_38px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/80 bg-white/55 text-[#1652F0] shadow-2xs backdrop-blur-md">
                        <Clock className="h-6 w-6" />
                      </div>
                      <h4 className="mt-3.5 text-base font-extrabold text-[#1B254B]">
                        {activeFolderTab === "en-pedido"
                          ? "No tienes pedidos en proceso actualmente"
                          : "Aún no tienes compras finalizadas registradas"}
                      </h4>
                      <p className="mx-auto mt-1 max-w-md text-xs font-medium text-[#4E5A78]">
                        {activeFolderTab === "en-pedido"
                          ? "Cuando solicites un paquete desde el Menú de Servicios o tu Carrito, verás aquí su folio y avance en tiempo real."
                          : "Una vez que el equipo de Recuerdalo.com.mx confirme y cierre tus pedidos, quedarán archivados aquí con su comprobante de estatus."}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveFolderTab("menu")}
                        className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                      >
                        <ShoppingBag className="h-4 w-4 shrink-0" />
                        <span>Explorar Menú de Servicios</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3.5">
                    {listaActiva.map((ped) => {
                      const esCerrada =
                        ped.estatus_solicitud === "Venta cerrada";
                      const esSeguimiento =
                        ped.estatus_solicitud === "En seguimiento";
                      return (
                        <div
                          key={ped.idsolicitud}
                          className="rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] transition duration-200 hover:-translate-y-0.5 hover:from-white/70 hover:via-white/56 hover:to-white/44 sm:p-5"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 items-start gap-3.5">
                              {ped.paquete_foto ? (
                                <img
                                  src={ped.paquete_foto}
                                  alt={ped.paquete_titulo}
                                  className="h-16 w-16 shrink-0 rounded-2xl border border-white/80 object-cover shadow-2xs"
                                />
                              ) : (
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/80 bg-white/55 text-[#1652F0] backdrop-blur-md">
                                  <ShoppingBag className="h-6 w-6" />
                                </div>
                              )}

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="rounded-lg bg-[#1B254B] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                                    {ped.folio}
                                  </span>
                                  {ped.orden_grupo && (
                                    <span className="rounded-lg border border-white/70 bg-white/55 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#1652F0] backdrop-blur-xs">
                                      Orden: {ped.orden_grupo}
                                    </span>
                                  )}
                                  <span className="rounded-lg border border-white/65 bg-white/48 px-2.5 py-0.5 text-[10px] font-bold text-[#3E4A68] backdrop-blur-xs">
                                    {ped.paquete_categoria}
                                  </span>
                                </div>

                                <h4 className="mt-1.5 text-sm font-extrabold text-[#1B254B] sm:text-base">
                                  {ped.cantidad}× {ped.paquete_titulo}
                                </h4>

                                <p className="mt-1 text-xs font-medium text-[#4E5A78]">
                                  Solicitado el{" "}
                                  <strong className="font-bold text-[#1B254B]">
                                    {formatFechaCorta(ped.creado_en)}
                                  </strong>
                                  {ped.evento_nombre
                                    ? ` • Evento: ${ped.evento_nombre}`
                                    : ""}
                                  {ped.fecha_evento
                                    ? ` • Fecha requerida: ${ped.fecha_evento}`
                                    : ""}
                                </p>
                                {ped.direccion_entrega && (
                                  <p className="mt-0.5 text-[11px] font-medium text-[#4E5A78]">
                                    Entrega / Lugar:{" "}
                                    <strong className="font-bold text-[#1B254B]">
                                      {ped.direccion_entrega}
                                    </strong>
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex w-full flex-col items-start gap-1.5 border-t border-white/55 pt-2.5 sm:w-auto sm:items-end sm:border-0 sm:pt-0">
                              <span
                                className={`inline-flex max-w-full items-center gap-1 break-words rounded-lg border border-white/70 px-3 py-1 text-[11px] font-bold backdrop-blur-xs ${
                                  esCerrada
                                    ? "bg-[#DDF7EC]/85 text-[#17875D]"
                                    : esSeguimiento
                                    ? "bg-[#FEF6E0]/85 text-[#B45309]"
                                    : "bg-white/60 text-[#1652F0]"
                                }`}
                              >
                                {esCerrada
                                  ? "✓ Compra Confirmada / Realizada"
                                  : esSeguimiento
                                  ? "⏳ En Coordinación por Recuerdalo.com.mx"
                                  : "📦 En Pedido • Recibido por Recuerdalo.com.mx"}
                              </span>

                              <div className="text-left sm:text-right">
                                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
                                  Valor del Pedido ({ped.estatus_cobro_cliente})
                                </span>
                                <strong className="text-base font-black text-[#1B254B]">
                                  {formatMXN(ped.precio_publico_cotizado)}
                                </strong>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Si existen pedidos descartados/cancelados en la vista de realizadas, mostrarlos de forma discreta abajo */}
              {activeFolderTab === "realizadas" &&
                pedidosDescartados.length > 0 && (
                  <div className="border-t border-white/60 pt-4">
                    <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-[#4E5A78]">
                      Pedidos Cancelados / No Procedentes (
                      {pedidosDescartados.length})
                    </h4>
                    <div className="space-y-2">
                      {pedidosDescartados.map((ped) => (
                        <div
                          key={ped.idsolicitud}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/75 bg-white/50 px-4 py-3 text-xs text-[#1B254B] backdrop-blur-xl"
                        >
                          <span>
                            <strong>{ped.folio}</strong> • {ped.cantidad}×{" "}
                            {ped.paquete_titulo}
                          </span>
                          <span className="rounded-lg border border-white/65 bg-[#FDE8E8]/85 px-2.5 py-0.5 text-[10px] font-bold text-[#D94343]">
                            Cancelado / Descartado
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          MODAL DETALLE DEL PAQUETE (100% ANÓNIMO BAJO MARCA RECUERDALO.COM.MX)
         ===================================================================== */}
      {detallePaquete && (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B254B]/55 p-2 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setDetallePaquete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-none border border-white/85 bg-gradient-to-br from-[#EEF3FF]/92 via-white/86 to-[#F3E8FF]/88 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_24px_60px_rgba(27,37,75,0.26)] ring-1 ring-inset ring-white/60 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-7"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#F0F3FA] pb-4">
              <div>
                <span className="inline-block rounded-lg bg-[#EEF3FF] px-2.5 py-1 text-[10px] font-extrabold text-[#1652F0]">
                  {detallePaquete.folio_paquete} • {detallePaquete.categoria}
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold text-[#1B254B] sm:text-xl">
                  {detallePaquete.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetallePaquete(null)}
                className="cursor-pointer rounded-none bg-[#6D28D9] p-1.5 text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {Array.isArray(detallePaquete.fotos) &&
              detallePaquete.fotos.length > 0 && (
                <div className="mt-4">
                  <div className="relative h-60 w-full overflow-hidden rounded-2xl bg-[#1B254B] sm:h-72">
                    <img
                      src={
                        detallePaquete.fotos[fotoActivaIdx] ||
                        detallePaquete.fotos[0]
                      }
                      alt={detallePaquete.titulo}
                      className="h-full w-full object-cover"
                    />
                    {detallePaquete.fotos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setFotoActivaIdx((i) =>
                              i === 0 ? detallePaquete.fotos.length - 1 : i - 1
                            )
                          }
                          className="absolute top-1/2 left-3 -translate-y-1/2 cursor-pointer rounded-none bg-[#6D28D9]/90 p-2 text-white transition hover:bg-[#4338CA]"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFotoActivaIdx(
                              (i) => (i + 1) % detallePaquete.fotos.length
                            )
                          }
                          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-none bg-[#6D28D9]/90 p-2 text-white transition hover:bg-[#4338CA]"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {detallePaquete.fotos.length > 1 && (
                    <div className="mt-2.5 flex gap-2 overflow-x-auto">
                      {detallePaquete.fotos.map((f, idx) => (
                        <img
                          key={idx}
                          src={f}
                          alt=""
                          onClick={() => setFotoActivaIdx(idx)}
                          className={`h-14 w-20 shrink-0 cursor-pointer rounded-xl border-2 object-cover ${
                            idx === fotoActivaIdx
                              ? "border-[#6D28D9]"
                              : "border-transparent opacity-70"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

            <div className="mt-4 space-y-3 text-xs text-[#1B254B]">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F4F7FE] p-4">
                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#8F9BBA]">
                    Precio Oficial en Recuerdalo.com.mx
                  </span>
                  <strong className="text-xl font-black text-[#1B254B]">
                    {formatMXN(detallePaquete.precio_publico_final)}
                  </strong>
                </div>
                {detallePaquete.capacidad_sugerida && (
                  <span className="rounded-xl bg-white px-3 py-1.5 font-bold text-[#1B254B] shadow-2xs">
                    {detallePaquete.capacidad_sugerida}
                  </span>
                )}
              </div>

              {detallePaquete.incluye && (
                <div>
                  <h4 className="font-extrabold text-[#1B254B]">
                    ¿Qué incluye este paquete?
                  </h4>
                  <p className="mt-1 whitespace-pre-line font-medium leading-relaxed text-[#6E7891]">
                    {detallePaquete.incluye}
                  </p>
                </div>
              )}

              {detallePaquete.descripcion && (
                <div>
                  <h4 className="font-extrabold text-[#1B254B]">
                    Detalles y especificaciones
                  </h4>
                  <p className="mt-1 whitespace-pre-line font-medium leading-relaxed text-[#6E7891]">
                    {detallePaquete.descripcion}
                  </p>
                </div>
              )}

              <p className="rounded-xl bg-[#DDF7EC] p-3 text-[11px] font-bold text-[#17875D]">
                <BadgeCheck className="mr-1 inline h-4 w-4 text-[#17875D]" />
                Servicio respaldado y coordinado integralmente por{" "}
                <strong>Recuerdalo.com.mx</strong>.
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDetallePaquete(null)}
                className="w-full cursor-pointer rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] sm:w-auto"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  const paq = detallePaquete;
                  agregarAlCarrito(paq, getCantidadCard(paq.idpaquete));
                  setDetallePaquete(null);
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] sm:w-auto"
              >
                <ShoppingCart className="h-4 w-4 shrink-0" />
                <span>Agregar al Carrito</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const paq = detallePaquete;
                  setDetallePaquete(null);
                  abrirPedidoDirecto(paq, getCantidadCard(paq.idpaquete));
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-6 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] sm:w-auto"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>Realizar Pedido Ahora</span>
              </button>
            </div>
          </div>
        </div>
        </Portal>
      )}

      {/* =====================================================================
          FORMULARIO FLOTANTE PARA REALIZAR PEDIDO (INDIVIDUAL O CARRITO)
         ===================================================================== */}
      {checkoutModal && (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B254B]/55 p-2 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => !enviandoPedido && setCheckoutModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-none border border-white/85 bg-gradient-to-br from-[#EEF3FF]/92 via-white/86 to-[#F3E8FF]/88 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_24px_60px_rgba(27,37,75,0.26)] ring-1 ring-inset ring-white/60 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-7"
          >
            {resultadoPedido ? (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#DDF7EC] text-[#17875D]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <span className="mt-3 inline-block rounded-lg bg-[#EEF3FF] px-3 py-1 font-mono text-xs font-extrabold text-[#1652F0]">
                  Folio de Pedido: {resultadoPedido.folio}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-[#1B254B]">
                  ¡Tu Pedido fue Registrado en Recuerdalo.com.mx!
                </h3>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#6E7891]">
                  Hemos recibido tu orden por{" "}
                  <strong className="text-[#1B254B]">
                    {formatMXN(resultadoPedido.totalOrdenMXN)}
                  </strong>
                  . Nuestro equipo de administración ya cuenta con los detalles de
                  tu pedido y se comunicará contigo para confirmar la entrega.
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                  {resultadoPedido.whatsappUrl && (
                    <a
                      href={resultadoPedido.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-none bg-[#059669] px-5 py-2.5 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#047857]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span>Confirmar por WhatsApp Oficial</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutModal(null);
                      setActiveFolderTab("en-pedido");
                    }}
                    className="cursor-pointer rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)]"
                  >
                    Ver mis Pedidos en Proceso
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmarPedidoFlotante}>
                <div className="flex items-start justify-between gap-3 border-b border-[#F0F3FA] pb-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                      ORDEN DE COMPRA / SERVICIO • RECUERDALO.COM.MX
                    </span>
                    <h3 className="text-base font-extrabold text-[#1B254B] sm:text-lg">
                      {checkoutModal.type === "cart"
                        ? `Confirmar Pedido de Carrito (${itemsEnCheckout.length} servicio${
                            itemsEnCheckout.length === 1 ? "" : "s"
                          })`
                        : "Realizar Pedido de Paquete"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutModal(null)}
                    className="cursor-pointer rounded-none bg-[#6D28D9] p-1.5 text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Resumen de los artículos solicitados */}
                <div className="mt-4 rounded-2xl border border-[#E6ECF8] bg-[#F4F7FE] p-4 text-xs">
                  <div className="space-y-2">
                    {itemsEnCheckout.map((it) => (
                      <div
                        key={it.idpaquete}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 shadow-2xs sm:flex-nowrap"
                      >
                        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                          <strong className="block break-words text-[#1B254B] sm:truncate">
                            {it.titulo}
                          </strong>
                          <span className="text-[11px] font-medium text-[#8F9BBA]">
                            {formatMXN(it.precio_publico_final)} c/u
                          </span>
                        </div>

                        {checkoutModal.type === "single" ? (
                          <div className="inline-flex items-center overflow-hidden rounded-none border border-[#D4D8F8] bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                setCheckoutModal((prev) => ({
                                  ...prev,
                                  cantidad: Math.max(
                                    1,
                                    (Number(prev.cantidad) || 1) - 1
                                  ),
                                }))
                              }
                              className="cursor-pointer bg-[#6D28D9] px-2 py-1 text-white transition hover:bg-[#4338CA]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[28px] text-center font-extrabold text-[#1B254B]">
                              {checkoutModal.cantidad}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setCheckoutModal((prev) => ({
                                  ...prev,
                                  cantidad: Math.min(
                                    500,
                                    (Number(prev.cantidad) || 1) + 1
                                  ),
                                }))
                              }
                              className="cursor-pointer bg-[#6D28D9] px-2 py-1 text-white transition hover:bg-[#4338CA]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="font-extrabold text-[#1652F0]">
                            ×{it.cantidad}
                          </span>
                        )}

                        <strong className="shrink-0 font-black text-[#1B254B]">
                          {formatMXN(
                            (Number(it.precio_publico_final) || 0) *
                              (Number(it.cantidad) || 1)
                          )}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E6ECF8] pt-2.5 text-sm">
                    <span className="font-bold text-[#1B254B]">
                      Valor Total del Pedido:
                    </span>
                    <strong className="text-base font-black text-[#6D28D9]">
                      {formatMXN(totalCheckoutMXN)}
                    </strong>
                  </div>
                </div>

                {/* Campos de contacto y entrega del organizador */}
                <div className="mt-4 space-y-3.5 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-[#1B254B]">
                      Mis Eventos:
                    </label>
                    <select
                      value={pedidoForm.idevento}
                      onChange={(e) =>
                        handleSeleccionarEventoEnModal(e.target.value)
                      }
                      className="w-full cursor-pointer rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 font-bold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                    >
                      <option value="">Ningún Evento</option>
                      {eventos.map((ev) => (
                        <option key={ev.idevento} value={ev.idevento}>
                          {ev.nombre}
                          {ev.fecha_evento
                            ? ` (${String(ev.fecha_evento).slice(0, 10)})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#1B254B]">
                        Tu Nombre Completo *
                      </label>
                      <input
                        type="text"
                        required
                        value={pedidoForm.nombre_contacto}
                        onChange={(e) =>
                          setPedidoForm((p) => ({
                            ...p,
                            nombre_contacto: e.target.value,
                          }))
                        }
                        placeholder="Ej. Ana Martínez"
                        className="w-full rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#1B254B]">
                        Tu WhatsApp / Teléfono *
                      </label>
                      <input
                        type="tel"
                        required
                        value={pedidoForm.telefono_organizador}
                        onChange={(e) =>
                          setPedidoForm((p) => ({
                            ...p,
                            telefono_organizador: e.target.value,
                          }))
                        }
                        placeholder="Ej. 999 123 4567"
                        className="w-full rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#1B254B]">
                        Fecha Requerida / Evento *
                      </label>
                      <input
                        type="date"
                        required
                        value={pedidoForm.fecha_evento}
                        onChange={(e) =>
                          setPedidoForm((p) => ({
                            ...p,
                            fecha_evento: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#1B254B]">
                        Estado de Entrega / Evento *
                      </label>
                      <select
                        required
                        value={
                          esValorZonaValido(pedidoForm.estado_evento)
                            ? pedidoForm.estado_evento
                            : ""
                        }
                        onChange={(e) =>
                          setPedidoForm((p) => ({
                            ...p,
                            estado_evento: e.target.value,
                            municipio_evento: "",
                          }))
                        }
                        className="w-full cursor-pointer rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                      >
                        <option value="" disabled>
                          — Selecciona un Estado —
                        </option>
                        {estadosLista.map((est) => (
                          <option key={est.key} value={est.nombre}>
                            {est.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#1B254B]">
                      Municipio de Entrega / Evento *
                    </label>
                    <select
                      required
                      value={
                        esValorZonaValido(pedidoForm.estado_evento) &&
                        esValorZonaValido(pedidoForm.municipio_evento)
                          ? pedidoForm.municipio_evento
                          : ""
                      }
                      disabled={!esValorZonaValido(pedidoForm.estado_evento)}
                      onChange={(e) =>
                        setPedidoForm((p) => ({
                          ...p,
                          municipio_evento: e.target.value,
                        }))
                      }
                      className="w-full cursor-pointer rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white disabled:opacity-60"
                    >
                      <option value="" disabled>
                        {esValorZonaValido(pedidoForm.estado_evento)
                          ? "— Selecciona un Municipio —"
                          : "Primero selecciona un Estado"}
                      </option>
                      {municipiosPedidoForm.map((mun) => (
                        <option key={mun} value={mun}>
                          {mun}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#1B254B]">
                      Dirección o Lugar de Entrega / Evento *
                    </label>
                    <input
                      type="text"
                      required
                      value={pedidoForm.direccion_entrega}
                      onChange={(e) =>
                        setPedidoForm((p) => ({
                          ...p,
                          direccion_entrega: e.target.value,
                        }))
                      }
                      placeholder="Ej. Salón Las Palmas / Calle 60 #240, Col. Centro..."
                      className="w-full rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#1B254B]">
                      Ubicación exacta en Google Maps (Link)
                    </label>
                    <input
                      type="text"
                      inputMode="url"
                      autoComplete="off"
                      value={pedidoForm.ubicacion_mapa}
                      onChange={(e) =>
                        setPedidoForm((p) => ({
                          ...p,
                          ubicacion_mapa: e.target.value,
                        }))
                      }
                      placeholder="https://maps.app.goo.gl/... o https://www.google.com/maps/..."
                      className="w-full rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                    />

                    <div className="mt-2.5 rounded-none border border-[#E6ECF8] bg-[#F4F7FE] p-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>Vista previa de la ubicación de entrega</span>
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleUsarGpsCheckout}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/80 bg-white px-2.5 py-1 text-[10px] font-bold text-[#1B254B] shadow-2xs transition hover:border-[#1652F0] hover:text-[#1652F0]"
                          >
                            <Navigation className="h-3 w-3 shrink-0 text-[#1652F0]" />
                            <span>Usar mi GPS</span>
                          </button>
                          <a
                            href={checkoutMapLocation.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#6D28D9]/12 px-2.5 py-1 text-[10px] font-bold text-[#6D28D9] transition hover:bg-[#6D28D9] hover:text-white"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span>Abrir en Google Maps</span>
                          </a>
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-xl border border-[#E6ECF8] bg-white">
                        <iframe
                          title="Vista previa de la ubicación de entrega"
                          src={checkoutMapLocation.embedUrl}
                          className="h-44 w-full border-0"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>

                      <p className="mt-2 text-[10px] font-medium text-[#4E5A78]">
                        Opcional. Si el paquete debe entregarse en un punto
                        específico, busca el lugar en Google Maps, toca{" "}
                        <strong>Compartir → Copiar enlace</strong> y pégalo aquí.
                        El mapa se actualiza al instante con el enlace o la
                        dirección de entrega.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#1B254B]">
                      Indicaciones o especificaciones de tu pedido (Opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={pedidoForm.mensaje_organizador}
                      onChange={(e) =>
                        setPedidoForm((p) => ({
                          ...p,
                          mensaje_organizador: e.target.value,
                        }))
                      }
                      placeholder="Ej. Horario de entrega, colores, sabores o detalles especiales..."
                      className="w-full rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] p-3 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={enviandoPedido}
                    onClick={() => setCheckoutModal(null)}
                    className="w-full cursor-pointer rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] disabled:opacity-60 sm:w-auto"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoPedido}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-6 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] disabled:opacity-60 sm:w-auto"
                  >
                    <Send className="h-4 w-4 shrink-0" />
                    <span>
                      {enviandoPedido
                        ? "Registrando Pedido..."
                        : `Confirmar Pedido (${formatMXN(totalCheckoutMXN)})`}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
        </Portal>
      )}

      {/* =====================================================================
          FORMULARIO FLOTANTE OBLIGATORIO DE ESTADO Y MUNICIPIO ("NINGÚN EVENTO")
         ===================================================================== */}
      {modalZonaOpen && (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B254B]/55 p-3 backdrop-blur-xs sm:p-4"
          onClick={handleCerrarZonaModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-none border border-white/85 bg-gradient-to-br from-[#EEF3FF]/92 via-white/86 to-[#F3E8FF]/88 p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95),0_24px_60px_rgba(27,37,75,0.26)] ring-1 ring-inset ring-white/60 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#F0F3FA] pb-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[#1652F0]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                    UBICACIÓN REQUERIDA • MISMA ZONA
                  </span>
                  <h3 className="text-sm font-extrabold text-[#1B254B] sm:text-base">
                    Indica tu Estado y Municipio
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCerrarZonaModal}
                className="cursor-pointer rounded-none bg-[#6D28D9] p-1.5 text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)] active:translate-y-0 active:scale-95"
                title="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmarZonaModal} className="mt-4 space-y-4">
              <p className="rounded-xl bg-[#F4F7FE] p-3.5 text-xs font-medium leading-relaxed text-[#6E7891]">
                {eventoActivoId === "__NONE__"
                  ? "Al seleccionar «Ningún Evento», completa obligatoriamente tu Estado y Municipio para mostrarte únicamente productos y servicios con sucursal disponible en tu misma zona."
                  : "Completa el Estado y Municipio de tu evento para mostrarte productos y servicios disponibles en tu misma zona."}
              </p>

              {zonaModalError && (
                <div className="rounded-xl bg-[#FDE8E8] p-3 text-xs font-bold text-[#D94343]">
                  {zonaModalError}
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-extrabold text-[#1B254B]">
                    Estado *
                  </label>
                  <select
                    required
                    value={zonaDraft.estado}
                    onChange={(e) => {
                      setZonaModalError("");
                      setZonaDraft({
                        estado: e.target.value,
                        municipio: "",
                      });
                    }}
                    className="w-full cursor-pointer rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 font-bold text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white"
                  >
                    <option value="">— Selecciona tu Estado —</option>
                    {estadosLista.map((est) => (
                      <option key={est.key} value={est.nombre}>
                        {est.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-extrabold text-[#1B254B]">
                    Municipio *
                  </label>
                  <select
                    required
                    disabled={!zonaDraft.estado}
                    value={zonaDraft.municipio}
                    onChange={(e) => {
                      setZonaModalError("");
                      setZonaDraft((prev) => ({
                        ...prev,
                        municipio: e.target.value,
                      }));
                    }}
                    className="w-full cursor-pointer rounded-xl border border-[#E6ECF8] bg-[#F4F7FE] px-3.5 py-2.5 font-bold text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {zonaDraft.estado
                        ? "— Selecciona tu Municipio —"
                        : "Primero selecciona un Estado"}
                    </option>
                    {municipiosZonaDraft.map((mun) => (
                      <option key={mun} value={mun}>
                        {mun}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-5 flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCerrarZonaModal}
                  className="w-full cursor-pointer rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] sm:w-auto"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Confirmar Zona y Ver Servicios</span>
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
