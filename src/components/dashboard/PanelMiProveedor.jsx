import { useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Bell,
  Building2,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  DollarSign,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Handshake,
  Hourglass,
  Image as ImageIcon,
  Info,
  Lock,
  MapPin,
  Menu,
  MessageSquare,
  Navigation,
  Package,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import catalogosMexico from "../../utils/catalogosMexico.json";
import { useGoogleMapsLocation } from "../../utils/googleMaps.js";
import { cleanFeedbackMessage } from "../../utils/feedback.js";
import NotificationModal from "../NotificationModal.jsx";
import Portal from "../Portal.jsx";
import {
  getMiPerfilProveedorRequest,
  guardarMiPerfilProveedorRequest,
  getDocumentoProveedorUrl,
  crearPaqueteProveedorRequest,
  actualizarPaqueteProveedorRequest,
  responderPropuestaPaqueteRequest,
  eliminarPaqueteProveedorRequest,
} from "../../api/proveedores.js";

const DEFAULT_CATEGORIAS = [
  "Espacios, Quintas y Albercas",
  "Mesas de Dulces y Postres",
  "Utilería, Vasos y Artículos de Fiesta",
  "Mobiliario, Carpas e Inflables",
  "Banquetes, Taquizas y Bebidas",
  "DJ, Audio, Foto y Animación",
  "Decoración, Globos y Flores",
  "Paquetes Integrales Todo en Uno",
];

const UBICACION_MAPA_POR_DEFECTO =
  "https://maps.app.goo.gl/XoBDsX8uojksuA489";

function compressImageFileToWebP(file, maxSide = 1280, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Archivo de imagen no válido."));
      img.onload = () => {
        const srcW = img.naturalWidth || img.width || 1;
        const srcH = img.naturalHeight || img.height || 1;
        const scale =
          Math.max(srcW, srcH) > maxSide ? maxSide / Math.max(srcW, srcH) : 1;
        const dstW = Math.max(1, Math.round(srcW * scale));
        const dstH = Math.max(1, Math.round(srcH * scale));
        const canvas = document.createElement("canvas");
        canvas.width = dstW;
        canvas.height = dstH;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, dstW, dstH);
        }
        let out = canvas.toDataURL("image/webp", quality);
        if (!out.startsWith("data:image/webp")) {
          out = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function readDocumentFilePayload(file) {
  const isPdf =
    file.type === "application/pdf" ||
    String(file.name || "")
      .toLowerCase()
      .endsWith(".pdf");

  if (isPdf) {
    if (file.size > 12 * 1024 * 1024) {
      return Promise.reject(
        new Error("El archivo PDF supera el límite máximo de 12 MB.")
      );
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer el PDF."));
      reader.onload = () =>
        resolve({
          dataUrl: reader.result,
          fileName: file.name || "documento.pdf",
        });
      reader.readAsDataURL(file);
    });
  }

  return compressImageFileToWebP(file, 1600, 0.86).then((webpUrl) => ({
    dataUrl: webpUrl,
    fileName: file.name || "documento.webp",
  }));
}

const EMPTY_REFERENCIAS = [
  {
    nombre_contacto: "",
    numero_contacto: "",
    correo_contacto: "",
    nombre_empresa: "",
  },
  {
    nombre_contacto: "",
    numero_contacto: "",
    correo_contacto: "",
    nombre_empresa: "",
  },
];

function createEmptySucursal(index = 0) {
  return {
    idsucursal: null,
    nombre_sucursal: index === 0 ? "Sucursal Principal" : `Sucursal ${index + 1}`,
    estado: "Ningúno",
    municipio: "Ningúno",
    ubicacion_mapa: "",
    direccion: "",
  };
}

function getInfoComercialMeta(estatus) {
  switch (estatus) {
    case "Validado Correctamente":
      return {
        label: "Validado Correctamente",
        badgeClass: "bg-[#DDF7EC] text-[#17875D]",
        panelClass:
          "border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white/70 to-white/50",
        iconClass: "bg-[#DDF7EC] text-[#17875D]",
        descripcion:
          "Tu Información Comercial fue validada por Recuerdalo.com.mx. La creación y edición de paquetes de servicios y productos está desbloqueada.",
      };
    case "Pendiente por Validar":
      return {
        label: "Pendiente por Validar",
        badgeClass: "bg-[#EEF3FF] text-[#1652F0]",
        panelClass:
          "border-[#C7D7FE] bg-gradient-to-br from-[#EEF3FF]/90 via-white/70 to-white/50",
        iconClass: "bg-[#EEF3FF] text-[#1652F0]",
        descripcion:
          "Recibimos tu Información Comercial. El equipo de Recuerdalo.com.mx la revisará manualmente y, cuando la valide, se desbloqueará la creación de paquetes.",
      };
    case "Información no Válida":
      return {
        label: "Información no Válida",
        badgeClass: "bg-rose-100 text-rose-700",
        panelClass:
          "border-rose-200 bg-gradient-to-br from-rose-50/90 via-white/70 to-white/50",
        iconClass: "bg-rose-100 text-rose-600",
        descripcion:
          "El administrador no validó tu Información Comercial. Revisa las observaciones, corrige los datos o documentos y vuelve a enviarla para su validación.",
      };
    case "Pendiente por Enviar":
    default:
      return {
        label: "Pendiente por Enviar",
        badgeClass: "bg-amber-100 text-amber-800",
        panelClass:
          "border-amber-200 bg-gradient-to-br from-amber-50/90 via-white/70 to-white/50",
        iconClass: "bg-amber-100 text-amber-700",
        descripcion:
          "Sube tu documentación obligatoria y captura tus 2 referencias comerciales, luego guarda tu perfil. Esta información no es obligatoria para guardar, pero sí para que Recuerdalo.com.mx la valide y se desbloquee la creación de paquetes.",
      };
  }
}

function SucursalMapaPreview({
  index,
  nombreSucursal,
  linkMap,
  direccion,
  onApplyLink,
}) {
  const [gpsNotice, setGpsNotice] = useState("");
  const ubicacionUsuario =
    String(linkMap || "").trim() || String(direccion || "").trim();
  const mapInput = ubicacionUsuario || UBICACION_MAPA_POR_DEFECTO;
  const mapLocation = useGoogleMapsLocation(
    ubicacionUsuario ? nombreSucursal : "",
    mapInput
  );
  const searchQuery =
    String(direccion || "").trim() || String(nombreSucursal || "").trim();

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsNotice("Tu navegador no soporta geolocalización.");
      return;
    }
    setGpsNotice("Obteniendo tu ubicación...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(
          6
        )},${pos.coords.longitude.toFixed(6)}`;
        onApplyLink(`https://www.google.com/maps?q=${coords}`);
        setGpsNotice(
          "Link generado con tu GPS. Puedes ajustarlo o reemplazarlo manualmente."
        );
      },
      () => {
        setGpsNotice(
          "No se pudo obtener el GPS. Busca tu dirección en Google Maps y pega el enlace."
        );
      }
    );
  };

  return (
    <div className="mt-3.5 rounded-none border border-white/80 bg-gradient-to-br from-white/60 via-white/45 to-[#EEF3FF]/50 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span>Vista previa del mapa · Sucursal #{index + 1}</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/80 bg-white px-2.5 py-1 text-[10px] font-bold text-[#1B254B] shadow-2xs transition hover:border-[#1652F0] hover:text-[#1652F0]"
          >
            <Navigation className="h-3 w-3 shrink-0 text-[#1652F0]" />
            <span>Usar mi GPS</span>
          </button>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              searchQuery || "Mi negocio"
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#1652F0]/12 px-2.5 py-1 text-[10px] font-bold text-[#1652F0] transition hover:bg-[#1652F0] hover:text-white"
          >
            <Search className="h-3 w-3 shrink-0" />
            <span>Buscar en Google Maps</span>
          </a>
          <a
            href={mapLocation.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#6D28D9]/12 px-2.5 py-1 text-[10px] font-bold text-[#6D28D9] transition hover:bg-[#6D28D9] hover:text-white"
          >
            <ExternalLink className="h-3 w-3 shrink-0" />
            <span>Abrir ubicación</span>
          </a>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/80 bg-white shadow-2xs">
        <iframe
          title={`Vista previa del mapa de la sucursal ${index + 1}`}
          src={mapLocation.embedUrl}
          className="h-44 w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <p className="mt-2 text-[10px] font-medium text-[#4E5A78]">
        Busca tu negocio en Google Maps, toca <strong>Compartir → Copiar enlace</strong> y pégalo en el campo «Ubicación (Link Map)». El mapa se actualiza al instante con el enlace o la dirección capturada.
      </p>

      {gpsNotice && (
        <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#17875D]">
          <Check className="h-3 w-3 shrink-0" />
          <span>{gpsNotice}</span>
        </p>
      )}
    </div>
  );
}

function formatMXN(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  });
}

/**
 * Anillo circular de progreso estilo dashboard de referencia
 */
function MetricRing({ percent = 0, color = "#1652F0", labelText, textColor }) {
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
          stroke="#E6ECF8"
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
        style={{ color: textColor || "#1B254B" }}
      >
        {labelText}
      </span>
    </div>
  );
}

