import { useEffect, useMemo, useState } from "react";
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
  Gift,
  Hourglass,
  Layers,
  MapPin,
  MessageCircle,
  Minus,
  Music,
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

  const [eventoActivoId, setEventoActivoId] = useState(() =>
    selectedEventoId
      ? String(selectedEventoId)
      : eventos[0]?.idevento
      ? String(eventos[0].idevento)
      : ""
  );
  const [estadoFiltro, setEstadoFiltro] = useState("Todos");
  const [soloZonaEvento, setSoloZonaEvento] = useState(false);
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
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 5000);
    } else {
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

  useEffect(() => {
    if (!eventoActivoId && eventos.length > 0) {
      setEventoActivoId(
        selectedEventoId
          ? String(selectedEventoId)
          : String(eventos[0].idevento)
      );
    }
  }, [eventos, selectedEventoId, eventoActivoId]);

  const eventoSeleccionado = useMemo(() => {
    if (!eventoActivoId) return null;
    return (
      eventos.find((e) => String(e.idevento) === String(eventoActivoId)) || null
    );
  }, [eventos, eventoActivoId]);

  const estadosLista = useMemo(
    () =>
      Array.isArray(catalogosMexico?.estados) ? catalogosMexico.estados : [],
    []
  );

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

  // Tarjetas del Menú de Servicios (combina configuración visual + cualquier categoría extra del backend)
  const tarjetasMenuServicios = useMemo(() => {
    const baseList = MENU_SERVICIOS_CONFIG.map((cfg) => {
      const count = paquetes.filter((p) => p.categoria === cfg.categoria).length;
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
        totalOpciones: paquetes.filter((p) => p.categoria === cat).length,
      }));

    return [...baseList, ...extras];
  }, [paquetes, categoriasBackend]);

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

  // Paquetes filtrados dentro de la Vista 2 (Opciones de la categoría elegida)
  const paquetesCategoriaFiltrados = useMemo(() => {
    const estEv = String(
      eventoSeleccionado?.estado_evento || "Ningúno"
    ).toUpperCase();
    const munEv = String(
      eventoSeleccionado?.municipio || "Ningúno"
    ).toUpperCase();

    return paquetes
      .filter((p) => {
        if (
          categoriaSeleccionada &&
          categoriaSeleccionada !== "__ALL__" &&
          p.categoria !== categoriaSeleccionada
        ) {
          return false;
        }
        if (estadoFiltro !== "Todos") {
          const pEst = String(p.estado_cobertura || "Ningúno");
          if (pEst !== "Ningúno" && pEst !== estadoFiltro) return false;
        }
        if (
          soloZonaEvento &&
          estEv &&
          estEv !== "NINGÚNO" &&
          estEv !== "NINGUNO"
        ) {
          const pEst = String(p.estado_cobertura || "Ningúno").toUpperCase();
          if (pEst !== "NINGÚNO" && pEst !== estEv) return false;
        }

        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          String(p.titulo || "").toLowerCase().includes(q) ||
          String(p.categoria || "").toLowerCase().includes(q) ||
          String(p.incluye || "").toLowerCase().includes(q) ||
          String(p.descripcion || "").toLowerCase().includes(q) ||
          String(p.municipio_cobertura || "").toLowerCase().includes(q) ||
          String(p.estado_cobertura || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.es_combo_oficial) !== Boolean(b.es_combo_oficial)) {
          return a.es_combo_oficial ? -1 : 1;
        }
        const score = (item) => {
          const iEst = String(item.estado_cobertura || "").toUpperCase();
          const iMun = String(item.municipio_cobertura || "").toUpperCase();
          if (estEv && estEv !== "NINGÚNO") {
            if (iEst === estEv && munEv !== "NINGÚNO" && iMun === munEv)
              return 3;
            if (iEst === estEv) return 2;
          }
          if (iEst === "NINGÚNO") return 1;
          return 0;
        };
        return score(b) - score(a);
      });
  }, [
    paquetes,
    categoriaSeleccionada,
    estadoFiltro,
    soloZonaEvento,
    searchQuery,
    eventoSeleccionado,
  ]);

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
    setPedidoForm({
      idevento: ev?.idevento ? String(ev.idevento) : "",
      nombre_contacto: user?.username || "",
      telefono_organizador: "",
      direccion_entrega: ev?.lugar || "",
      evento_nombre: ev?.nombre || "",
      tipo_evento: ev?.tipo_evento || "Celebración",
      fecha_evento: ev?.fecha_evento
        ? String(ev.fecha_evento).slice(0, 10)
        : "",
      invitados_estimados: ev?.capacidad ? String(ev.capacidad) : "",
      estado_evento: ev?.estado_evento || "Ningúno",
      municipio_evento: ev?.municipio || "Ningúno",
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
      <div className="rounded-[24px] bg-white p-10 text-center shadow-[0_10px_30px_rgba(30,42,70,0.04)]">
        <p className="inline-flex items-center justify-center gap-2.5 text-sm font-extrabold text-[#5433FF]">
          <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
          <span>Cargando Todo para tu Evento por Recuerdalo.com.mx...</span>
        </p>
      </div>
    );
  }

  if (!habilitado && !isAdminPreview) {
    return (
      <div className="rounded-[24px] border border-[#E2E6F5] bg-white p-10 text-center shadow-[0_10px_30px_rgba(30,42,70,0.04)]">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#6D28D9]" />
        <h3 className="mt-3 text-lg font-extrabold text-[#18192B]">
          Catálogo en Actualización
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#68728D]">
          Estamos actualizando los paquetes y servicios disponibles en
          Recuerdalo.com.mx para tu celebración. Vuelve en unos minutos.
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-5 text-[#18192B]">
      {/* NOTIFICACIONES FLOTANTES */}
      {notice && (
        <div className="fixed right-4 bottom-4 left-4 z-50 rounded-none border-l-4 border-[#16C784] bg-[#18192B] px-4 py-3 text-xs font-bold text-white shadow-2xl sm:left-auto sm:max-w-md">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="fixed right-4 bottom-4 left-4 z-50 rounded-none border-l-4 border-rose-400 bg-rose-950 px-4 py-3 text-xs font-bold text-rose-100 shadow-2xl sm:left-auto sm:max-w-md">
          ⚠️ {errorMsg}
        </div>
      )}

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

      {/* CABECERA ESTILO PROVEEDORES CON ACCESO RÁPIDO AL CARRITO */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-[#EEF0FF] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#5433FF]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Garantía y Coordinación Directa • Recuerdalo.com.mx</span>
            </span>
          </div>
          <h2 className="mt-1.5 truncate text-lg font-extrabold tracking-tight text-[#18192B] sm:text-2xl">
            Todo para tu Evento
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#68728D]">
            Elige una categoría del menú, arma tu carrito o solicita paquetes de
            dulces, lugares, comida y mobiliario directamente con Recuerdalo.com.mx.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 self-start sm:w-auto sm:gap-2.5 sm:self-center">
          <button
            type="button"
            onClick={() => cargarCatalogo()}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none border border-[#D4D8F8] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#18192B] transition hover:border-[#6D28D9]/50 hover:text-[#6D28D9]"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFolderTab("carrito")}
            className="inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] sm:flex-initial"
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
            const fillHex = isTabActive ? "#FFFFFF" : tab.inactiveBg;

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
                    ? "z-20 -mb-px font-extrabold text-[#1E2235] shadow-[0_-4px_12px_rgba(30,42,70,0.04)]"
                    : `${tab.zIndexBase} font-medium text-[#55617C] hover:text-[#1E2235]`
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

        {/* CONTENEDOR GENERAL BLANCO */}
        <div
          className={`rounded-b-[24px] rounded-tr-[24px] bg-white p-3.5 text-[#18192B] shadow-[0_10px_30px_rgba(30,42,70,0.05)] sm:p-6 lg:p-8 ${
            activeFolderTab === "menu"
              ? "rounded-tl-none"
              : "rounded-tl-[16px] sm:rounded-tl-[20px]"
          }`}
        >
          {/* =================================================================
              PESTAÑA 1: MENÚ VISUAL DE CATEGORÍAS -> VISTA DE OPCIONES
             ================================================================= */}
          {activeFolderTab === "menu" && (
            <>
              {categoriaSeleccionada === null ? (
                /* ---------------- PASO 1: VISTA TIPO MENÚ DE SERVICIOS ---------------- */
                <div>
                  <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#EEF0FA] pb-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-[#EEF0FF] text-[#5433FF]">
                        <Layers className="h-5 w-5 stroke-[2.2]" />
                      </div>
                      <div>
                        <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5433FF]">
                          MENÚ DE CATEGORÍAS • RECUERDALO.COM.MX
                        </span>
                        <h3 className="text-sm font-extrabold text-[#18192B] sm:text-lg">
                          ¿Qué necesitas contratar o rentar para tu evento?
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setCategoriaSeleccionada("__ALL__");
                      }}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B21B6] sm:w-fit"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                      <span>Ver Todos los Paquetes ({paquetes.length})</span>
                    </button>
                  </div>

                  {/* Contenedor lavanda estilo Proveedores con tarjetas de 90 grados */}
                  <div className="rounded-none border border-[#D4D8F8] bg-[#E5E8FB]/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:p-5 lg:p-6">
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {tarjetasMenuServicios.map((srv) => {
                        const IconComp = srv.icon;
                        return (
                          <button
                            key={srv.categoria}
                            type="button"
                            onClick={() => {
                              setSearchQuery("");
                              setCategoriaSeleccionada(srv.categoria);
                            }}
                            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-none border-2 border-white bg-white p-5 pr-6 text-left text-[#18192B] shadow-[0_10px_24px_rgba(84,92,175,0.09)] transition-all duration-200 hover:-translate-y-1 hover:border-[#6D28D9]/50 hover:shadow-[0_18px_36px_rgba(84,51,255,0.18)]"
                          >
                            {/* Pestaña lateral derecha de color estilo Proveedores */}
                            <span
                              className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl transition-all duration-200 group-hover:h-24"
                              style={{ backgroundColor: srv.accentBar }}
                            />

                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div
                                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-none ${srv.iconBg}`}
                                >
                                  <IconComp className="h-6 w-6 stroke-[2.1]" />
                                </div>

                                <span
                                  className={`inline-flex shrink-0 items-center px-2.5 py-1 text-[10px] font-extrabold uppercase ${srv.badgeBg}`}
                                >
                                  {srv.totalOpciones > 0
                                    ? `${srv.totalOpciones} opcion${
                                        srv.totalOpciones === 1 ? "" : "es"
                                      }`
                                    : "Explorar"}
                                </span>
                              </div>

                              <h4 className="mt-4 text-sm font-black tracking-tight text-[#18192B] group-hover:text-[#6D28D9] sm:text-base">
                                {srv.tituloMenu}
                              </h4>

                              <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#68728D]">
                                {srv.subtitulo}
                              </p>
                            </div>

                            <div className="mt-4 border-t border-[#EEF0FA] pt-3">
                              <div className="flex flex-wrap gap-1.5">
                                {srv.ejemplos.map((ej) => (
                                  <span
                                    key={ej}
                                    className="bg-[#F4F5FD] px-2 py-0.5 text-[10px] font-bold text-[#4E5470]"
                                  >
                                    • {ej}
                                  </span>
                                ))}
                              </div>

                              <div className="mt-3 inline-flex w-full items-center justify-between bg-[#6D28D9] px-3.5 py-2 text-xs font-semibold text-white transition group-hover:bg-[#5B21B6]">
                                <span>Ver paquetes disponibles</span>
                                <span>→</span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                /* ---------------- PASO 2: VISTA DE OPCIONES DE LA CATEGORÍA SELECCIONADA ---------------- */
                <div className="space-y-5">
                  {/* Barra de regreso al menú + Título de la categoría + Selector de Evento */}
                  <div className="flex flex-col justify-between gap-4 border-b border-[#EEF0FA] pb-4 lg:flex-row lg:items-center">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setCategoriaSeleccionada(null)}
                        className="mb-2.5 inline-flex cursor-pointer items-center gap-2 rounded-none border border-[#D4D8F8] bg-[#F4F5FD] px-3.5 py-2 text-xs font-semibold text-[#18192B] transition hover:border-[#6D28D9] hover:bg-white hover:text-[#6D28D9]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                        <span>Volver al Menú de Servicios</span>
                      </button>

                      <h3 className="text-base font-extrabold text-[#18192B] sm:text-xl">
                        {metaCategoriaActiva.tituloMenu}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#68728D]">
                        {metaCategoriaActiva.subtitulo}
                      </p>
                    </div>

                    {eventos.length > 0 && (
                      <div className="w-full rounded-none border border-[#D4D8F8] bg-[#F4F5FD] p-3 lg:w-80">
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5433FF]">
                          Vincular con mi evento:
                        </label>
                        <select
                          value={eventoActivoId}
                          onChange={(e) => setEventoActivoId(e.target.value)}
                          className="mt-1 w-full rounded-none border border-[#D4D8F8] bg-white px-3 py-2 text-xs font-bold text-[#18192B] outline-none focus:border-[#6D28D9]"
                        >
                          {eventos.map((ev) => (
                            <option key={ev.idevento} value={ev.idevento}>
                              {ev.nombre} (
                              {String(ev.fecha_evento || "").slice(0, 10)})
                            </option>
                          ))}
                        </select>
                        {eventoSeleccionado &&
                          eventoSeleccionado.estado_evento &&
                          eventoSeleccionado.estado_evento !== "Ningúno" && (
                            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-[#5433FF]">
                              <input
                                type="checkbox"
                                checked={soloZonaEvento}
                                onChange={(e) =>
                                  setSoloZonaEvento(e.target.checked)
                                }
                                className="h-3.5 w-3.5 accent-[#6D28D9]"
                              />
                              <span className="truncate">
                                Priorizar disponibles en{" "}
                                {eventoSeleccionado.estado_evento}
                              </span>
                            </label>
                          )}
                      </div>
                    )}
                  </div>

                  {/* Buscador, Filtro por Estado y Cambio rápido de categoría */}
                  <div className="rounded-none border border-[#D4D8F8] bg-[#F4F5FD] p-3.5 sm:p-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                      <div className="relative md:col-span-5">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7E849E]" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Ej. Paquete de 5 bolsas de dulces mix, mobiliario..."
                          className="w-full rounded-none border border-[#D4D8F8] bg-white py-2.5 pr-3.5 pl-9 text-xs font-medium text-[#18192B] outline-none focus:border-[#6D28D9]"
                        />
                      </div>

                      <div className="md:col-span-4">
                        <select
                          value={categoriaSeleccionada}
                          onChange={(e) =>
                            setCategoriaSeleccionada(e.target.value)
                          }
                          className="w-full rounded-none border border-[#D4D8F8] bg-white px-3 py-2.5 text-xs font-semibold text-[#18192B] outline-none focus:border-[#6D28D9]"
                        >
                          <option value="__ALL__">
                            Categoría: Todos los Servicios ({paquetes.length})
                          </option>
                          {tarjetasMenuServicios.map((c) => (
                            <option key={c.categoria} value={c.categoria}>
                              {c.tituloMenu} ({c.totalOpciones})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <select
                          value={estadoFiltro}
                          onChange={(e) => setEstadoFiltro(e.target.value)}
                          className="w-full rounded-none border border-[#D4D8F8] bg-white px-3 py-2.5 text-xs font-semibold text-[#18192B] outline-none focus:border-[#6D28D9]"
                        >
                          <option value="Todos">Cobertura: Todo México</option>
                          {estadosLista.map((est) => (
                            <option key={est.key} value={est.nombre}>
                              {est.nombre}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Cuadrícula de Paquetes de la Categoría Seleccionada */}
                  {paquetesCategoriaFiltrados.length === 0 ? (
                    <div className="rounded-none border border-dashed border-[#C7CEEE] bg-[#F8F9FE] p-10 text-center">
                      <Package className="mx-auto h-10 w-10 text-[#6D28D9]/70" />
                      <h4 className="mt-3 text-sm font-extrabold text-[#18192B] sm:text-base">
                        Aún no hay paquetes publicados en esta selección
                      </h4>
                      <p className="mx-auto mt-1 max-w-md text-xs text-[#68728D]">
                        Prueba eligiendo otra categoría del menú o explorando
                        todos los servicios disponibles en Recuerdalo.com.mx.
                      </p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setCategoriaSeleccionada(null)}
                          className="cursor-pointer rounded-none border border-[#D4D8F8] bg-white px-4 py-2 text-xs font-semibold text-[#18192B] hover:border-[#6D28D9]"
                        >
                          ← Volver al Menú
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setEstadoFiltro("Todos");
                            setSoloZonaEvento(false);
                            setCategoriaSeleccionada("__ALL__");
                          }}
                          className="cursor-pointer rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6]"
                        >
                          Ver Todos los Paquetes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-none border border-[#D4D8F8] bg-[#E5E8FB]/75 p-4 sm:p-5">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {paquetesCategoriaFiltrados.map((paq) => {
                          const coverImg =
                            Array.isArray(paq.fotos) && paq.fotos.length > 0
                              ? paq.fotos[0]
                              : "";
                          const ubicacionTxt =
                            paq.estado_cobertura &&
                            paq.estado_cobertura !== "Ningúno"
                              ? `${
                                  paq.municipio_cobertura &&
                                  paq.municipio_cobertura !== "Ningúno"
                                    ? `${paq.municipio_cobertura}, `
                                    : ""
                                }${paq.estado_cobertura}`
                              : "Cobertura Nacional / Entrega a domicilio";
                          const cantActual = getCantidadCard(paq.idpaquete);

                          return (
                            <div
                              key={paq.idpaquete}
                              className="group relative flex flex-col justify-between overflow-hidden rounded-none border-2 border-white bg-white shadow-[0_10px_24px_rgba(84,92,175,0.09)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_34px_rgba(84,51,255,0.16)]"
                            >
                              {/* Pestaña lateral estilo Proveedores */}
                              <span
                                className={`pointer-events-none absolute top-1/2 right-0 z-10 h-14 w-2 -translate-y-1/2 rounded-l-xl ${
                                  paq.es_combo_oficial
                                    ? "bg-[#C8FF3D]"
                                    : "bg-[#5246F5]"
                                }`}
                              />

                              <div>
                                {/* Imagen del paquete */}
                                <div
                                  onClick={() => abrirDetallePaquete(paq)}
                                  className="relative h-48 w-full cursor-pointer overflow-hidden bg-gradient-to-br from-[#2D3047] to-[#18192B]"
                                >
                                  {coverImg ? (
                                    <img
                                      src={coverImg}
                                      alt={paq.titulo}
                                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center text-white/70">
                                      <ShoppingBag className="h-10 w-10" />
                                      <span className="mt-1 text-[11px] font-bold">
                                        Servicio Oficial Recuerdalo.com.mx
                                      </span>
                                    </div>
                                  )}

                                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                                    <span className="bg-[#18192B]/90 px-2.5 py-1 font-mono text-[10px] font-extrabold text-white">
                                      {paq.folio_paquete}
                                    </span>
                                    <span
                                      className={`px-2.5 py-1 text-[10px] font-extrabold ${
                                        paq.es_combo_oficial
                                          ? "bg-[#D4FF4D] text-[#18192B]"
                                          : "bg-[#16C784] text-white"
                                      }`}
                                    >
                                      {paq.es_combo_oficial
                                        ? "★ Combo Oficial Recuerdalo.com.mx"
                                        : "✓ Disponible por Recuerdalo.com.mx"}
                                    </span>
                                  </div>

                                  {Array.isArray(paq.fotos) &&
                                    paq.fotos.length > 1 && (
                                      <span className="absolute right-3 bottom-3 bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white">
                                        {paq.fotos.length} fotos
                                      </span>
                                    )}
                                </div>

                                {/* Cuerpo del paquete (SIN ningún dato del proveedor) */}
                                <div className="p-4 pr-5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="truncate bg-[#EEF0FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5433FF]">
                                      {paq.categoria}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => abrirDetallePaquete(paq)}
                                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11px] font-bold text-[#6D28D9] hover:underline"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      <span>Ver detalle</span>
                                    </button>
                                  </div>

                                  <h4 className="mt-2 line-clamp-2 text-base font-extrabold text-[#18192B]">
                                    {paq.titulo}
                                  </h4>

                                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#5B617A]">
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5433FF]" />
                                      <span>{ubicacionTxt}</span>
                                    </span>
                                    {paq.capacidad_sugerida && (
                                      <span className="inline-flex items-center gap-1">
                                        <Users className="h-3.5 w-3.5 shrink-0 text-[#0F9D65]" />
                                        <span>{paq.capacidad_sugerida}</span>
                                      </span>
                                    )}
                                  </div>

                                  {paq.incluye && (
                                    <p className="mt-2.5 line-clamp-2 text-xs text-[#68728D]">
                                      <strong className="text-[#18192B]">
                                        Incluye:
                                      </strong>{" "}
                                      {paq.incluye}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Pie de Tarjeta con Precio, Selector de Cantidad, Carrito y Pedido Directo */}
                              <div className="border-t border-[#EEF0FA] bg-[#FAFBFD] p-4 pr-5">
                                <div className="mb-3 flex items-center justify-between gap-2">
                                  <div>
                                    <span className="block text-[10px] font-bold uppercase text-[#68728D]">
                                      Precio Recuerdalo.com.mx
                                    </span>
                                    <span className="text-lg font-black text-[#18192B]">
                                      {formatMXN(paq.precio_publico_final)}
                                    </span>
                                  </div>

                                  {/* Selector de cantidad rápida */}
                                  <div className="inline-flex items-center border border-[#D4D8F8] bg-white">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        cambiarCantidadCard(paq.idpaquete, -1)
                                      }
                                      className="cursor-pointer px-2 py-1.5 text-[#18192B] hover:bg-[#EEF0FF]"
                                      aria-label="Disminuir cantidad"
                                    >
                                      <Minus className="h-3 w-3" />
                                    </button>
                                    <span className="min-w-[28px] text-center text-xs font-extrabold text-[#18192B]">
                                      {cantActual}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        cambiarCantidadCard(paq.idpaquete, 1)
                                      }
                                      className="cursor-pointer px-2 py-1.5 text-[#18192B] hover:bg-[#EEF0FF]"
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
                                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-none border border-[#6D28D9] bg-white px-2.5 py-2.5 text-[11px] font-semibold text-[#6D28D9] transition hover:bg-[#F3E8FF]/60 xl:px-3 xl:text-xs"
                                  >
                                    <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                                    <span>+ Al Carrito</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      abrirPedidoDirecto(paq, cantActual)
                                    }
                                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-none bg-[#6D28D9] px-2.5 py-2.5 text-[11px] font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] xl:px-3 xl:text-xs"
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
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* =================================================================
              PESTAÑA 2: CARRITO DE COMPRAS DEL ORGANIZADOR
             ================================================================= */}
          {activeFolderTab === "carrito" && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 border-b border-[#EEF0FA] pb-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-[#EEF0FF] text-[#5433FF]">
                    <ShoppingCart className="h-5 w-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5433FF]">
                      CARRITO DE SERVICIOS Y PAQUETES
                    </span>
                    <h3 className="text-sm font-extrabold text-[#18192B] sm:text-lg">
                      Mi Carrito de Compras ({totalUnidadesCarrito}{" "}
                      {totalUnidadesCarrito === 1 ? "artículo" : "artículos"})
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveFolderTab("menu")}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-none border border-[#D4D8F8] bg-white px-3.5 py-2 text-xs font-semibold text-[#18192B] hover:border-[#6D28D9]"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>Agregar más servicios</span>
                  </button>
                  {cartItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCartItems([])}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-none border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Vaciar carrito</span>
                    </button>
                  )}
                </div>
              </div>

              {cartItems.length === 0 ? (
                <div className="rounded-none border border-dashed border-[#C7CEEE] bg-[#F8F9FE] p-10 text-center">
                  <ShoppingCart className="mx-auto h-10 w-10 text-[#6D28D9]/65" />
                  <h4 className="mt-3 text-base font-extrabold text-[#18192B]">
                    Tu carrito está vacío
                  </h4>
                  <p className="mx-auto mt-1 max-w-md text-xs text-[#68728D]">
                    Explora el Menú de Servicios para agregar paquetes de dulces,
                    lugares, banquetes, mobiliario o artículos para tu fiesta.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveFolderTab("menu")}
                    className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#5B21B6]"
                  >
                    <ShoppingBag className="h-4 w-4 shrink-0" />
                    <span>Ir al Menú de Servicios</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  <div className="space-y-3 lg:col-span-8">
                    {cartItems.map((item) => {
                      const cant = Math.max(1, Number(item.cantidad) || 1);
                      const subtotal =
                        (Number(item.precio_publico_final) || 0) * cant;
                      return (
                        <div
                          key={item.idpaquete}
                          className="relative flex flex-col justify-between gap-3 rounded-none border border-[#D4D8F8] bg-[#F8F9FE] p-4 pr-5 sm:flex-row sm:items-center"
                        >
                          <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#5246F5]" />

                          <div className="flex min-w-0 items-center gap-3.5">
                            {item.foto ? (
                              <img
                                src={item.foto}
                                alt={item.titulo}
                                className="h-16 w-16 shrink-0 rounded-none border border-[#D4D8F8] object-cover"
                              />
                            ) : (
                              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-none bg-[#2D3047] text-white">
                                <Package className="h-6 w-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <span className="inline-block max-w-full truncate bg-[#EEF0FF] px-2 py-0.5 text-[10px] font-extrabold text-[#5433FF]">
                                {item.folio_paquete} • {item.categoria}
                              </span>
                              <h4 className="mt-1 line-clamp-2 break-words text-sm font-extrabold text-[#18192B] sm:truncate">
                                {item.titulo}
                              </h4>
                              <p className="mt-0.5 text-xs font-medium text-[#68728D]">
                                Precio unitario:{" "}
                                <strong className="text-[#18192B]">
                                  {formatMXN(item.precio_publico_final)}
                                </strong>
                              </p>
                            </div>
                          </div>

                          <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-[#E2E6F5] pt-2.5 sm:w-auto sm:justify-end sm:border-0 sm:pt-0">
                            <div className="inline-flex items-center border border-[#D4D8F8] bg-white">
                              <button
                                type="button"
                                onClick={() =>
                                  actualizarCantidadCarrito(
                                    item.idpaquete,
                                    cant - 1
                                  )
                                }
                                className="cursor-pointer px-2.5 py-1.5 text-[#18192B] hover:bg-[#EEF0FF]"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[34px] text-center text-xs font-extrabold text-[#18192B]">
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
                                className="cursor-pointer px-2.5 py-1.5 text-[#18192B] hover:bg-[#EEF0FF]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="text-right">
                              <span className="block text-[10px] font-bold uppercase text-[#68728D]">
                                Subtotal
                              </span>
                              <strong className="text-sm font-black text-[#18192B]">
                                {formatMXN(subtotal)}
                              </strong>
                            </div>

                            <button
                              type="button"
                              onClick={() => eliminarDelCarrito(item.idpaquete)}
                              className="cursor-pointer border border-rose-200 bg-white p-2 text-rose-600 transition hover:bg-rose-50"
                              title="Quitar del carrito"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Resumen lateral para completar pedido */}
                  <div className="lg:col-span-4">
                    <div className="rounded-none border-2 border-[#D4D8F8] bg-[#E5E8FB]/85 p-5">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5433FF]">
                        RESUMEN DE TU PEDIDO
                      </span>
                      <h4 className="mt-1 text-base font-extrabold text-[#18192B]">
                        Orden directa con Recuerdalo.com.mx
                      </h4>

                      <div className="mt-4 space-y-2 border-y border-white/80 py-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-[#5B617A]">
                            Paquetes / Unidades:
                          </span>
                          <strong className="text-[#18192B]">
                            {totalUnidadesCarrito}
                          </strong>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="font-bold text-[#18192B]">
                            Total Estimado:
                          </span>
                          <strong className="text-base font-black text-[#6D28D9]">
                            {formatMXN(totalMontoCarrito)}
                          </strong>
                        </div>
                      </div>

                      <p className="mt-3 text-[11px] leading-relaxed text-[#5B617A]">
                        <BadgeCheck className="mr-1 inline h-3.5 w-3.5 text-[#0F9D65]" />
                        Nuestro equipo de <strong>Recuerdalo.com.mx</strong>{" "}
                        recibe tu orden completa, confirma agenda y coordina la
                        entrega para tu evento.
                      </p>

                      <button
                        type="button"
                        onClick={abrirPedidoDesdeCarrito}
                        className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-5 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#5B21B6]"
                      >
                        <Send className="h-4 w-4 shrink-0" />
                        <span>Realizar Pedido del Carrito</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =================================================================
              PESTAÑAS 3 Y 4: PEDIDOS EN PROCESO Y COMPRAS REALIZADAS
             ================================================================= */}
          {(activeFolderTab === "en-pedido" ||
            activeFolderTab === "realizadas") && (
            <div className="space-y-5">
              {/* Tarjetas Superiores de Resumen Operativo con MetricRing (idénticas a Proveedores) */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="relative flex items-center justify-between overflow-hidden rounded-none border border-[#E2E6F5] bg-[#F8F9FE] p-4 pr-5">
                  <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#5246F5]" />
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#68728D]">
                      COMPRAS EN PEDIDO / PROCESO
                    </span>
                    <p className="mt-1 text-xl font-black text-[#18192B]">
                      {pedidosEnProceso.length}
                    </p>
                    <span className="text-[11px] font-semibold text-[#5433FF]">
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
                    color="#5246F5"
                    labelText={`${pedidosEnProceso.length}`}
                  />
                </div>

                <div className="relative flex items-center justify-between overflow-hidden rounded-none border border-[#E2E6F5] bg-[#F8F9FE] p-4 pr-5">
                  <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#16C784]" />
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#68728D]">
                      COMPRAS REALIZADAS / CONFIRMADAS
                    </span>
                    <p className="mt-1 text-xl font-black text-[#18192B]">
                      {comprasRealizadas.length}
                    </p>
                    <span className="text-[11px] font-semibold text-[#0F9D65]">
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
                    color="#16C784"
                    labelText={`${comprasRealizadas.length}`}
                  />
                </div>

                <div className="relative flex items-center justify-between overflow-hidden rounded-none border border-[#E2E6F5] bg-[#F8F9FE] p-4 pr-5">
                  <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#6D28D9]" />
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#68728D]">
                      TOTAL REGISTROS DE PEDIDOS
                    </span>
                    <p className="mt-1 text-xl font-black text-[#18192B]">
                      {misSolicitudes.length}
                    </p>
                    <span className="text-[11px] font-semibold text-[#68728D]">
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
                    <div className="rounded-none border border-dashed border-[#C7CEEE] bg-[#F8F9FE] p-10 text-center">
                      <Clock className="mx-auto h-9 w-9 text-[#6D28D9]/65" />
                      <h4 className="mt-3 text-base font-extrabold text-[#18192B]">
                        {activeFolderTab === "en-pedido"
                          ? "No tienes pedidos en proceso actualmente"
                          : "Aún no tienes compras finalizadas registradas"}
                      </h4>
                      <p className="mx-auto mt-1 max-w-md text-xs text-[#68728D]">
                        {activeFolderTab === "en-pedido"
                          ? "Cuando solicites un paquete desde el Menú de Servicios o tu Carrito, verás aquí su folio y avance en tiempo real."
                          : "Una vez que el equipo de Recuerdalo.com.mx confirme y cierre tus pedidos, quedarán archivados aquí con su comprobante de estatus."}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveFolderTab("menu")}
                        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#5B21B6]"
                      >
                        <span>Explorar Menú de Servicios</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {listaActiva.map((ped) => {
                      const esCerrada =
                        ped.estatus_solicitud === "Venta cerrada";
                      const esSeguimiento =
                        ped.estatus_solicitud === "En seguimiento";
                      return (
                        <div
                          key={ped.idsolicitud}
                          className="relative overflow-hidden rounded-none border border-[#D4D8F8] bg-white p-4 pr-6 shadow-[0_6px_18px_rgba(30,42,70,0.04)]"
                        >
                          <span
                            className={`pointer-events-none absolute top-1/2 right-0 h-14 w-2 -translate-y-1/2 rounded-l-xl ${
                              esCerrada
                                ? "bg-[#16C784]"
                                : esSeguimiento
                                ? "bg-[#F59E0B]"
                                : "bg-[#5246F5]"
                            }`}
                          />

                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex min-w-0 items-start gap-3.5">
                              {ped.paquete_foto ? (
                                <img
                                  src={ped.paquete_foto}
                                  alt={ped.paquete_titulo}
                                  className="h-16 w-16 shrink-0 rounded-none border border-[#E2E6F5] object-cover"
                                />
                              ) : (
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-none bg-[#2D3047] text-white">
                                  <ShoppingBag className="h-6 w-6" />
                                </div>
                              )}

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="bg-[#18192B] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                                    {ped.folio}
                                  </span>
                                  {ped.orden_grupo && (
                                    <span className="bg-[#EEF0FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5433FF]">
                                      Orden: {ped.orden_grupo}
                                    </span>
                                  )}
                                  <span className="bg-[#F4F5FD] px-2 py-0.5 text-[10px] font-bold text-[#5B617A]">
                                    {ped.paquete_categoria}
                                  </span>
                                </div>

                                <h4 className="mt-1.5 text-sm font-extrabold text-[#18192B] sm:text-base">
                                  {ped.cantidad}× {ped.paquete_titulo}
                                </h4>

                                <p className="mt-1 text-xs text-[#68728D]">
                                  Solicitado el{" "}
                                  <strong>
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
                                  <p className="mt-0.5 text-[11px] text-[#5B617A]">
                                    Entrega / Lugar:{" "}
                                    <strong>{ped.direccion_entrega}</strong>
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex w-full flex-col items-start gap-1.5 border-t border-[#EEF0FA] pt-2.5 sm:w-auto sm:items-end sm:border-0 sm:pt-0">
                              <span
                                className={`inline-flex max-w-full items-center gap-1 break-words px-3 py-1 text-[11px] font-extrabold ${
                                  esCerrada
                                    ? "bg-[#DCFCE7] text-[#15803D]"
                                    : esSeguimiento
                                    ? "bg-[#FEF3C7] text-[#B45309]"
                                    : "bg-[#EEF0FF] text-[#5433FF]"
                                }`}
                              >
                                {esCerrada
                                  ? "✓ Compra Confirmada / Realizada"
                                  : esSeguimiento
                                  ? "⏳ En Coordinación por Recuerdalo.com.mx"
                                  : "📦 En Pedido • Recibido por Recuerdalo.com.mx"}
                              </span>

                              <div className="text-left sm:text-right">
                                <span className="block text-[10px] font-bold uppercase text-[#68728D]">
                                  Valor del Pedido ({ped.estatus_cobro_cliente})
                                </span>
                                <strong className="text-base font-black text-[#18192B]">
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
                  <div className="border-t border-[#EEF0FA] pt-4">
                    <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-[#68728D]">
                      Pedidos Cancelados / No Procedentes (
                      {pedidosDescartados.length})
                    </h4>
                    <div className="space-y-2">
                      {pedidosDescartados.map((ped) => (
                        <div
                          key={ped.idsolicitud}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-[#E2E6F5] bg-[#F8F9FE] px-4 py-2.5 text-xs opacity-75"
                        >
                          <span>
                            <strong>{ped.folio}</strong> • {ped.cantidad}×{" "}
                            {ped.paquete_titulo}
                          </span>
                          <span className="bg-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold text-rose-700">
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
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#18192B]/75 p-2 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setDetallePaquete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-none border-2 border-white bg-white p-4 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#EEF0FA] pb-4">
              <div>
                <span className="inline-block bg-[#EEF0FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5433FF]">
                  {detallePaquete.folio_paquete} • {detallePaquete.categoria}
                </span>
                <h3 className="mt-1 text-lg font-extrabold text-[#18192B] sm:text-xl">
                  {detallePaquete.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetallePaquete(null)}
                className="cursor-pointer border border-[#E2E6F5] p-1.5 text-[#68728D] hover:bg-[#F4F5FD] hover:text-[#18192B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {Array.isArray(detallePaquete.fotos) &&
              detallePaquete.fotos.length > 0 && (
                <div className="mt-4">
                  <div className="relative h-60 w-full overflow-hidden rounded-none bg-[#18192B] sm:h-72">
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
                          className="absolute top-1/2 left-3 -translate-y-1/2 cursor-pointer bg-black/65 p-2 text-white hover:bg-black/85"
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
                          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer bg-black/65 p-2 text-white hover:bg-black/85"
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
                          className={`h-14 w-20 shrink-0 cursor-pointer rounded-none border-2 object-cover ${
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

            <div className="mt-4 space-y-3 text-xs text-[#18192B]">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#E5E8FB]/85 p-4">
                <div>
                  <span className="block text-[10px] font-extrabold uppercase text-[#5433FF]">
                    Precio Oficial en Recuerdalo.com.mx
                  </span>
                  <strong className="text-xl font-black text-[#18192B]">
                    {formatMXN(detallePaquete.precio_publico_final)}
                  </strong>
                </div>
                {detallePaquete.capacidad_sugerida && (
                  <span className="bg-white px-3 py-1.5 font-bold text-[#18192B] shadow-2xs">
                    {detallePaquete.capacidad_sugerida}
                  </span>
                )}
              </div>

              {detallePaquete.incluye && (
                <div>
                  <h4 className="font-extrabold text-[#18192B]">
                    ¿Qué incluye este paquete?
                  </h4>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-[#5B617A]">
                    {detallePaquete.incluye}
                  </p>
                </div>
              )}

              {detallePaquete.descripcion && (
                <div>
                  <h4 className="font-extrabold text-[#18192B]">
                    Detalles y especificaciones
                  </h4>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-[#5B617A]">
                    {detallePaquete.descripcion}
                  </p>
                </div>
              )}

              <p className="border-l-4 border-[#16C784] bg-[#E8FBF3] p-3 text-[11px] font-semibold text-[#065F46]">
                <BadgeCheck className="mr-1 inline h-4 w-4 text-[#0F9D65]" />
                Servicio respaldado y coordinado integralmente por{" "}
                <strong>Recuerdalo.com.mx</strong>.
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDetallePaquete(null)}
                className="w-full cursor-pointer rounded-none border border-[#D4D8F8] bg-white px-4 py-2.5 text-xs font-semibold text-[#18192B] sm:w-auto"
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
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none border border-[#6D28D9] bg-white px-4 py-2.5 text-xs font-semibold text-[#6D28D9] hover:bg-[#F3E8FF]/60 sm:w-auto"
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
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#5B21B6] sm:w-auto"
              >
                <Send className="h-4 w-4 shrink-0" />
                <span>Realizar Pedido Ahora</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          FORMULARIO FLOTANTE PARA REALIZAR PEDIDO (INDIVIDUAL O CARRITO)
         ===================================================================== */}
      {checkoutModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#18192B]/75 p-2 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => !enviandoPedido && setCheckoutModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-none border-2 border-white bg-white p-4 shadow-2xl sm:p-7"
          >
            {resultadoPedido ? (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#DCFCE7] text-[#15803D]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <span className="mt-3 inline-block bg-[#EEF0FF] px-3 py-1 font-mono text-xs font-extrabold text-[#5433FF]">
                  Folio de Pedido: {resultadoPedido.folio}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-[#18192B]">
                  ¡Tu Pedido fue Registrado en Recuerdalo.com.mx!
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5B617A]">
                  Hemos recibido tu orden por{" "}
                  <strong>{formatMXN(resultadoPedido.totalOrdenMXN)}</strong>.
                  Nuestro equipo de administración ya cuenta con los detalles de
                  tu pedido y se comunicará contigo para confirmar la entrega.
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                  {resultadoPedido.whatsappUrl && (
                    <a
                      href={resultadoPedido.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-none bg-[#059669] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#047857]"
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
                    className="cursor-pointer rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#5B21B6]"
                  >
                    Ver mis Pedidos en Proceso
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmarPedidoFlotante}>
                <div className="flex items-start justify-between gap-3 border-b border-[#EEF0FA] pb-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5433FF]">
                      ORDEN DE COMPRA / SERVICIO • RECUERDALO.COM.MX
                    </span>
                    <h3 className="text-base font-extrabold text-[#18192B] sm:text-lg">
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
                    className="cursor-pointer border border-[#E2E6F5] p-1.5 text-[#68728D] hover:bg-[#F4F5FD]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Resumen de los artículos solicitados */}
                <div className="mt-4 rounded-none border border-[#D4D8F8] bg-[#E5E8FB]/70 p-3.5 text-xs">
                  <div className="space-y-2">
                    {itemsEnCheckout.map((it) => (
                      <div
                        key={it.idpaquete}
                        className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 sm:flex-nowrap"
                      >
                        <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                          <strong className="block break-words text-[#18192B] sm:truncate">
                            {it.titulo}
                          </strong>
                          <span className="text-[11px] text-[#68728D]">
                            {formatMXN(it.precio_publico_final)} c/u
                          </span>
                        </div>

                        {checkoutModal.type === "single" ? (
                          <div className="inline-flex items-center border border-[#D4D8F8] bg-[#F8F9FE]">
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
                              className="cursor-pointer px-2 py-1 hover:bg-[#EEF0FF]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[28px] text-center font-extrabold text-[#18192B]">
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
                              className="cursor-pointer px-2 py-1 hover:bg-[#EEF0FF]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="font-extrabold text-[#5433FF]">
                            ×{it.cantidad}
                          </span>
                        )}

                        <strong className="shrink-0 font-black text-[#18192B]">
                          {formatMXN(
                            (Number(it.precio_publico_final) || 0) *
                              (Number(it.cantidad) || 1)
                          )}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-white pt-2.5 text-sm">
                    <span className="font-bold text-[#18192B]">
                      Valor Total del Pedido:
                    </span>
                    <strong className="text-base font-black text-[#6D28D9]">
                      {formatMXN(totalCheckoutMXN)}
                    </strong>
                  </div>
                </div>

                {/* Campos de contacto y entrega del organizador */}
                <div className="mt-4 space-y-3.5 text-xs">
                  {eventos.length > 0 && (
                    <div>
                      <label className="mb-1 block font-bold text-[#18192B]">
                        Asociar a uno de mis eventos (Opcional)
                      </label>
                      <select
                        value={pedidoForm.idevento}
                        onChange={(e) =>
                          handleSeleccionarEventoEnModal(e.target.value)
                        }
                        className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3.5 py-2.5 font-semibold text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                      >
                        <option value="">
                          — Pedido independiente / Otro evento —
                        </option>
                        {eventos.map((ev) => (
                          <option key={ev.idevento} value={ev.idevento}>
                            {ev.nombre} (
                            {String(ev.fecha_evento || "").slice(0, 10)})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#18192B]">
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
                        className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3.5 py-2.5 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#18192B]">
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
                        className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3.5 py-2.5 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#18192B]">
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
                        className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3.5 py-2.5 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#18192B]">
                        Invitados Estimados
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={pedidoForm.invitados_estimados}
                        onChange={(e) =>
                          setPedidoForm((p) => ({
                            ...p,
                            invitados_estimados: e.target.value,
                          }))
                        }
                        placeholder="Ej. 80"
                        className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3.5 py-2.5 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#18192B]">
                        Nombre del Evento
                      </label>
                      <input
                        type="text"
                        value={pedidoForm.evento_nombre}
                        onChange={(e) =>
                          setPedidoForm((p) => ({
                            ...p,
                            evento_nombre: e.target.value,
                          }))
                        }
                        placeholder="Ej. Fiesta de Cumpleaños / Boda"
                        className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3.5 py-2.5 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#18192B]">
                        Estado de Entrega / Evento
                      </label>
                      <select
                        value={pedidoForm.estado_evento}
                        onChange={(e) =>
                          setPedidoForm((p) => ({
                            ...p,
                            estado_evento: e.target.value,
                          }))
                        }
                        className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3 py-2.5 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                      >
                        <option value="Ningúno">Seleccionar Estado...</option>
                        {estadosLista.map((est) => (
                          <option key={est.key} value={est.nombre}>
                            {est.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#18192B]">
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
                      className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] px-3.5 py-2.5 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#18192B]">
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
                      className="w-full rounded-none border border-[#D4D8F8] bg-[#F8F9FE] p-3 text-[#18192B] outline-none focus:border-[#6D28D9] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={enviandoPedido}
                    onClick={() => setCheckoutModal(null)}
                    className="w-full cursor-pointer rounded-none border border-[#D4D8F8] bg-white px-4 py-2.5 text-xs font-semibold text-[#18192B] sm:w-auto"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoPedido}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#5B21B6] disabled:opacity-60 sm:w-auto"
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
      )}
    </div>
  );
}