export default function PanelMiProveedor({
  onDataChanged,
  activeTabProp,
  onTabChange,
  triggerNuevoPaquete = 0,
  onOpenMobileSidebar,
}) {
  const [loading, setLoading] = useState(true);
  const [savingPerfil, setSavingPerfil] = useState(false);
  const [savingPaquete, setSavingPaquete] = useState(false);
  const [respondingId, setRespondingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [busqueda, setBusqueda] = useState("");

  // Pestaña activa estilo carpeta curva: "perfil" | "paquetes" | "historial"
  // Nota: "Finanzas y Actividad" permanece deshabilitado por el momento según indicación.
  const [internalActiveTab, setInternalActiveTab] = useState("perfil");
  const activeTab = activeTabProp || internalActiveTab;

  const setActiveTab = (nextTab) => {
    setInternalActiveTab(nextTab);
    if (typeof onTabChange === "function") {
      onTabChange(nextTab);
    }
  };

  const [registrado, setRegistrado] = useState(false);
  const [sucursalesGuardadas, setSucursalesGuardadas] = useState([]);
  const [categorias, setCategorias] = useState(DEFAULT_CATEGORIAS);
  const [paquetes, setPaquetes] = useState([]);
  const [ventasAsignadas, setVentasAsignadas] = useState([]);
  const tieneSucursal = sucursalesGuardadas.length > 0;
  const [metricas, setMetricas] = useState({
    totalPaquetes: 0,
    paquetesAcordados: 0,
    propuestasPendientes: 0,
    totalVistas: 0,
    totalSolicitudes: 0,
    ventasCerradas: 0,
    totalRecibidoProveedor: 0,
    saldoPorRecibir: 0,
  });

  const [perfilForm, setPerfilForm] = useState({
    idproveedor: null,
    tipo_persona: "fisica",
    nombre_comercial: "",
    categoria_principal: DEFAULT_CATEGORIAS[0],
    descripcion: "",
    telefono_whatsapp: "",
    redes_sociales: "",
    estado_cobertura: "Ningúno",
    municipio_cobertura: "Ningúno",
    cobertura_notas: "",
    logo_url: "",
    estatus_perfil: "En revisión",
    estatus_info_comercial: "Pendiente por Enviar",
    observaciones_info_comercial: "",
    info_comercial_faltantes: [],
    notas_admin: "",
    activo_proveedor: true,
    sucursales: [createEmptySucursal(0)],
    referencias_comerciales: EMPTY_REFERENCIAS.map((r) => ({ ...r })),
  });

  const infoComercialValidada =
    perfilForm.estatus_info_comercial === "Validado Correctamente";
  const infoMeta = getInfoComercialMeta(perfilForm.estatus_info_comercial);
  const puedeCrearPaquetes =
    registrado && tieneSucursal && infoComercialValidada;

  const mensajeBloqueoPaquetes = () => {
    if (!tieneSucursal) {
      return "Para crear paquetes de servicios o productos primero debes completar tu Perfil y registrar por lo menos una sucursal (Estado/Municipio, Ubicación Link Map y Dirección).";
    }
    if (!infoComercialValidada) {
      if (perfilForm.estatus_info_comercial === "Pendiente por Validar") {
        return "Tu Información Comercial está «Pendiente por Validar» por el equipo de Recuerdalo.com.mx. La creación de paquetes se desbloqueará cuando sea validada.";
      }
      if (perfilForm.estatus_info_comercial === "Información no Válida") {
        return "Tu Información Comercial fue marcada como «Información no Válida». Revisa las observaciones del administrador en tu Perfil, corrige y envíala de nuevo.";
      }
      return "Tu Información Comercial (documentación obligatoria y 2 referencias comerciales) está «Pendiente por Enviar». Súbela y guárdala en tu Perfil para que sea validada.";
    }
    return "";
  };

  const [docsGuardados, setDocsGuardados] = useState({
    constancia_fiscal: { cargado: false },
    acta_constitutiva: { cargado: false },
    comprobante_domicilio: { cargado: false },
  });

  const [nuevosDocumentos, setNuevosDocumentos] = useState({
    constancia_fiscal: null,
    acta_constitutiva: null,
    comprobante_domicilio: null,
  });

  const [showPaqueteModal, setShowPaqueteModal] = useState(false);
  const [editingPaqueteId, setEditingPaqueteId] = useState(null);
  const [paqueteForm, setPaqueteForm] = useState({
    titulo: "",
    categoria: DEFAULT_CATEGORIAS[0],
    sucursal_seleccion: "ALL",
    capacidad_sugerida: "",
    precio_base_proveedor: "",
    incluye: "",
    descripcion: "",
    fotos: [],
  });

  const [ajusteAbiertoId, setAjusteAbiertoId] = useState(null);
  const [comentarioAjuste, setComentarioAjuste] = useState("");

  const logoInputRef = useRef(null);
  const fotosInputRef = useRef(null);

  const showToast = (msg, isError = false) => {
    if (isError) {
      setNotice("");
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 5000);
    } else {
      setErrorMsg("");
      setNotice(msg);
      setTimeout(() => setNotice(""), 4500);
    }
  };

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const { data } = await getMiPerfilProveedorRequest();
      if (
        Array.isArray(data?.categoriasDisponibles) &&
        data.categoriasDisponibles.length > 0
      ) {
        setCategorias(data.categoriasDisponibles);
      }
      setRegistrado(Boolean(data?.registrado));
      const sucsApi = Array.isArray(data?.sucursales) ? data.sucursales : [];
      setSucursalesGuardadas(sucsApi);
      if (data?.perfil) {
        const refsApi = Array.isArray(data.perfil.referencias_comerciales)
          ? data.perfil.referencias_comerciales
          : [];
        const sucursalesIniciales =
          sucsApi.length > 0
            ? sucsApi.map((s, idx) => ({
                idsucursal: s.idsucursal || null,
                nombre_sucursal:
                  s.nombre_sucursal ||
                  (idx === 0 ? "Sucursal Principal" : `Sucursal ${idx + 1}`),
                estado: s.estado || "Ningúno",
                municipio: s.municipio || "Ningúno",
                ubicacion_mapa: s.ubicacion_mapa || "",
                direccion: s.direccion || "",
              }))
            : [
                {
                  ...createEmptySucursal(0),
                  estado: data.perfil.estado_cobertura || "Ningúno",
                  municipio: data.perfil.municipio_cobertura || "Ningúno",
                },
              ];

        setPerfilForm({
          idproveedor: data.perfil.idproveedor || null,
          tipo_persona:
            data.perfil.tipo_persona === "moral" ? "moral" : "fisica",
          nombre_comercial: data.perfil.nombre_comercial || "",
          categoria_principal:
            data.perfil.categoria_principal || DEFAULT_CATEGORIAS[0],
          descripcion: data.perfil.descripcion || "",
          telefono_whatsapp: data.perfil.telefono_whatsapp || "",
          redes_sociales: data.perfil.redes_sociales || "",
          estado_cobertura: data.perfil.estado_cobertura || "Ningúno",
          municipio_cobertura: data.perfil.municipio_cobertura || "Ningúno",
          cobertura_notas: data.perfil.cobertura_notas || "",
          logo_url: data.perfil.logo_url || "",
          estatus_perfil: data.perfil.estatus_perfil || "En revisión",
          estatus_info_comercial:
            data.perfil.estatus_info_comercial || "Pendiente por Enviar",
          observaciones_info_comercial:
            data.perfil.observaciones_info_comercial || "",
          info_comercial_faltantes: Array.isArray(
            data.perfil.info_comercial_faltantes
          )
            ? data.perfil.info_comercial_faltantes
            : [],
          notas_admin: data.perfil.notas_admin || "",
          activo_proveedor: data.perfil.activo_proveedor !== false,
          sucursales: sucursalesIniciales,
          referencias_comerciales: [0, 1].map((idx) => ({
            nombre_contacto: refsApi[idx]?.nombre_contacto || "",
            numero_contacto: refsApi[idx]?.numero_contacto || "",
            correo_contacto: refsApi[idx]?.correo_contacto || "",
            nombre_empresa: refsApi[idx]?.nombre_empresa || "",
          })),
        });
        if (data.perfil.documentos) {
          setDocsGuardados({
            constancia_fiscal: data.perfil.documentos.constancia_fiscal || {
              cargado: false,
            },
            acta_constitutiva: data.perfil.documentos.acta_constitutiva || {
              cargado: false,
            },
            comprobante_domicilio: data.perfil.documentos
              .comprobante_domicilio || { cargado: false },
          });
        }
      }
      setPaquetes(Array.isArray(data?.paquetes) ? data.paquetes : []);
      setVentasAsignadas(
        Array.isArray(data?.ventasAsignadas) ? data.ventasAsignadas : []
      );
      if (data?.metricas) {
        setMetricas((prev) => ({ ...prev, ...data.metricas }));
      }
      if (typeof onDataChanged === "function") {
        onDataChanged(data);
      }
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "No se pudo cargar la información de tu perfil de proveedor.",
        true
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!triggerNuevoPaquete || loading) return;
    if (!puedeCrearPaquetes) {
      setActiveTab("perfil");
      showToast(mensajeBloqueoPaquetes(), true);
      return;
    }
    setActiveTab("paquetes");
    abrirNuevoPaquete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerNuevoPaquete]);

  const estadosLista = useMemo(
    () =>
      Array.isArray(catalogosMexico?.estados) ? catalogosMexico.estados : [],
    []
  );

  const getMunicipiosPorEstado = (estadoNombre) => {
    if (!estadoNombre || estadoNombre === "Ningúno") return [];
    return catalogosMexico?.municipiosPorEstado?.[estadoNombre] || [];
  };

  const paquetesFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return paquetes;
    return paquetes.filter(
      (p) =>
        String(p.titulo || "")
          .toLowerCase()
          .includes(q) ||
        String(p.categoria || "")
          .toLowerCase()
          .includes(q) ||
        String(p.estatus_acuerdo || "")
          .toLowerCase()
          .includes(q)
    );
  }, [paquetes, busqueda]);

  const ventasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return ventasAsignadas;
    return ventasAsignadas.filter(
      (v) =>
        String(v.folio || "")
          .toLowerCase()
          .includes(q) ||
        String(v.paquete_titulo || "")
          .toLowerCase()
          .includes(q) ||
        String(v.estatus_liquidacion_proveedor || "")
          .toLowerCase()
          .includes(q)
    );
  }, [ventasAsignadas, busqueda]);

  // Cálculos derivados para el Resumen Operativo (mostrado dentro de "Historial de Ventas")
  const resumenOperativo = useMemo(() => {
    const enRevisionCount = paquetes.filter(
      (p) => p.estatus_acuerdo === "En revisión"
    ).length;

    const pctActivos =
      metricas.totalPaquetes > 0
        ? Math.round(
            ((Number(metricas.paquetesAcordados) || 0) /
              Number(metricas.totalPaquetes)) *
              100
          )
        : 0;

    const pctPropuestas =
      metricas.totalPaquetes > 0
        ? Math.round(
            ((Number(metricas.propuestasPendientes) || 0) /
              Number(metricas.totalPaquetes)) *
              100
          )
        : 0;

    const pctConversion =
      metricas.totalSolicitudes > 0
        ? Math.round(
            ((Number(metricas.ventasCerradas) || 0) /
              Number(metricas.totalSolicitudes)) *
              100
          )
        : 0;

    return {
      enRevisionCount,
      pctActivos,
      pctPropuestas,
      pctConversion,
    };
  }, [metricas, paquetes]);

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (logoInputRef.current) logoInputRef.current.value = "";
    if (!file) return;
    try {
      const optimized = await compressImageFileToWebP(file, 600, 0.85);
      setPerfilForm((p) => ({ ...p, logo_url: optimized }));
      showToast("✓ Imagen del negocio cargada. Recuerda guardar los cambios.");
    } catch (err) {
      showToast(err.message || "Error al procesar la imagen.", true);
    }
  };

  const handleUploadFotosPaquete = async (e) => {
    const files = Array.from(e.target.files || []);
    if (fotosInputRef.current) fotosInputRef.current.value = "";
    if (files.length === 0) return;

    const cupoRestante = Math.max(0, 4 - paqueteForm.fotos.length);
    if (cupoRestante === 0) {
      showToast("Máximo 4 fotografías por paquete.", true);
      return;
    }

    try {
      const seleccion = files.slice(0, cupoRestante);
      const nuevas = [];
      for (const f of seleccion) {
        const webp = await compressImageFileToWebP(f, 1280, 0.84);
        nuevas.push(webp);
      }
      setPaqueteForm((p) => ({
        ...p,
        fotos: [...p.fotos, ...nuevas].slice(0, 4),
      }));
    } catch (err) {
      showToast(err.message || "Error al procesar las fotos del paquete.", true);
    }
  };

  const handleSeleccionarDocumento = async (docKey, e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const payload = await readDocumentFilePayload(file);
      setNuevosDocumentos((prev) => ({
        ...prev,
        [docKey]: payload,
      }));
      showToast(`✓ Documento "${payload.fileName}" listo para guardar.`);
    } catch (err) {
      showToast(err.message || "Error al adjuntar el documento.", true);
    }
  };

  const handleActualizarReferencia = (idx, field, value) => {
    setPerfilForm((prev) => {
      const nextRefs = [...(prev.referencias_comerciales || EMPTY_REFERENCIAS)];
      nextRefs[idx] = {
        ...nextRefs[idx],
        [field]: value,
      };
      return {
        ...prev,
        referencias_comerciales: nextRefs,
      };
    });
  };

  const handleActualizarSucursal = (idx, field, value) => {
    setPerfilForm((prev) => {
      const nextSucs = Array.isArray(prev.sucursales)
        ? [...prev.sucursales]
        : [createEmptySucursal(0)];
      const updated = {
        ...nextSucs[idx],
        [field]: value,
      };
      if (field === "estado") {
        updated.municipio = "Ningúno";
      }
      nextSucs[idx] = updated;
      return {
        ...prev,
        sucursales: nextSucs,
      };
    });
  };

  const handleAgregarSucursal = () => {
    setPerfilForm((prev) => {
      const curr = Array.isArray(prev.sucursales) ? prev.sucursales : [];
      return {
        ...prev,
        sucursales: [...curr, createEmptySucursal(curr.length)],
      };
    });
  };

  const handleEliminarSucursal = (idx) => {
    setPerfilForm((prev) => {
      const curr = Array.isArray(prev.sucursales) ? prev.sucursales : [];
      if (curr.length <= 1) return prev;
      return {
        ...prev,
        sucursales: curr.filter((_, i) => i !== idx),
      };
    });
  };

  const handleGuardarPerfil = async (e) => {
    e.preventDefault();
    const sucs = Array.isArray(perfilForm.sucursales)
      ? perfilForm.sucursales
      : [];
    if (sucs.length === 0) {
      showToast(
        "Es obligatorio registrar por lo menos una sucursal de tu negocio.",
        true
      );
      return;
    }
    for (let i = 0; i < sucs.length; i++) {
      const s = sucs[i];
      const tag = sucs.length > 1 ? ` #${i + 1}` : "";
      if (!s.estado || s.estado === "Ningúno") {
        showToast(`Selecciona el Estado de tu Sucursal${tag}.`, true);
        return;
      }
      if (!s.municipio || s.municipio === "Ningúno") {
        showToast(`Selecciona el Municipio de tu Sucursal${tag}.`, true);
        return;
      }
      if (!String(s.ubicacion_mapa || "").trim()) {
        showToast(
          `Ingresa la Ubicación (Link Map) de tu Sucursal${tag}.`,
          true
        );
        return;
      }
      if (!String(s.direccion || "").trim()) {
        showToast(`Ingresa la Dirección completa de tu Sucursal${tag}.`, true);
        return;
      }
    }
    try {
      setSavingPerfil(true);
      setErrorMsg("");
      const { data } = await guardarMiPerfilProveedorRequest({
        ...perfilForm,
        nuevos_documentos: nuevosDocumentos,
      });
      setNuevosDocumentos({
        constancia_fiscal: null,
        acta_constitutiva: null,
        comprobante_domicilio: null,
      });
      showToast(`✓ ${data?.message || "Datos guardados correctamente."}`);
      await cargarDatos();
    } catch (err) {
      showToast(
        err.response?.data?.message || "No se pudo guardar el perfil.",
        true
      );
    } finally {
      setSavingPerfil(false);
    }
  };

  const abrirNuevoPaquete = () => {
    if (!puedeCrearPaquetes) {
      setActiveTab("perfil");
      showToast(mensajeBloqueoPaquetes(), true);
      return;
    }
    setEditingPaqueteId(null);
    setPaqueteForm({
      titulo: "",
      categoria: perfilForm.categoria_principal || categorias[0],
      sucursal_seleccion: "ALL",
      capacidad_sugerida: "",
      precio_base_proveedor: "",
      incluye: "",
      descripcion: "",
      fotos: [],
    });
    setShowPaqueteModal(true);
  };

  const abrirEditarPaquete = (paq) => {
    if (!puedeCrearPaquetes) {
      setActiveTab("perfil");
      showToast(mensajeBloqueoPaquetes(), true);
      return;
    }
    setEditingPaqueteId(paq.idpaquete);
    setPaqueteForm({
      titulo: paq.titulo || "",
      categoria: paq.categoria || perfilForm.categoria_principal || categorias[0],
      sucursal_seleccion:
        paq.aplica_todas_sucursales === false && paq.idsucursal
          ? String(paq.idsucursal)
          : "ALL",
      capacidad_sugerida: paq.capacidad_sugerida || "",
      precio_base_proveedor: String(paq.precio_base_proveedor || ""),
      incluye: paq.incluye || "",
      descripcion: paq.descripcion || "",
      fotos: Array.isArray(paq.fotos) ? paq.fotos : [],
    });
    setShowPaqueteModal(true);
  };

  const handleGuardarPaquete = async (e) => {
    e.preventDefault();
    try {
      setSavingPaquete(true);
      setErrorMsg("");
      const payload = {
        ...paqueteForm,
        precio_base_proveedor: Number(paqueteForm.precio_base_proveedor) || 0,
      };
      if (editingPaqueteId) {
        const { data } = await actualizarPaqueteProveedorRequest(
          editingPaqueteId,
          payload
        );
        showToast(`✓ ${data?.message || "Paquete actualizado."}`);
      } else {
        const { data } = await crearPaqueteProveedorRequest(payload);
        showToast(`✓ ${data?.message || "Paquete registrado."}`);
      }
      setShowPaqueteModal(false);
      await cargarDatos();
    } catch (err) {
      showToast(
        err.response?.data?.message || "Error al guardar el paquete.",
        true
      );
    } finally {
      setSavingPaquete(false);
    }
  };

  const handleToggleDisponibilidad = async (paq) => {
    try {
      const { data } = await actualizarPaqueteProveedorRequest(paq.idpaquete, {
        disponible_proveedor: !paq.disponible_proveedor,
      });
      showToast(`✓ ${data?.message || "Disponibilidad actualizada."}`);
      await cargarDatos();
    } catch (err) {
      showToast(
        err.response?.data?.message || "No se pudo cambiar la disponibilidad.",
        true
      );
    }
  };

  const handleEliminarPaquete = async (paq) => {
    if (!window.confirm(`¿Eliminar el paquete "${paq.titulo}"?`)) return;
    try {
      await eliminarPaqueteProveedorRequest(paq.idpaquete);
      showToast("🗑️ Paquete eliminado.");
      await cargarDatos();
    } catch (err) {
      showToast(
        err.response?.data?.message || "No se pudo eliminar el paquete.",
        true
      );
    }
  };

  const handleResponderPropuesta = async (idPaquete, accion, comentario = "") => {
    try {
      setRespondingId(idPaquete);
      const { data } = await responderPropuestaPaqueteRequest(idPaquete, {
        accion,
        comentario_proveedor: comentario,
      });
      showToast(`✓ ${data?.message || "Respuesta registrada."}`);
      setAjusteAbiertoId(null);
      setComentarioAjuste("");
      await cargarDatos();
    } catch (err) {
      showToast(
        err.response?.data?.message || "Error al enviar tu respuesta.",
        true
      );
    } finally {
      setRespondingId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-10 text-center shadow-[0_20px_50px_rgba(122,140,192,0.22)]">
        <p className="inline-flex items-center justify-center gap-2.5 text-sm font-extrabold text-[#1652F0]">
          <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
          <span>Cargando tu panel de proveedor...</span>
        </p>
      </div>
    );
  }

  // Configuración de pestañas estilo carpeta curva en el orden indicado:
  // 1) Perfil Comercial y Expediente Fiscal -> "Perfil"
  // 2) Mis Paquetes y Acuerdos -> "Paquetes"
  // (Finanzas y Actividad oculto por el momento)
  // 3) Historial de Ventas y Liquidaciones (0) [incluye Resumen Operativo dentro]
  const TABS_PROVEEDOR = [
    {
      id: "perfil",
      label: "Perfil",
      mobileLabel: "Perfil",
      inactiveBg: "#DCE5F2",
      zIndexBase: "z-10",
    },
    {
      id: "paquetes",
      label: "Paquetes",
      mobileLabel: "Paquetes",
      hasAlert: metricas.propuestasPendientes > 0,
      inactiveBg: "#CBD7EB",
      zIndexBase: "z-[9]",
    },
    {
      id: "historial",
      label: `Historial de Ventas y Liquidaciones (${ventasAsignadas.length})`,
      mobileLabel: `Historial de Ventas (${ventasAsignadas.length})`,
      inactiveBg: "#C1CEE6",
      zIndexBase: "z-[8]",
    },
  ];

  return (
    <div className="min-w-0 max-w-full space-y-5 text-[#1B254B]">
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

      {/* CABECERA COMPACTA SUPERIOR DEL PROVEEDOR */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-start gap-2.5 sm:items-center sm:gap-3">
          {typeof onOpenMobileSidebar === "function" && (
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              className="mt-0.5 shrink-0 cursor-pointer rounded-xl border border-white/70 bg-white/70 p-2 text-[#1B254B] shadow-2xs backdrop-blur-md transition hover:text-[#1652F0] sm:mt-0 lg:hidden"
              aria-label="Abrir menú lateral"
            >
              <Menu className="h-4 w-4 stroke-[2.2]" />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate text-lg font-extrabold tracking-tight text-[#1B254B] sm:text-2xl">
                {registrado
                  ? `Hola, ${perfilForm.nombre_comercial || "Proveedor Aliado"}`
                  : "Bienvenido, Proveedor Aliado"}
              </h2>
              {registrado && (
                <span
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-[11px] font-extrabold ${
                    perfilForm.estatus_perfil === "Aprobado"
                      ? "bg-[#DDF7EC] text-[#17875D]"
                      : perfilForm.estatus_perfil === "Rechazado"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-[#E6ECF8] text-[#1652F0]"
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>{perfilForm.estatus_perfil}</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#5E6B8A]">
              {registrado
                ? `Programa de Proveedores Aliados • ${
                    perfilForm.tipo_persona === "moral"
                      ? "Persona Moral"
                      : "Persona Física"
                  }`
                : "Completa tu expediente fiscal y comercial en la pestaña Perfil para activar tu catálogo"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-center">
          {metricas.propuestasPendientes > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab("paquetes")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-none border border-white/70 bg-white/70 px-3.5 py-2 text-xs font-semibold text-[#6D28D9] shadow-xs backdrop-blur-md transition hover:bg-[#F3E8FF]/60"
            >
              <Bell className="h-3.5 w-3.5 shrink-0 text-[#FF4D6D]" />
              <span>{metricas.propuestasPendientes} propuesta(s)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("perfil")}
            title={perfilForm.nombre_comercial || "Perfil del negocio"}
            className="relative flex h-[91px] w-[91px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-gradient-to-br from-[#1652F0] to-[#4338CA] text-xs font-extrabold text-white shadow-[0_12px_28px_rgba(84,51,255,0.28)]"
          >
            {perfilForm.logo_url ? (
              <img
                src={perfilForm.logo_url}
                alt="Negocio"
                className="h-full w-full object-cover"
              />
            ) : (
              <Store className="h-9 w-9" />
            )}
          </button>
        </div>
      </div>

      {/* AVISO OBLIGATORIO DE SUCURSAL CUANDO AÚN NO TIENE SUCURSAL GUARDADA */}
      {!tieneSucursal && (
        <div className="flex flex-col justify-between gap-3 rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/70 via-white/55 to-white/40 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_10px_24px_rgba(98,118,182,0.14)] backdrop-blur-2xl sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-[#EEF3FF] text-[#6D28D9]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#1B254B] sm:text-sm">
                Requisito obligatorio para crear paquetes: Registra al menos 1 sucursal
              </p>
              <p className="mt-0.5 text-xs text-[#5E6B8A]">
                Las opciones para crear paquetes de servicios o productos permanecerán bloqueadas hasta que completes tu perfil y guardes por lo menos una sucursal (Estado/Municipio, Ubicación Link Map y Dirección).
              </p>
            </div>
          </div>
          {activeTab !== "perfil" && (
            <button
              type="button"
              onClick={() => setActiveTab("perfil")}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
            >
              <span>Registrar Sucursal en Perfil</span>
            </button>
          )}
        </div>
      )}

      {/* AVISO DE ESTATUS DE INFORMACIÓN COMERCIAL (BLOQUEO DE PAQUETES) */}
      {registrado && tieneSucursal && !infoComercialValidada && (
        <div
          className={`flex flex-col justify-between gap-3 rounded-none border-[7px] border-transparent p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_10px_24px_rgba(98,118,182,0.14)] backdrop-blur-2xl sm:flex-row sm:items-center ${
            perfilForm.estatus_info_comercial === "Información no Válida"
              ? "bg-gradient-to-br from-rose-50/90 via-white/70 to-white/55"
              : perfilForm.estatus_info_comercial === "Pendiente por Validar"
              ? "bg-gradient-to-br from-[#EEF3FF]/90 via-white/70 to-white/55"
              : "bg-gradient-to-br from-amber-50/90 via-white/70 to-white/55"
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-none ${
                perfilForm.estatus_info_comercial === "Información no Válida"
                  ? "bg-rose-100 text-rose-600"
                  : perfilForm.estatus_info_comercial === "Pendiente por Validar"
                  ? "bg-[#EEF3FF] text-[#1652F0]"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              {perfilForm.estatus_info_comercial === "Información no Válida" ? (
                <X className="h-5 w-5" />
              ) : (
                <FileText className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#1B254B] sm:text-sm">
                Información Comercial:{" "}
                <span
                  className={
                    perfilForm.estatus_info_comercial === "Información no Válida"
                      ? "text-rose-700"
                      : perfilForm.estatus_info_comercial ===
                        "Pendiente por Validar"
                      ? "text-[#1652F0]"
                      : "text-amber-700"
                  }
                >
                  {perfilForm.estatus_info_comercial || "Pendiente por Enviar"}
                </span>
              </p>
              <p className="mt-0.5 text-xs text-[#5E6B8A]">
                {perfilForm.estatus_info_comercial ===
                "Pendiente por Validar"
                  ? "Recibimos tu Información Comercial. El equipo de Recuerdalo.com.mx la está revisando; la creación de paquetes de servicios y productos se desbloqueará cuando sea validada."
                  : perfilForm.estatus_info_comercial ===
                    "Información no Válida"
                  ? "El administrador no validó tu Información Comercial. Revisa las observaciones, corrige los datos o documentos y vuelve a enviarla para su validación."
                  : "Tu Información Comercial (documentación obligatoria y 2 referencias comerciales) está Pendiente por Enviar. Súbela y guárdala en la pestaña Perfil para que Recuerdalo.com.mx la valide y se desbloquee la creación de paquetes."}
              </p>
              {perfilForm.estatus_info_comercial === "Información no Válida" &&
                perfilForm.observaciones_info_comercial && (
                  <p className="mt-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-800">
                    <strong>Observaciones del administrador:</strong>{" "}
                    {perfilForm.observaciones_info_comercial}
                  </p>
                )}
            </div>
          </div>
          {activeTab !== "perfil" && (
            <button
              type="button"
              onClick={() => setActiveTab("perfil")}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
            >
              <span>Completar en Perfil</span>
            </button>
          )}
        </div>
      )}

      {/* BANNER DE PROPUESTAS PENDIENTES (SI EXISTEN) */}
      {metricas.propuestasPendientes > 0 && activeTab !== "paquetes" && (
        <div className="flex flex-col justify-between gap-3 rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-4 shadow-[0_12px_28px_rgba(98,118,182,0.08)] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#1652F0]">
              <Handshake className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#1B254B] sm:text-sm">
                Tienes {metricas.propuestasPendientes} propuesta(s) de porcentaje lista(s) para confirmar
              </p>
              <p className="mt-0.5 text-xs text-[#8F9BBA]">
                Abre la pestaña «Paquetes» para revisar tu monto neto y autorizar su publicación.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("paquetes")}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
          >
            <span>Ir a Paquetes</span>
          </button>
        </div>
      )}

      {/* =====================================================================
          PESTAÑAS TIPO CARPETA CURVA + CONTENEDOR BLANCO GENERAL
          (Idéntico al diseño de pestañas de referencia)
         ===================================================================== */}
      <div>
        <div className="flex flex-nowrap items-end gap-0">
          {TABS_PROVEEDOR.map((tab, idx) => {
            const isTabActive = activeTab === tab.id;
            const fillHex = isTabActive ? "#D6E4FF" : tab.inactiveBg;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{ backgroundColor: fillHex }}
                className={`group relative min-w-0 cursor-pointer rounded-t-[14px] rounded-b-none px-3 py-2.5 text-[10px] tracking-tight transition sm:rounded-t-[18px] sm:px-6 sm:py-3 sm:text-xs md:px-7 md:py-3.5 md:text-[13px] lg:px-8 ${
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

                <span className="inline-flex max-w-full items-center gap-1.5 truncate">
                  <span className="truncate sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden truncate sm:inline">{tab.label}</span>
                  {tab.hasAlert && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF4D6D]" />
                  )}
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

        {/* CONTENEDOR GENERAL BLANCO CONECTADO A LA PESTAÑA ACTIVA */}
        <div
          className={`relative overflow-hidden rounded-b-[24px] rounded-tr-[24px] border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-3.5 text-[#1B254B] shadow-[0_20px_50px_rgba(122,140,192,0.22)] sm:p-6 lg:p-8 ${
            activeTab === "perfil"
              ? "rounded-tl-none"
              : "rounded-tl-[16px] sm:rounded-tl-[20px]"
          }`}
        >
          {/* Ondas y esferas de color azul/lavanda detrás del contenedor acrílico */}
          <div className="pointer-events-none absolute -top-16 left-12 h-64 w-80 rounded-full bg-[#60A5FA]/42 blur-3xl" />
          <div className="pointer-events-none absolute top-1/3 right-6 h-72 w-80 rounded-full bg-[#A855F7]/34 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-1/4 h-64 w-72 rounded-full bg-[#38BDF8]/36 blur-3xl" />
          <div className="relative z-10">
          {/* =================================================================
              PESTAÑA 1: PERFIL COMERCIAL Y EXPEDIENTE FISCAL ("Perfil")
             ================================================================= */}
          {activeTab === "perfil" && (
            <form onSubmit={handleGuardarPerfil}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/70 pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#1652F0]">
                    <Building2 className="h-5 w-5 stroke-[2]" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                      DATOS GENERALES Y VERIFICACIÓN
                    </span>
                    <h3 className="truncate text-sm font-extrabold text-[#1B254B] sm:text-lg">
                      Perfil Comercial y Expediente Fiscal
                    </h3>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF3FF] px-3 py-1.5 text-[11px] font-semibold text-[#5E6B8A]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                  <span>Tu WhatsApp y documentos son confidenciales</span>
                </span>
              </div>

              {perfilForm.notas_admin && (
                <div className="mb-5 rounded-2xl border border-[#1652F0]/20 bg-[#EEF3FF] p-3.5 text-xs text-[#1B254B]">
                  <strong className="text-[#1652F0]">
                    Nota del equipo Recuérdalo:
                  </strong>{" "}
                  {perfilForm.notas_admin}
                </div>
              )}

              {/* SELECTOR DISTINTIVO PERSONA FÍSICA VS PERSONA MORAL */}
              <div className="mb-6 rounded-[26px] border border-[#DDD6FE] bg-[#EDE9FE]/85 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:p-5">
                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0] shadow-2xs">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      <span>Elección Obligatoria • Define tus Documentos</span>
                    </span>
                    <h4 className="mt-2 text-sm font-extrabold text-[#1B254B] sm:text-base">
                      ¿Te registras como Persona Física o Persona Moral?
                    </h4>
                    <p className="mt-0.5 text-[11px] text-[#4E5A78] sm:text-xs">
                      Haz clic en una tarjeta:{" "}
                      <strong className="text-[#1B254B]">
                        de esta selección dependen los requisitos documentales que verás más abajo
                      </strong>
                      .
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Tarjeta 1: Persona Física */}
                  <button
                    type="button"
                    onClick={() =>
                      setPerfilForm((p) => ({ ...p, tipo_persona: "fisica" }))
                    }
                    className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-none p-5 pr-6 text-left transition-all duration-200 ${
                      perfilForm.tipo_persona === "fisica"
                        ? "border-[7px] border-transparent bg-gradient-to-br from-[#6D28D9] via-[#5B21B6] to-[#4338CA] text-white shadow-[0_18px_38px_rgba(84,51,255,0.32)]"
                        : "border-[7px] border-transparent bg-gradient-to-br from-white/70 via-white/55 to-white/40 backdrop-blur-md text-[#1B254B] shadow-[0_10px_24px_rgba(98,118,182,0.09)] hover:-translate-y-0.5 hover:border-[#6D28D9]/40"
                    }`}
                  >
                    <span
                      className={`pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl ${
                        perfilForm.tipo_persona === "fisica"
                          ? "bg-[#38BDF8]"
                          : "bg-[#1652F0]"
                      }`}
                    />
                    <div className="flex w-full items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            perfilForm.tipo_persona === "fisica"
                              ? "bg-white text-[#6D28D9] shadow-md"
                              : "bg-[#EEF3FF] text-[#1652F0]"
                          }`}
                        >
                          <User className="h-5 w-5 stroke-[2.3]" />
                        </div>
                        <div>
                          <span className="block text-sm font-black tracking-tight sm:text-base">
                            Persona Física
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              perfilForm.tipo_persona === "fisica"
                                ? "text-white/80"
                                : "text-[#8F9BBA]"
                            }`}
                          >
                            Negocio individual / Independiente
                          </span>
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[10px] font-extrabold uppercase ${
                          perfilForm.tipo_persona === "fisica"
                            ? "bg-[#38BDF8] text-[#1B254B]"
                            : "bg-[#EEF3FF] text-[#1652F0]"
                        }`}
                      >
                        {perfilForm.tipo_persona === "fisica" ? (
                          <>
                            <Check className="h-3 w-3 stroke-[3]" />
                            <span>Activo</span>
                          </>
                        ) : (
                          <span>Elegir</span>
                        )}
                      </span>
                    </div>

                    <div
                      className={`mt-4 flex flex-wrap gap-1.5 border-t pt-3 text-[10px] font-bold ${
                        perfilForm.tipo_persona === "fisica"
                          ? "border-white/20"
                          : "border-white/70"
                      }`}
                    >
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          perfilForm.tipo_persona === "fisica"
                            ? "bg-white/18 text-white"
                            : "bg-[#EEF3FF] text-[#4E5A78]"
                        }`}
                      >
                        ✓ Constancia Fiscal
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          perfilForm.tipo_persona === "fisica"
                            ? "bg-white/18 text-white"
                            : "bg-[#EEF3FF] text-[#4E5A78]"
                        }`}
                      >
                        ✓ Comprobante ≤ 3 meses
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          perfilForm.tipo_persona === "fisica"
                            ? "bg-white/18 text-white"
                            : "bg-[#EEF3FF] text-[#4E5A78]"
                        }`}
                      >
                        ✓ 2 Referencias
                      </span>
                    </div>
                  </button>

                  {/* Tarjeta 2: Persona Moral */}
                  <button
                    type="button"
                    onClick={() =>
                      setPerfilForm((p) => ({ ...p, tipo_persona: "moral" }))
                    }
                    className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-none p-5 pr-6 text-left transition-all duration-200 ${
                      perfilForm.tipo_persona === "moral"
                        ? "border-[7px] border-transparent bg-gradient-to-br from-[#6D28D9] via-[#5B21B6] to-[#4338CA] text-white shadow-[0_18px_38px_rgba(84,51,255,0.32)]"
                        : "border-[7px] border-transparent bg-gradient-to-br from-white/70 via-white/55 to-white/40 backdrop-blur-md text-[#1B254B] shadow-[0_10px_24px_rgba(98,118,182,0.09)] hover:-translate-y-0.5 hover:border-[#10B981]/50"
                    }`}
                  >
                    <span
                      className={`pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl ${
                        perfilForm.tipo_persona === "moral"
                          ? "bg-[#38BDF8]"
                          : "bg-[#10B981]"
                      }`}
                    />
                    <div className="flex w-full items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            perfilForm.tipo_persona === "moral"
                              ? "bg-white text-[#6D28D9] shadow-md"
                              : "bg-[#DDF7EC] text-[#17875D]"
                          }`}
                        >
                          <Building2 className="h-5 w-5 stroke-[2.3]" />
                        </div>
                        <div>
                          <span className="block text-sm font-black tracking-tight sm:text-base">
                            Persona Moral
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              perfilForm.tipo_persona === "moral"
                                ? "text-white/80"
                                : "text-[#8F9BBA]"
                            }`}
                          >
                            Empresa constituida / Sociedad
                          </span>
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[10px] font-extrabold uppercase ${
                          perfilForm.tipo_persona === "moral"
                            ? "bg-[#38BDF8] text-[#1B254B]"
                            : "bg-[#DDF7EC] text-[#17875D]"
                        }`}
                      >
                        {perfilForm.tipo_persona === "moral" ? (
                          <>
                            <Check className="h-3 w-3 stroke-[3]" />
                            <span>Activo</span>
                          </>
                        ) : (
                          <span>Elegir</span>
                        )}
                      </span>
                    </div>

                    <div
                      className={`mt-4 flex flex-wrap gap-1.5 border-t pt-3 text-[10px] font-bold ${
                        perfilForm.tipo_persona === "moral"
                          ? "border-white/20"
                          : "border-white/70"
                      }`}
                    >
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          perfilForm.tipo_persona === "moral"
                            ? "bg-white/18 text-white"
                            : "bg-[#EEF3FF] text-[#4E5A78]"
                        }`}
                      >
                        ✓ Constancia Fiscal
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 font-extrabold ${
                          perfilForm.tipo_persona === "moral"
                            ? "bg-[#38BDF8] text-[#1B254B]"
                            : "bg-[#DDF7EC] text-[#17875D]"
                        }`}
                      >
                        + Acta Constitutiva
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          perfilForm.tipo_persona === "moral"
                            ? "bg-white/18 text-white"
                            : "bg-[#EEF3FF] text-[#4E5A78]"
                        }`}
                      >
                        ✓ Comprobante ≤ 3 meses
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-1 ${
                          perfilForm.tipo_persona === "moral"
                            ? "bg-white/18 text-white"
                            : "bg-[#EEF3FF] text-[#4E5A78]"
                        }`}
                      >
                        ✓ 2 Referencias
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* CAMPOS GENERALES DEL NEGOCIO */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
                <div className="flex flex-col items-start gap-2.5 sm:col-span-2 lg:col-span-4">
                  <label className="block text-xs font-bold text-[#1B254B]">
                    Logo o Foto Principal del Negocio
                  </label>
                  <div className="flex w-full items-center gap-3.5 rounded-2xl border-[7px] border-transparent bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3">
                    {perfilForm.logo_url ? (
                      <img
                        src={perfilForm.logo_url}
                        alt="Logo negocio"
                        className="h-16 w-16 shrink-0 rounded-2xl border border-white object-cover shadow-xs"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-dashed border-white/70 bg-white text-[#8F9BBA]">
                        <Store className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadLogo}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
                      >
                        <Upload className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {perfilForm.logo_url ? "Cambiar imagen" : "Subir imagen"}
                        </span>
                      </button>
                      {perfilForm.logo_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setPerfilForm((p) => ({ ...p, logo_url: "" }))
                          }
                          className="ml-2 text-[11px] font-semibold text-rose-600 hover:underline"
                        >
                          Quitar
                        </button>
                      )}
                      <p className="text-[10px] text-[#8F9BBA]">
                        Optimización automática en formato WebP.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-1 lg:col-span-4">
                  <label className="mb-1.5 block text-xs font-bold text-[#1B254B]">
                    Nombre Comercial del Negocio *
                  </label>
                  <input
                    type="text"
                    required
                    value={perfilForm.nombre_comercial}
                    onChange={(e) =>
                      setPerfilForm((p) => ({
                        ...p,
                        nombre_comercial: e.target.value,
                      }))
                    }
                    placeholder="Ej. Quinta Azul Alberca / Dulce Fiesta"
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs font-medium text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-1 lg:col-span-4">
                  <label className="mb-1.5 block text-xs font-bold text-[#1B254B]">
                    Categoría Principal *
                  </label>
                  <select
                    value={perfilForm.categoria_principal}
                    onChange={(e) =>
                      setPerfilForm((p) => ({
                        ...p,
                        categoria_principal: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs font-semibold text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white"
                  >
                    {categorias.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-1 lg:col-span-4">
                  <label className="mb-1.5 block text-xs font-bold text-[#1B254B]">
                    WhatsApp de Coordinación (Privado) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={perfilForm.telefono_whatsapp}
                    onChange={(e) =>
                      setPerfilForm((p) => ({
                        ...p,
                        telefono_whatsapp: e.target.value,
                      }))
                    }
                    placeholder="Ej. 999 123 4567"
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs font-medium text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-1 lg:col-span-4">
                  <label className="mb-1.5 block text-xs font-bold text-[#1B254B]">
                    Zonas de Cobertura o Modalidad de Entrega
                  </label>
                  <input
                    type="text"
                    value={perfilForm.cobertura_notas}
                    onChange={(e) =>
                      setPerfilForm((p) => ({
                        ...p,
                        cobertura_notas: e.target.value,
                      }))
                    }
                    placeholder="Ej. Toda la ciudad y municipios cercanos / Envíos a domicilio"
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs font-medium text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="mb-1.5 block text-xs font-bold text-[#1B254B]">
                    Página de Facebook / Instagram / Catálogo (Privado para verificación)
                  </label>
                  <input
                    type="text"
                    value={perfilForm.redes_sociales}
                    onChange={(e) =>
                      setPerfilForm((p) => ({
                        ...p,
                        redes_sociales: e.target.value,
                      }))
                    }
                    placeholder="Ej. facebook.com/minegocio o @minegocio"
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs font-medium text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-12">
                  <label className="mb-1.5 block text-xs font-bold text-[#1B254B]">
                    Descripción Breve de tus Servicios
                  </label>
                  <textarea
                    rows={2}
                    value={perfilForm.descripcion}
                    onChange={(e) =>
                      setPerfilForm((p) => ({
                        ...p,
                        descripcion: e.target.value,
                      }))
                    }
                    placeholder="Describe qué ofreces, experiencia, horarios o detalles clave de tu negocio..."
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3.5 text-xs font-medium text-[#1B254B] outline-none transition focus:border-[#1652F0] focus:bg-white"
                  />
                </div>
              </div>

              {/* SUCURSALES OBLIGATORIAS DEL PROVEEDOR (MÍNIMO 1 SUCURSAL) */}
              <div className="mt-6 rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/50 via-white/38 to-[#EDE9FE]/45 p-4 sm:p-5">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0] shadow-2xs">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>Requisito Obligatorio • Cobertura por Zona</span>
                    </span>
                    <h4 className="mt-2 text-sm font-extrabold text-[#1B254B] sm:text-base">
                      Sucursales de tu Negocio (Mínimo 1 sucursal obligatoria) *
                    </h4>
                    <p className="mt-0.5 text-[11px] text-[#4E5A78]">
                      Registra por lo menos una sucursal con Estado, Municipio, Ubicación (Link Map) y Dirección para habilitar la creación de paquetes y mostrar tus servicios automáticamente a los organizadores de tu misma zona.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAgregarSucursal}
                    className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] sm:w-auto"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>Agregar otra Sucursal</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {(perfilForm.sucursales || []).map((suc, idx) => {
                    const munsSuc = getMunicipiosPorEstado(suc.estado);
                    const rawMap = String(suc.ubicacion_mapa || "").trim();
                    const isHttpMap = /^https?:\/\//i.test(rawMap);

                    return (
                      <div
                        key={suc.idsucursal ? `suc-${suc.idsucursal}` : `suc-new-${idx}`}
                        className="relative overflow-hidden rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/70 via-white/55 to-white/40 backdrop-blur-md p-4 pr-6 text-xs shadow-[0_10px_24px_rgba(98,118,182,0.08)] sm:p-5"
                      >
                        <span
                          className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl"
                          style={{
                            backgroundColor:
                              idx % 2 === 0 ? "#1652F0" : "#10B981",
                          }}
                        />

                        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/70 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 bg-[#EEF3FF] px-3 py-1 text-[11px] font-extrabold text-[#1652F0]">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              <span>Sucursal #{idx + 1} *</span>
                            </span>
                            {suc.idsucursal && (
                              <span className="bg-[#DDF7EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#17875D]">
                                ✓ Guardada
                              </span>
                            )}
                          </div>

                          {(perfilForm.sucursales || []).length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleEliminarSucursal(idx)}
                              className="inline-flex cursor-pointer items-center gap-1 border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Quitar sucursal</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12">
                          <div className="sm:col-span-2 lg:col-span-4">
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Nombre o Alias de Sucursal *
                            </label>
                            <input
                              type="text"
                              required
                              value={suc.nombre_sucursal}
                              onChange={(e) =>
                                handleActualizarSucursal(
                                  idx,
                                  "nombre_sucursal",
                                  e.target.value
                                )
                              }
                              placeholder="Ej. Sucursal Matriz / Bodega Norte"
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs font-semibold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            />
                          </div>

                          <div className="sm:col-span-1 lg:col-span-4">
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Estado *
                            </label>
                            <select
                              required
                              value={
                                suc.estado === "Ningúno" ? "" : suc.estado || ""
                              }
                              onChange={(e) =>
                                handleActualizarSucursal(
                                  idx,
                                  "estado",
                                  e.target.value || "Ningúno"
                                )
                              }
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs font-semibold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            >
                              <option value="">Seleccionar Estado...</option>
                              {estadosLista.map((est) => (
                                <option key={est.key} value={est.nombre}>
                                  {est.nombre}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-1 lg:col-span-4">
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Municipio *
                            </label>
                            <select
                              required
                              disabled={
                                !suc.estado || suc.estado === "Ningúno"
                              }
                              value={
                                suc.municipio === "Ningúno"
                                  ? ""
                                  : suc.municipio || ""
                              }
                              onChange={(e) =>
                                handleActualizarSucursal(
                                  idx,
                                  "municipio",
                                  e.target.value || "Ningúno"
                                )
                              }
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs font-semibold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white disabled:opacity-60"
                            >
                              <option value="">Seleccionar Municipio...</option>
                              {munsSuc.map((mun) => {
                                const mName =
                                  typeof mun === "string" ? mun : mun.nombre;
                                return (
                                  <option key={mName} value={mName}>
                                    {mName}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div className="sm:col-span-1 lg:col-span-6">
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <label className="block text-[11px] font-bold text-[#1B254B]">
                                Ubicación (Link Map) *
                              </label>
                              {isHttpMap && (
                                <a
                                  href={rawMap}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#1652F0] hover:underline"
                                >
                                  <span>Ver Mapa</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                            <input
                              type="url"
                              required
                              value={suc.ubicacion_mapa}
                              onChange={(e) =>
                                handleActualizarSucursal(
                                  idx,
                                  "ubicacion_mapa",
                                  e.target.value
                                )
                              }
                              placeholder="https://maps.app.goo.gl/... o https://www.google.com/maps/..."
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            />
                          </div>

                          <div className="sm:col-span-1 lg:col-span-6">
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Dirección *
                            </label>
                            <input
                              type="text"
                              required
                              value={suc.direccion}
                              onChange={(e) =>
                                handleActualizarSucursal(
                                  idx,
                                  "direccion",
                                  e.target.value
                                )
                              }
                              placeholder="Calle, número, colonia y código postal..."
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            />
                          </div>
                        </div>

                        <SucursalMapaPreview
                          index={idx}
                          nombreSucursal={suc.nombre_sucursal}
                          linkMap={suc.ubicacion_mapa}
                          direccion={suc.direccion}
                          onApplyLink={(url) =>
                            handleActualizarSucursal(idx, "ubicacion_mapa", url)
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* INFORMACIÓN COMERCIAL DEL PROVEEDOR (Documentación + Referencias) */}
              <div className="mt-6 rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] backdrop-blur-md sm:p-5">
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1B254B] sm:text-sm">
                      <FileText className="h-4 w-4 shrink-0 text-[#1652F0]" />
                      <span>Información Comercial del Proveedor</span>
                    </h4>
                    <p className="mt-0.5 text-[11px] text-[#5E6B8A]">
                      Documentación obligatoria y 2 referencias comerciales. Formatos aceptados: PDF o imagen legible (JPG, PNG, WebP). Resguardo privado exclusivo para validación de Recuerdalo.com.mx.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-xl bg-[#1652F0] px-3 py-1 text-[10px] font-extrabold uppercase text-white shadow-xs">
                      Régimen:{" "}
                      {perfilForm.tipo_persona === "moral"
                        ? "Persona Moral"
                        : "Persona Física"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-[10px] font-extrabold uppercase shadow-xs ${infoMeta.badgeClass}`}
                    >
                      {infoComercialValidada ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>Estatus: {infoMeta.label}</span>
                    </span>
                  </div>
                </div>

                {/* Panel de estatus y observaciones de la Información Comercial */}
                <div
                  className={`mb-4 rounded-2xl border p-3.5 text-xs ${infoMeta.panelClass}`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-none ${infoMeta.iconClass}`}
                    >
                      {perfilForm.estatus_info_comercial ===
                      "Información no Válida" ? (
                        <X className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#1B254B]">
                        Estatus de la Información: {infoMeta.label}
                      </p>
                      <p className="mt-0.5 leading-relaxed text-[#5E6B8A]">
                        {infoMeta.descripcion}
                      </p>
                      {perfilForm.estatus_info_comercial ===
                        "Información no Válida" &&
                        perfilForm.observaciones_info_comercial && (
                          <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-800">
                            <strong>Observaciones del administrador:</strong>{" "}
                            {perfilForm.observaciones_info_comercial}
                          </p>
                        )}
                      {!infoComercialValidada &&
                        Array.isArray(perfilForm.info_comercial_faltantes) &&
                        perfilForm.info_comercial_faltantes.length > 0 && (
                          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-800">
                            <strong>Pendiente de completar:</strong>{" "}
                            {perfilForm.info_comercial_faltantes.join(", ")}.
                          </p>
                        )}
                    </div>
                  </div>
                </div>

                {/* SUBSECCIÓN 1: DOCUMENTACIÓN OBLIGATORIA */}
                <div>
                  <h5 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#1B254B] sm:text-xs">
                    <FileText className="h-4 w-4 shrink-0 text-[#1652F0]" />
                    <span>
                      1. Documentación Obligatoria —{" "}
                      {perfilForm.tipo_persona === "moral"
                        ? "Persona Moral (3 documentos)"
                        : "Persona Física (2 documentos)"}
                    </span>
                  </h5>

                  <div
                    className={`mt-2.5 grid grid-cols-1 gap-4 ${
                      perfilForm.tipo_persona === "moral"
                        ? "md:grid-cols-3"
                        : "md:grid-cols-2"
                    }`}
                  >
                  {[
                    {
                      key: "constancia_fiscal",
                      title: "Constancia de Situación Fiscal *",
                      sub: "Vigente y emitida por el SAT",
                      tabColor: "#1652F0",
                      visible: true,
                    },
                    {
                      key: "acta_constitutiva",
                      title: "Acta Constitutiva *",
                      sub: "Requisito exclusivo para Persona Moral",
                      tabColor: "#6D28D9",
                      visible: perfilForm.tipo_persona === "moral",
                    },
                    {
                      key: "comprobante_domicilio",
                      title: "Comprobante de Domicilio *",
                      sub: "Antigüedad no mayor a 3 meses",
                      tabColor: "#10B981",
                      visible: true,
                    },
                  ]
                    .filter((d) => d.visible)
                    .map((docItem) => {
                      const guardado = docsGuardados[docItem.key];
                      const pendienteSubir = nuevosDocumentos[docItem.key];

                      return (
                        <div
                          key={docItem.key}
                          className="relative flex flex-col justify-between overflow-hidden rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-4 pr-5 text-xs shadow-[0_10px_24px_rgba(98,118,182,0.08)]"
                        >
                          <span
                            className="pointer-events-none absolute top-1/2 right-0 h-14 w-2 -translate-y-1/2 rounded-l-xl"
                            style={{ backgroundColor: docItem.tabColor }}
                          />
                          <div>
                            <span className="block font-extrabold text-[#1B254B]">
                              {docItem.title}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-[#8F9BBA]">
                              {docItem.sub}
                            </span>

                            {pendienteSubir ? (
                              <p className="mt-2.5 truncate rounded-xl bg-[#EEF3FF] px-2.5 py-1.5 text-[11px] font-bold text-[#1652F0]">
                                📎 Listo para guardar: {pendienteSubir.fileName}
                              </p>
                            ) : guardado?.cargado ? (
                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl bg-[#DDF7EC] px-2.5 py-1.5 text-[11px]">
                                <span className="truncate font-bold text-[#17875D]">
                                  ✓ Cargado: {guardado.originalName || "Documento"}
                                </span>
                                {perfilForm.idproveedor && (
                                  <a
                                    href={getDocumentoProveedorUrl(
                                      perfilForm.idproveedor,
                                      docItem.key
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex shrink-0 items-center gap-1 font-extrabold text-[#1652F0] hover:underline"
                                  >
                                    <span>Ver</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <p className="mt-2.5 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                                Pendiente de adjuntar
                              </p>
                            )}
                          </div>

                          <label className="mt-3.5 inline-flex w-1/2 min-w-fit cursor-pointer items-center justify-center gap-1.5 self-start rounded-none bg-[#6D28D9] px-3.5 py-2 text-center text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]">
                            <Upload className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {guardado?.cargado || pendienteSubir
                                ? "Reemplazar archivo"
                                : "Adjuntar PDF o Imagen"}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf,image/*"
                              onChange={(e) =>
                                handleSeleccionarDocumento(docItem.key, e)
                              }
                              className="hidden"
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SUBSECCIÓN 2: 2 REFERENCIAS COMERCIALES */}
                <div className="mt-5">
                  <h5 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#1B254B] sm:text-xs">
                    <Users className="h-4 w-4 shrink-0 text-[#1652F0]" />
                    <span>2. Referencias Comerciales (2)</span>
                  </h5>
                  <p className="mt-0.5 text-[11px] text-[#8F9BBA]">
                    Proporciona los datos de 2 clientes corporativos, proveedores o empresas con quienes hayas trabajado recientemente. Completarlas es necesario para desbloquear la creación de paquetes.
                  </p>

                  <div className="mt-2.5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {[0, 1].map((idx) => {
                    const refItem =
                      perfilForm.referencias_comerciales?.[idx] ||
                      EMPTY_REFERENCIAS[idx];
                    return (
                      <div
                        key={idx}
                        className="relative overflow-hidden rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-4 pr-5 text-xs shadow-[0_8px_22px_rgba(98,118,182,0.07)]"
                      >
                        <span
                          className="pointer-events-none absolute top-1/2 right-0 h-14 w-2 -translate-y-1/2 rounded-l-xl"
                          style={{
                            backgroundColor: idx === 0 ? "#1652F0" : "#38BDF8",
                          }}
                        />
                        <span className="mb-3 inline-block rounded-xl bg-[#EEF3FF] px-3 py-1 text-[11px] font-extrabold text-[#1652F0]">
                          Referencia Comercial #{idx + 1}
                        </span>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Nombre del contacto
                            </label>
                            <input
                              type="text"
                              value={refItem.nombre_contacto}
                              onChange={(e) =>
                                handleActualizarReferencia(
                                  idx,
                                  "nombre_contacto",
                                  e.target.value
                                )
                              }
                              placeholder="Ej. Lic. Carlos Méndez"
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Número de contacto
                            </label>
                            <input
                              type="tel"
                              value={refItem.numero_contacto}
                              onChange={(e) =>
                                handleActualizarReferencia(
                                  idx,
                                  "numero_contacto",
                                  e.target.value
                                )
                              }
                              placeholder="Ej. 999 234 5678"
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Correo de contacto
                            </label>
                            <input
                              type="email"
                              value={refItem.correo_contacto}
                              onChange={(e) =>
                                handleActualizarReferencia(
                                  idx,
                                  "correo_contacto",
                                  e.target.value
                                )
                              }
                              placeholder="contacto@empresa.com"
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                              Nombre de la empresa
                            </label>
                            <input
                              type="text"
                              value={refItem.nombre_empresa}
                              onChange={(e) =>
                                handleActualizarReferencia(
                                  idx,
                                  "nombre_empresa",
                                  e.target.value
                                )
                              }
                              placeholder="Ej. Eventos del Sureste S.A."
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              </div>

              <div className="mt-5 flex flex-col items-stretch justify-between gap-3 border-t border-white/70 pt-4 sm:flex-row sm:items-center">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-bold text-[#1B254B]">
                  <input
                    type="checkbox"
                    checked={perfilForm.activo_proveedor}
                    onChange={(e) =>
                      setPerfilForm((p) => ({
                        ...p,
                        activo_proveedor: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#1652F0]"
                  />
                  <span>Negocio disponible actualmente para recibir pedidos</span>
                </label>

                <button
                  type="submit"
                  disabled={savingPerfil}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:opacity-60 sm:w-auto"
                >
                  <Save className="h-4 w-4 shrink-0" />
                  <span>
                    {savingPerfil
                      ? "Guardando..."
                      : registrado
                      ? "Guardar Datos de mi Negocio"
                      : "Crear Perfil de Proveedor"}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* =================================================================
              PESTAÑA 2: MIS PAQUETES Y ACUERDOS ("Paquetes")
             ================================================================= */}
          {activeTab === "paquetes" && (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 border-b border-white/70 pb-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#1652F0]">
                    <Package className="h-5 w-5 stroke-[2]" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                      CATÁLOGO Y PORCENTAJES COMERCIALES
                    </span>
                    <h3 className="truncate text-sm font-extrabold text-[#1B254B] sm:text-lg">
                      Mis Paquetes y Acuerdos ({paquetesFiltrados.length})
                    </h3>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <div className="relative min-w-[210px] flex-1 sm:w-64 sm:flex-initial">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8F9BBA]" />
                    <input
                      type="text"
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                      placeholder="Buscar paquete o categoría..."
                      className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 py-2.5 pr-8 pl-10 text-xs font-medium text-[#1B254B] placeholder-[#8F9BBA] outline-none transition focus:border-[#1652F0] focus:bg-white"
                    />
                    {busqueda && (
                      <button
                        type="button"
                        onClick={() => setBusqueda("")}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-[#8F9BBA] hover:text-[#1B254B]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!puedeCrearPaquetes}
                    onClick={abrirNuevoPaquete}
                    title={
                      puedeCrearPaquetes
                        ? "Agregar un nuevo paquete o servicio"
                        : "Bloqueado: completa tu Perfil y registra al menos 1 sucursal para habilitar esta opción"
                    }
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {puedeCrearPaquetes ? (
                      <Plus className="h-4 w-4 shrink-0 stroke-[2.5]" />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0" />
                    )}
                    <span>Agregar Paquete</span>
                  </button>
                </div>
              </div>

              {!puedeCrearPaquetes ? (
                <div className="rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-8 text-center text-xs text-[#5E6B8A]">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-none bg-[#EEF3FF] text-[#6D28D9]">
                    <Lock className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-extrabold text-[#1B254B]">
                    Creación de paquetes bloqueada temporalmente
                  </p>
                  <p className="mx-auto mt-1.5 max-w-lg leading-relaxed">
                    {mensajeBloqueoPaquetes()}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("perfil")}
                    className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
                  >
                    {tieneSucursal ? (
                      <FileText className="h-4 w-4 shrink-0" />
                    ) : (
                      <MapPin className="h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {tieneSucursal
                        ? "Ir a Perfil → Información Comercial"
                        : "Ir a Perfil para registrar Sucursal"}
                    </span>
                  </button>
                </div>
              ) : paquetesFiltrados.length === 0 ? (
                <div className="rounded-[26px] border-[7px] border-transparent bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#1652F0]">
                    <Package className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-extrabold text-[#1B254B]">
                    {busqueda
                      ? "Ningún paquete coincide con tu búsqueda"
                      : "Aún no has registrado paquetes o servicios"}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs text-[#8F9BBA]">
                    {busqueda
                      ? "Prueba con otro término o limpia el buscador."
                      : "Sube tus opciones (ej. renta de quinta con alberca, mesa de dulces o kits de vasos personalizados) para recibir tu propuesta comercial."}
                  </p>
                  {!busqueda && (
                    <button
                      type="button"
                      onClick={abrirNuevoPaquete}
                      className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
                    >
                      <Plus className="h-4 w-4 shrink-0" />
                      <span>Crear mi Primer Paquete</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-[26px] border-[7px] border-transparent bg-gradient-to-br from-white/45 via-white/32 to-[#EDE9FE]/40 p-3.5 sm:p-5">
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    {paquetesFiltrados.map((paq) => {
                      const esPropuesta =
                        paq.estatus_acuerdo === "Propuesta enviada";
                      const esAcordado =
                        paq.estatus_acuerdo === "Acordado y Activo";
                      const esAjuste =
                        paq.estatus_acuerdo === "Ajuste solicitado";
                      const esRechazado = paq.estatus_acuerdo === "Rechazado";

                      const tabColor = esAcordado
                        ? "#10B981"
                        : esPropuesta
                        ? "#F59E0B"
                        : esRechazado
                        ? "#EF4444"
                        : "#1652F0";

                      return (
                        <div
                          key={paq.idpaquete}
                          className={`relative flex flex-col justify-between overflow-hidden rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-5 pr-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl transition hover:shadow-[0_18px_38px_rgba(98,118,182,0.2)] ${
                            esPropuesta
                              ? "ring-2 ring-amber-300/40"
                              : ""
                          }`}
                        >
                          <span
                            className="pointer-events-none absolute top-1/2 right-0 h-20 w-2.5 -translate-y-1/2 rounded-l-xl"
                            style={{ backgroundColor: tabColor }}
                          />

                          <div>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-block rounded-lg bg-[#EEF3FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1652F0]">
                                    {paq.categoria}
                                  </span>
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#DDF7EC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#17875D]">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    <span>
                                      {paq.sucursal_etiqueta ||
                                        "Todas las sucursales"}
                                    </span>
                                  </span>
                                </div>
                                <h4 className="mt-1.5 text-sm font-extrabold text-[#1B254B] sm:text-base">
                                  {paq.titulo}
                                </h4>
                                {paq.capacidad_sugerida && (
                                  <p className="text-[11px] font-semibold text-[#8F9BBA]">
                                    Capacidad / Unidad: {paq.capacidad_sugerida}
                                  </p>
                                )}
                              </div>

                              <div
                                className={`inline-flex shrink-0 items-center gap-2 rounded-none border border-l-4 px-3 py-1.5 text-xs shadow-2xs ${
                                  esAcordado
                                    ? "border-emerald-300 border-l-[#10B981] bg-[#ECFDF5] text-[#065F46]"
                                    : esPropuesta
                                    ? "border-amber-300 border-l-[#F59E0B] bg-[#FFFBEB] text-[#92400E]"
                                    : esAjuste
                                    ? "border-[#C4B5FD] border-l-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6]"
                                    : esRechazado
                                    ? "border-rose-300 border-l-rose-500 bg-rose-50 text-rose-800"
                                    : "border-[#93C5FD] border-l-[#1652F0] bg-[#EEF3FF] text-[#1B254B]"
                                }`}
                              >
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${
                                    esAcordado
                                      ? "bg-[#10B981]"
                                      : esPropuesta
                                      ? "bg-[#F59E0B]"
                                      : esAjuste
                                      ? "bg-[#6D28D9]"
                                      : esRechazado
                                      ? "bg-rose-500"
                                      : "bg-[#1652F0]"
                                  }`}
                                />
                                <span>
                                  <span className="font-semibold opacity-80">
                                    Estatus:{" "}
                                  </span>
                                  <strong className="font-extrabold">
                                    {paq.estatus_acuerdo}
                                  </strong>
                                </span>
                              </div>
                            </div>

                            {Array.isArray(paq.fotos) && paq.fotos.length > 0 && (
                              <div className="mt-3.5 grid grid-cols-4 gap-2">
                                {paq.fotos.map((src, idx) => (
                                  <img
                                    key={idx}
                                    src={src}
                                    alt={`${paq.titulo} ${idx + 1}`}
                                    className="h-16 w-full rounded-2xl border border-white/70 object-cover sm:h-20"
                                  />
                                ))}
                              </div>
                            )}

                            {paq.incluye && (
                              <p className="mt-3 text-xs text-[#1B254B]">
                                <strong>Incluye:</strong> {paq.incluye}
                              </p>
                            )}
                            {paq.descripcion && (
                              <p className="mt-1 text-xs text-[#8F9BBA]">
                                {paq.descripcion}
                              </p>
                            )}

                            <div className="mt-4 rounded-2xl border-[7px] border-transparent bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/70 pb-2">
                                <span className="font-bold text-[#8F9BBA]">
                                  Tu precio capturado:
                                </span>
                                <strong className="text-sm font-black text-[#1B254B]">
                                  {formatMXN(paq.precio_base_proveedor)}
                                </strong>
                              </div>

                              {paq.estatus_acuerdo === "En revisión" ? (
                                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5E6B8A]">
                                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                                  <span>
                                    En revisión por Recuerdalo.com.mx. Aquí recibirás la propuesta de porcentaje para tu confirmación.
                                  </span>
                                </p>
                              ) : (
                                <div className="mt-2.5 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[#8F9BBA]">
                                      Precio al organizador en catálogo:
                                    </span>
                                    <span className="font-bold text-[#1B254B]">
                                      {formatMXN(paq.precio_publico_final)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[#8F9BBA]">
                                      Porcentaje Recuérdalo (
                                      {paq.porcentaje_recuerdalo}% •{" "}
                                      {paq.modo_calculo === "sumar"
                                        ? "sumado al cliente"
                                        : "comisión sobre precio"}
                                      ):
                                    </span>
                                    <span className="font-bold text-[#1652F0]">
                                      {formatMXN(paq.ganancia_recuerdalo)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between rounded-xl bg-[#DDF7EC] px-3 py-2 font-extrabold text-[#17875D]">
                                    <span>Monto neto que recibes tú:</span>
                                    <span className="text-sm">
                                      {formatMXN(paq.pago_neto_proveedor)}
                                    </span>
                                  </div>

                                  {paq.comentario_admin && (
                                    <p className="mt-1.5 rounded-xl bg-white/60 p-2.5 text-[11px] text-[#1B254B] backdrop-blur-md">
                                      <strong>Nota de Recuérdalo:</strong>{" "}
                                      {paq.comentario_admin}
                                    </p>
                                  )}

                                  {esAcordado &&
                                    paq.fecha_aceptacion_proveedor && (
                                      <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[#17875D]">
                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                        <span>
                                          Acuerdo aceptado el{" "}
                                          {new Date(
                                            paq.fecha_aceptacion_proveedor
                                          ).toLocaleDateString("es-MX")}
                                          .
                                        </span>
                                      </p>
                                    )}
                                </div>
                              )}

                              {esPropuesta && (
                                <div className="mt-3 border-t border-amber-200/80 pt-3">
                                  <p className="mb-2 text-[11px] font-bold text-amber-950">
                                    ¿Estás de acuerdo con este porcentaje y el monto neto a recibir?
                                  </p>
                                  <div className="flex flex-col gap-2 sm:flex-row">
                                    <button
                                      type="button"
                                      disabled={respondingId === paq.idpaquete}
                                      onClick={() =>
                                        handleResponderPropuesta(
                                          paq.idpaquete,
                                          "aceptar"
                                        )
                                      }
                                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:opacity-60"
                                    >
                                      <Check className="h-4 w-4 shrink-0 stroke-[2.5]" />
                                      <span>Estoy de acuerdo, autorizar</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAjusteAbiertoId(
                                          ajusteAbiertoId === paq.idpaquete
                                            ? null
                                            : paq.idpaquete
                                        );
                                        setComentarioAjuste(
                                          paq.comentario_proveedor || ""
                                        );
                                      }}
                                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2 text-xs font-semibold text-[#4E5A78] transition hover:text-[#6D28D9]"
                                    >
                                      <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                                      <span>Solicitar ajuste</span>
                                    </button>
                                  </div>

                                  {ajusteAbiertoId === paq.idpaquete && (
                                    <div className="mt-2.5 space-y-2 rounded-xl bg-white/60 p-2.5 backdrop-blur-md">
                                      <textarea
                                        rows={2}
                                        value={comentarioAjuste}
                                        onChange={(e) =>
                                          setComentarioAjuste(e.target.value)
                                        }
                                        placeholder="Escribe tu comentario o propuesta para el administrador..."
                                        className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-2 text-xs text-[#1B254B] outline-none focus:border-[#1652F0]"
                                      />
                                      <button
                                        type="button"
                                        disabled={respondingId === paq.idpaquete}
                                        onClick={() =>
                                          handleResponderPropuesta(
                                            paq.idpaquete,
                                            "solicitar_ajuste",
                                            comentarioAjuste
                                          )
                                        }
                                        className="w-full cursor-pointer rounded-none bg-[#6D28D9] py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
                                      >
                                        Enviar comentario al administrador
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/70 pt-3 text-[11px]">
                            <div className="flex items-center gap-3 text-[#8F9BBA]">
                              <span className="inline-flex items-center gap-1 font-semibold">
                                <Eye className="h-3.5 w-3.5 shrink-0" />
                                <span>{paq.vistas_contador} vistas</span>
                              </span>
                              <span className="inline-flex items-center gap-1 font-semibold">
                                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                                <span>
                                  {paq.clics_solicitud_contador} solicitudes
                                </span>
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleDisponibilidad(paq)}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-none px-3 py-1.5 font-semibold transition ${
                                  paq.disponible_proveedor
                                    ? "bg-[#6D28D9] text-white shadow-xs hover:bg-[#5B21B6]"
                                    : "border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#5E6B8A] hover:text-[#6D28D9]"
                                }`}
                              >
                                {paq.disponible_proveedor ? (
                                  <>
                                    <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span>Disponible</span>
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span>En pausa</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => abrirEditarPaquete(paq)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-none border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-1.5 font-semibold text-[#4E5A78] transition hover:border-[#6D28D9]/40 hover:text-[#6D28D9]"
                              >
                                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                                <span>Editar</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleEliminarPaquete(paq)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-none border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-600 transition hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5 shrink-0" />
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

          {/* =================================================================
              PESTAÑA 3: HISTORIAL DE VENTAS Y LIQUIDACIONES + RESUMEN OPERATIVO
             ================================================================= */}
          {activeTab === "historial" && (
            <div className="space-y-6 rounded-[26px] border-[7px] border-transparent bg-gradient-to-br from-white/40 via-white/30 to-[#EDE9FE]/40 p-3.5 ring-1 ring-inset ring-white/40 backdrop-blur-md sm:p-6">
              {/* BLOQUE 1 EN ESTA VISTA: RESUMEN OPERATIVO (4 TARJETAS ESTILO "BILLS") */}
              <div>
                <h3 className="mb-3.5 text-base font-extrabold tracking-tight text-[#1B254B] sm:text-lg">
                  Resumen Operativo
                </h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 sm:gap-5">
                  {/* Tarjeta 1: Paquetes y Acordados */}
                  <div
                    onClick={() => setActiveTab("paquetes")}
                    className="group relative cursor-pointer overflow-hidden rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-5 pr-6 shadow-[0_14px_32px_rgba(98,118,182,0.10)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(98,118,182,0.16)]"
                  >
                    <span className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl bg-[#1652F0]" />
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#1B254B]">
                        <CalendarCheck2 className="h-5 w-5 stroke-[1.9]" />
                      </div>
                      <MetricRing
                        percent={resumenOperativo.pctActivos || 25}
                        color="#1652F0"
                        labelText={`${resumenOperativo.pctActivos}%`}
                      />
                    </div>
                    <p className="mt-3 text-xs font-medium text-[#8F9BBA]">
                      Paquetes y activos
                    </p>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tracking-tight text-[#1B254B]">
                        {metricas.totalPaquetes}
                      </span>
                      <span className="text-lg font-bold text-[#8F9BBA]">
                        - {metricas.paquetesAcordados}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-[#8F9BBA]">
                      Publicados en catálogo: {metricas.paquetesAcordados}
                    </p>
                  </div>

                  {/* Tarjeta 2: Propuestas por firmar */}
                  <div
                    onClick={() => setActiveTab("paquetes")}
                    className="group relative cursor-pointer overflow-hidden rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-5 pr-6 shadow-[0_14px_32px_rgba(98,118,182,0.10)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(98,118,182,0.16)]"
                  >
                    <span className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl bg-[#38BDF8]" />
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#1B254B]">
                        <ClipboardCheck className="h-5 w-5 stroke-[1.9]" />
                      </div>
                      <MetricRing
                        percent={resumenOperativo.pctPropuestas || 18}
                        color="#38BDF8"
                        labelText={`+${metricas.propuestasPendientes}`}
                      />
                    </div>
                    <p className="mt-3 text-xs font-medium text-[#8F9BBA]">
                      Propuestas por firmar
                    </p>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tracking-tight text-[#1B254B]">
                        {metricas.propuestasPendientes}
                      </span>
                      <span className="text-lg font-bold text-[#8F9BBA]">
                        - {resumenOperativo.enRevisionCount}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-[#8F9BBA]">
                      En revisión por admin: {resumenOperativo.enRevisionCount}
                    </p>
                  </div>

                  {/* Tarjeta 3: Vistas en eventos */}
                  <div className="relative overflow-hidden rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-5 pr-6 shadow-[0_14px_32px_rgba(98,118,182,0.10)]">
                    <span className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl bg-[#6D28D9]" />
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#1B254B]">
                        <Eye className="h-5 w-5 stroke-[1.9]" />
                      </div>
                      <MetricRing
                        percent={Math.min(
                          100,
                          Math.max(12, metricas.totalVistas * 4)
                        )}
                        color="#6D28D9"
                        labelText={`${metricas.totalVistas}`}
                        textColor="#6D28D9"
                      />
                    </div>
                    <p className="mt-3 text-xs font-medium text-[#8F9BBA]">
                      Vistas en eventos
                    </p>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tracking-tight text-[#1B254B]">
                        {metricas.totalVistas}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-[#8F9BBA]">
                      Consultas de anfitriones reales
                    </p>
                  </div>

                  {/* Tarjeta 4: Solicitudes y cierres */}
                  <div className="relative overflow-hidden rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-5 pr-6 shadow-[0_14px_32px_rgba(98,118,182,0.10)]">
                    <span className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl bg-[#10B981]" />
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#1B254B]">
                        <Sparkles className="h-5 w-5 stroke-[1.9]" />
                      </div>
                      <MetricRing
                        percent={resumenOperativo.pctConversion || 20}
                        color="#10B981"
                        labelText={`${resumenOperativo.pctConversion}%`}
                        textColor="#17875D"
                      />
                    </div>
                    <p className="mt-3 text-xs font-medium text-[#8F9BBA]">
                      Solicitudes y cierres
                    </p>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tracking-tight text-[#1B254B]">
                        {metricas.totalSolicitudes}
                      </span>
                      <span className="text-lg font-bold text-[#8F9BBA]">
                        - {metricas.ventasCerradas}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-[#8F9BBA]">
                      Ventas confirmadas: {metricas.ventasCerradas}
                    </p>
                  </div>
                </div>
              </div>

              {/* BLOQUE 2 EN ESTA VISTA: HISTORIAL DE VENTAS Y LIQUIDACIONES ("HISTORY") */}
              <div>
                <div className="mb-3.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-extrabold tracking-tight text-[#1B254B] sm:text-lg">
                      Historial de Ventas y Liquidaciones ({ventasFiltradas.length})
                    </h3>
                    <span className="rounded-xl bg-[#DDF7EC] px-3 py-1 text-[11px] font-extrabold text-[#17875D]">
                      Recibido: {formatMXN(metricas.totalRecibidoProveedor)}
                    </span>
                    <span className="rounded-xl bg-white px-3 py-1 text-[11px] font-extrabold text-[#1652F0] shadow-2xs">
                      Por liquidar: {formatMXN(metricas.saldoPorRecibir)}
                    </span>
                  </div>

                  {ventasAsignadas.length > 0 && (
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8F9BBA]" />
                      <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar folio o paquete..."
                        className="w-full rounded-2xl border border-white/80 bg-white/70 py-2 pr-8 pl-10 text-xs font-medium text-[#1B254B] placeholder-[#8F9BBA] shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] backdrop-blur-md outline-none focus:border-[#1652F0] focus:bg-white"
                      />
                    </div>
                  )}
                </div>

                {ventasFiltradas.length === 0 ? (
                  <div className="rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl px-5 py-7 text-center text-xs text-[#8F9BBA] shadow-[0_10px_26px_rgba(98,118,182,0.08)]">
                    Cuando Recuerdalo.com.mx confirme un pedido de alguno de tus paquetes, aparecerá aquí cada registro con su folio, fecha de evento, tu pago neto y el estatus de liquidación.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {ventasFiltradas.map((v) => {
                      const liquidado =
                        v.estatus_liquidacion_proveedor ===
                        "Liquidado al proveedor";
                      const anticipo =
                        v.estatus_liquidacion_proveedor === "Anticipo enviado";
                      const saldoRestante = Math.max(
                        0,
                        (Number(v.pago_neto_proveedor) || 0) -
                          (Number(v.monto_pagado_proveedor) || 0)
                      );

                      return (
                        <div
                          key={v.idsolicitud}
                          className="grid grid-cols-1 items-center gap-3 rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl px-4 py-3.5 text-xs shadow-[0_10px_26px_rgba(98,118,182,0.08)] sm:px-5 lg:grid-cols-12"
                        >
                          <div className="flex min-w-0 items-center gap-3 lg:col-span-4">
                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[#1652F0]">
                              <DollarSign className="h-4 w-4 stroke-[2.4]" />
                              <span
                                className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                                  liquidado
                                    ? "bg-[#10B981]"
                                    : anticipo
                                    ? "bg-[#1652F0]"
                                    : "bg-amber-400"
                                }`}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-extrabold text-[#1B254B]">
                                {v.paquete_titulo}
                              </p>
                              <p className="font-mono text-[10px] font-bold text-[#8F9BBA]">
                                {v.folio}
                                {v.invitados_estimados > 0
                                  ? ` • ${v.invitados_estimados} inv.`
                                  : ""}
                              </p>
                              {v.ubicacion_mapa && (
                                <a
                                  href={v.ubicacion_mapa}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#1652F0] hover:underline"
                                >
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  <span>Ver ubicación de entrega</span>
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="text-[#8F9BBA] lg:col-span-2">
                            <span className="block text-[10px] uppercase lg:hidden">
                              Evento
                            </span>
                            <span className="font-semibold text-[#5E6B8A]">
                              {v.fecha_evento || "Por confirmar"}
                            </span>
                          </div>

                          <div className="lg:col-span-2">
                            <span className="block text-[10px] text-[#8F9BBA]">
                              Pago Neto
                            </span>
                            <strong className="font-extrabold text-[#1B254B]">
                              {formatMXN(v.pago_neto_proveedor)}
                            </strong>
                          </div>

                          <div className="lg:col-span-2">
                            <span className="block text-[10px] text-[#8F9BBA]">
                              Abonado / Saldo
                            </span>
                            <span className="font-bold text-[#17875D]">
                              {formatMXN(v.monto_pagado_proveedor)}
                            </span>
                            {saldoRestante > 0 && (
                              <span className="ml-1 text-[10px] font-semibold text-[#8F9BBA]">
                                ({formatMXN(saldoRestante)})
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-start lg:col-span-2 lg:justify-end">
                            <span
                              className={`inline-flex items-center justify-center rounded-xl px-4 py-1.5 text-[11px] font-extrabold ${
                                liquidado
                                  ? "bg-[#DDF7EC] text-[#17875D]"
                                  : anticipo
                                  ? "bg-[#EEF3FF] text-[#1652F0]"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {liquidado
                                ? "Liquidado"
                                : anticipo
                                ? "Anticipo enviado"
                                : "Pendiente"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          MODAL CREAR / EDITAR PAQUETE
         ===================================================================== */}
      {showPaqueteModal && (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B254B]/55 p-3 backdrop-blur-xs sm:p-4"
          onClick={() => !savingPaquete && setShowPaqueteModal(false)}
        >
          <form
            onSubmit={handleGuardarPaquete}
            onClick={(e) => e.stopPropagation()}
            className="acrylic-scroll max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-none border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-5 shadow-[0_24px_60px_rgba(98,118,182,0.38)] sm:p-7"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/70 pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                  {editingPaqueteId
                    ? "EDITAR PAQUETE"
                    : "NUEVO PAQUETE O SERVICIO"}
                </span>
                <h3 className="text-base font-extrabold text-[#1B254B] sm:text-lg">
                  {editingPaqueteId
                    ? "Actualizar información del paquete"
                    : "Registrar paquete para eventos"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPaqueteModal(false)}
                className="rounded-xl p-1.5 text-[#8F9BBA] hover:bg-[#EEF3FF] hover:text-[#1B254B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-2xl border border-[#1652F0]/25 bg-[#EEF3FF]/85 p-3.5 text-[11px] text-[#1B254B]">
                <p className="flex items-center gap-1.5 font-extrabold text-[#1652F0]">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>Antes de publicar, considera estos 3 puntos en tu precio:</span>
                </p>
                <ol className="mt-2 space-y-1.5">
                  <li className="flex gap-2">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1652F0] text-[9px] font-extrabold text-white">
                      1
                    </span>
                    <span>
                      <strong>IVA del 16%</strong>: inclúyelo en el precio de tu
                      producto o servicio.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1652F0] text-[9px] font-extrabold text-white">
                      2
                    </span>
                    <span>
                      <strong>Costo de envío</strong>: considera el pago del envío
                      dentro de tu precio.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-[9px] font-extrabold text-white">
                      3
                    </span>
                    <span>
                      <strong>Comisión de Recuerdalo.com.mx</strong>: contempla un
                      máximo del 7%. Baja a 6% desde 5 pedidos cerrados en el
                      mes y a 5% desde 10 pedidos cerrados.
                    </span>
                  </li>
                </ol>
              </div>

              <div>
                <label className="mb-1.5 block font-bold text-[#1B254B]">
                  Nombre del Paquete, Espacio o Producto *
                </label>
                <input
                  type="text"
                  required
                  value={paqueteForm.titulo}
                  onChange={(e) =>
                    setPaqueteForm((p) => ({ ...p, titulo: e.target.value }))
                  }
                  placeholder="Ej. Mesa de Dulces Premium 80 Personas / Renta de Quinta con Alberca"
                  className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-bold text-[#1B254B]">
                    Categoría *
                  </label>
                  <select
                    value={paqueteForm.categoria}
                    onChange={(e) =>
                      setPaqueteForm((p) => ({
                        ...p,
                        categoria: e.target.value,
                      }))
                    }
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2.5 font-semibold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                  >
                    {categorias.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block font-bold text-[#1B254B]">
                    Precio Base ($ MXN) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={paqueteForm.precio_base_proveedor}
                    onChange={(e) =>
                      setPaqueteForm((p) => ({
                        ...p,
                        precio_base_proveedor: e.target.value,
                      }))
                    }
                    placeholder="Ej. 2500"
                    className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 font-bold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-bold text-[#1B254B]">
                  Sucursal a la que pertenece este servicio o producto *
                </label>
                <select
                  required
                  value={paqueteForm.sucursal_seleccion || "ALL"}
                  onChange={(e) =>
                    setPaqueteForm((p) => ({
                      ...p,
                      sucursal_seleccion: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 font-semibold text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                >
                  <option value="ALL">
                    Todas las sucursales ({sucursalesGuardadas.length})
                  </option>
                  {sucursalesGuardadas.map((suc) => (
                    <option key={suc.idsucursal} value={String(suc.idsucursal)}>
                      {suc.nombre_sucursal} — {suc.municipio}, {suc.estado} (
                      {suc.direccion})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#8F9BBA]">
                  Los organizadores verán este paquete automáticamente cuando su evento coincida con el Estado y Municipio de la(s) sucursal(es) seleccionada(s).
                </p>
              </div>

              <div>
                <label className="mb-1.5 block font-bold text-[#1B254B]">
                  Capacidad o Unidad (Opcional)
                </label>
                <input
                  type="text"
                  value={paqueteForm.capacidad_sugerida}
                  onChange={(e) =>
                    setPaqueteForm((p) => ({
                      ...p,
                      capacidad_sugerida: e.target.value,
                    }))
                  }
                  placeholder="Ej. Para 50 a 80 invitados / Renta por 8 horas / Paquete de 100 piezas"
                  className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-bold text-[#1B254B]">
                  ¿Qué incluye exactamente este paquete?
                </label>
                <textarea
                  rows={3}
                  value={paqueteForm.incluye}
                  onChange={(e) =>
                    setPaqueteForm((p) => ({ ...p, incluye: e.target.value }))
                  }
                  placeholder="Ej. Incluye montaje, mobiliario decorativo, 8 variedades de dulces, vasos personalizados..."
                  className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-bold text-[#1B254B]">
                  Condiciones o Notas Adicionales (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={paqueteForm.descripcion}
                  onChange={(e) =>
                    setPaqueteForm((p) => ({
                      ...p,
                      descripcion: e.target.value,
                    }))
                  }
                  placeholder="Ej. Se requiere reservar con 7 días de anticipación..."
                  className="w-full rounded-2xl border border-white/80 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-bold text-[#1B254B]">
                    Fotografías del Paquete ({paqueteForm.fotos.length}/4)
                  </label>
                  <input
                    ref={fotosInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadFotosPaquete}
                    className="hidden"
                  />
                  {paqueteForm.fotos.length < 4 && (
                    <button
                      type="button"
                      onClick={() => fotosInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
                    >
                      <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>Subir fotos</span>
                    </button>
                  )}
                </div>

                {paqueteForm.fotos.length === 0 ? (
                  <div
                    onClick={() => fotosInputRef.current?.click()}
                    className="cursor-pointer rounded-2xl border border-dashed border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 text-center text-[11px] text-[#8F9BBA] hover:border-[#1652F0]"
                  >
                    Haz clic aquí para agregar hasta 4 fotos atractivas de tu espacio, dulces o productos.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {paqueteForm.fotos.map((src, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={src}
                          alt={`Foto ${idx + 1}`}
                          className="h-20 w-full rounded-2xl border border-white/80 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPaqueteForm((p) => ({
                              ...p,
                              fotos: p.fotos.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white hover:bg-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#EEF3FF] p-3.5 text-[11px] text-[#1B254B]">
                <Info className="mr-1 inline h-3.5 w-3.5 text-[#1652F0]" />
                Al guardar, el equipo de <strong>Recuerdalo.com.mx</strong>{" "}
                revisará tu paquete y te enviará la propuesta de porcentaje comercial para que la autorices desde este panel.
              </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={savingPaquete}
                onClick={() => setShowPaqueteModal(false)}
                className="w-full cursor-pointer rounded-none border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-4 py-2 text-xs font-semibold text-[#4E5A78] transition hover:text-[#6D28D9] sm:w-auto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingPaquete}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:opacity-60 sm:w-auto"
              >
                <Save className="h-4 w-4 shrink-0" />
                <span>
                  {savingPaquete
                    ? "Guardando..."
                    : editingPaqueteId
                    ? "Guardar Cambios"
                    : "Registrar Paquete"}
                </span>
              </button>
            </div>
          </form>
        </div>
        </Portal>
      )}
    </div>
  );
}
