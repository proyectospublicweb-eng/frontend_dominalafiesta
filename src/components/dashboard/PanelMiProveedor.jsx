import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  Eye,
  Handshake,
  Hourglass,
  Image as ImageIcon,
  Info,
  MapPin,
  MessageSquare,
  Package,
  PauseCircle,
  Phone,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import catalogosMexico from "../../utils/catalogosMexico.json";
import {
  getMiPerfilProveedorRequest,
  guardarMiPerfilProveedorRequest,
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
        const scale = Math.max(srcW, srcH) > maxSide ? maxSide / Math.max(srcW, srcH) : 1;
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

function formatMXN(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  });
}

export default function PanelMiProveedor({ onDataChanged }) {
  const [loading, setLoading] = useState(true);
  const [savingPerfil, setSavingPerfil] = useState(false);
  const [savingPaquete, setSavingPaquete] = useState(false);
  const [respondingId, setRespondingId] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [registrado, setRegistrado] = useState(false);
  const [categorias, setCategorias] = useState(DEFAULT_CATEGORIAS);
  const [paquetes, setPaquetes] = useState([]);
  const [metricas, setMetricas] = useState({
    totalPaquetes: 0,
    paquetesAcordados: 0,
    propuestasPendientes: 0,
    totalVistas: 0,
    totalSolicitudes: 0,
  });

  const [perfilForm, setPerfilForm] = useState({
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
    notas_admin: "",
    activo_proveedor: true,
  });

  const [showPaqueteModal, setShowPaqueteModal] = useState(false);
  const [editingPaqueteId, setEditingPaqueteId] = useState(null);
  const [paqueteForm, setPaqueteForm] = useState({
    titulo: "",
    categoria: DEFAULT_CATEGORIAS[0],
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
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 5000);
    } else {
      setNotice(msg);
      setTimeout(() => setNotice(""), 4500);
    }
  };

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const { data } = await getMiPerfilProveedorRequest();
      if (Array.isArray(data?.categoriasDisponibles) && data.categoriasDisponibles.length > 0) {
        setCategorias(data.categoriasDisponibles);
      }
      setRegistrado(Boolean(data?.registrado));
      if (data?.perfil) {
        setPerfilForm({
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
          notas_admin: data.perfil.notas_admin || "",
          activo_proveedor: data.perfil.activo_proveedor !== false,
        });
      }
      setPaquetes(Array.isArray(data?.paquetes) ? data.paquetes : []);
      if (data?.metricas) {
        setMetricas(data.metricas);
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

  const estadosLista = useMemo(
    () => (Array.isArray(catalogosMexico?.estados) ? catalogosMexico.estados : []),
    []
  );

  const municipiosDisponibles = useMemo(() => {
    const est = perfilForm.estado_cobertura;
    if (!est || est === "Ningúno") return [];
    return catalogosMexico?.municipiosPorEstado?.[est] || [];
  }, [perfilForm.estado_cobertura]);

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

  const handleGuardarPerfil = async (e) => {
    e.preventDefault();
    try {
      setSavingPerfil(true);
      setErrorMsg("");
      const { data } = await guardarMiPerfilProveedorRequest(perfilForm);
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
    setEditingPaqueteId(null);
    setPaqueteForm({
      titulo: "",
      categoria: perfilForm.categoria_principal || categorias[0],
      capacidad_sugerida: "",
      precio_base_proveedor: "",
      incluye: "",
      descripcion: "",
      fotos: [],
    });
    setShowPaqueteModal(true);
  };

  const abrirEditarPaquete = (paq) => {
    setEditingPaqueteId(paq.idpaquete);
    setPaqueteForm({
      titulo: paq.titulo || "",
      categoria: paq.categoria || perfilForm.categoria_principal || categorias[0],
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
      <div className="rounded-3xl border border-[#E6E9F4] bg-white p-8 text-center shadow-xs">
        <p className="inline-flex items-center justify-center gap-2 text-sm font-bold text-[#6C7EE1]">
          <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
          <span>Cargando tu panel de proveedor...</span>
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-5 sm:space-y-6">
      {notice && (
        <div className="fixed right-4 bottom-4 left-4 z-50 rounded-2xl border border-[#4CE0B3]/50 bg-[#2D3047] px-4 py-3 text-xs font-bold text-white shadow-xl sm:left-auto sm:max-w-md">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="fixed right-4 bottom-4 left-4 z-50 rounded-2xl border border-rose-400/50 bg-rose-950 px-4 py-3 text-xs font-bold text-rose-100 shadow-xl sm:left-auto sm:max-w-md">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* CABECERA DEL PANEL DE PROVEEDOR */}
      <div className="rounded-3xl border border-[#6C7EE1]/30 bg-gradient-to-r from-[#2D3047] via-[#252842] to-[#1E2135] p-4 text-white shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4CE0B3]/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#4CE0B3]">
              <Store className="h-3.5 w-3.5 shrink-0" />
              <span>Programa de Proveedores Aliados • Recuerdalo.com.mx</span>
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-white sm:text-2xl">
              {registrado
                ? perfilForm.nombre_comercial || "Mi Negocio Proveedor"
                : "Registra tu Negocio y Ofrece Paquetes para Eventos"}
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-[#A5ACC7]">
              Administra tus paquetes (quintas con alberca, mesas de dulces,
              vasos/utilería, mobiliario o banquetes), revisa la propuesta de
              porcentaje de Recuérdalo y consulta cuántos clientes se interesan
              en tus servicios.
            </p>
          </div>

          {registrado && (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                  perfilForm.estatus_perfil === "Aprobado"
                    ? "bg-emerald-500/20 text-[#4CE0B3]"
                    : perfilForm.estatus_perfil === "Rechazado"
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-amber-500/20 text-amber-300"
                }`}
              >
                <BadgeCheck className="h-4 w-4 shrink-0" />
                <span>Perfil: {perfilForm.estatus_perfil}</span>
              </span>

              <button
                type="button"
                onClick={cargarDatos}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>Actualizar</span>
              </button>
            </div>
          )}
        </div>

        {/* MÉTRICAS RÁPIDAS DEL PROVEEDOR */}
        {registrado && (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9BA9FF]">
                Paquetes Registrados
              </span>
              <p className="mt-1 text-xl font-black text-white">
                {metricas.totalPaquetes}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#4CE0B3]">
                Acordados y Activos
              </span>
              <p className="mt-1 text-xl font-black text-[#4CE0B3]">
                {metricas.paquetesAcordados}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Vistas de Organizadores
              </span>
              <p className="mt-1 text-xl font-black text-white">
                {metricas.totalVistas}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-pink-300">
                Solicitudes / Clics
              </span>
              <p className="mt-1 text-xl font-black text-white">
                {metricas.totalSolicitudes}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* AVISO SI TIENE PROPUESTAS DE PORCENTAJE PENDIENTES DE ACEPTAR */}
      {metricas.propuestasPendientes > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-400/60 bg-amber-50 p-4 text-amber-950 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Handshake className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs font-extrabold sm:text-sm">
                Tienes {metricas.propuestasPendientes} propuesta(s) de porcentaje enviada(s) por Recuerdalo.com.mx
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                Revisa abajo en la sección «Mis Paquetes» el monto neto que recibirás por venta y haz clic en «Estoy de acuerdo» para autorizar su publicación.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECCIÓN 1: FORMULARIO DE DATOS GENERALES DEL NEGOCIO */}
      <form
        onSubmit={handleGuardarPerfil}
        className="rounded-3xl border border-[#E6E9F4] bg-white p-4 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F2F8] pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-[#5C4EE5]">
              <Building2 className="h-5 w-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5C4EE5]">
                PASO 1 • PERFIL COMERCIAL
              </span>
              <h3 className="truncate text-sm font-extrabold text-[#1E2235] sm:text-base">
                Datos de tu Negocio o Servicio
              </h3>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-lg bg-[#F7F8FC] px-2.5 py-1 text-[11px] font-semibold text-[#6E748A]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#5C4EE5]" />
            <span>Tu teléfono directo es privado (solo coordinación con Recuérdalo)</span>
          </span>
        </div>

        {perfilForm.notas_admin && (
          <div className="mb-4 rounded-2xl border border-[#6C7EE1]/30 bg-[#F5F7FF] p-3.5 text-xs text-[#2D3047]">
            <strong className="text-[#5C4EE5]">Nota del equipo Recuérdalo:</strong>{" "}
            {perfilForm.notas_admin}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {/* Logo o foto principal del negocio */}
          <div className="flex flex-col items-start gap-3 sm:col-span-2 lg:col-span-4">
            <label className="block text-xs font-bold text-[#2D3047]">
              Logo o Foto Principal del Negocio
            </label>
            <div className="flex w-full items-center gap-3.5 rounded-2xl border border-[#E6E9F4] bg-[#F7F8FC] p-3">
              {perfilForm.logo_url ? (
                <img
                  src={perfilForm.logo_url}
                  alt="Logo negocio"
                  className="h-16 w-16 shrink-0 rounded-xl border border-[#DCE0F0] object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#B8C0E0] bg-white text-[#8E94A9]">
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
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#5C4EE5] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#4B3DD6]"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" />
                  <span>{perfilForm.logo_url ? "Cambiar imagen" : "Subir imagen"}</span>
                </button>
                {perfilForm.logo_url && (
                  <button
                    type="button"
                    onClick={() => setPerfilForm((p) => ({ ...p, logo_url: "" }))}
                    className="ml-2 text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    Quitar
                  </button>
                )}
                <p className="text-[10px] text-[#8E94A9]">
                  Se optimiza automáticamente en alta calidad WebP.
                </p>
              </div>
            </div>
          </div>

          <div className="sm:col-span-1 lg:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
              Nombre Comercial del Negocio *
            </label>
            <input
              type="text"
              required
              value={perfilForm.nombre_comercial}
              onChange={(e) =>
                setPerfilForm((p) => ({ ...p, nombre_comercial: e.target.value }))
              }
              placeholder="Ej. Quinta Azul Alberca / Dulce Fiesta"
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-medium text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-1 lg:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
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
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-semibold text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            >
              {categorias.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1 lg:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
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
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-medium text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-1 lg:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
              Estado donde Ofreces Servicio
            </label>
            <select
              value={perfilForm.estado_cobertura}
              onChange={(e) =>
                setPerfilForm((p) => ({
                  ...p,
                  estado_cobertura: e.target.value,
                  municipio_cobertura: "Ningúno",
                }))
              }
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-semibold text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            >
              <option value="Ningúno">Ningúno / Nacional</option>
              {estadosLista.map((est) => (
                <option key={est.key} value={est.nombre}>
                  {est.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1 lg:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
              Municipio Base
            </label>
            <select
              disabled={
                !perfilForm.estado_cobertura ||
                perfilForm.estado_cobertura === "Ningúno"
              }
              value={perfilForm.municipio_cobertura}
              onChange={(e) =>
                setPerfilForm((p) => ({
                  ...p,
                  municipio_cobertura: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-semibold text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white disabled:opacity-60"
            >
              <option value="Ningúno">Todos / Seleccionar</option>
              {municipiosDisponibles.map((mun) => (
                <option
                  key={typeof mun === "string" ? mun : mun.nombre}
                  value={typeof mun === "string" ? mun : mun.nombre}
                >
                  {typeof mun === "string" ? mun : mun.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1 lg:col-span-6">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
              Zonas de Cobertura o Modalidad de Entrega
            </label>
            <input
              type="text"
              value={perfilForm.cobertura_notas}
              onChange={(e) =>
                setPerfilForm((p) => ({ ...p, cobertura_notas: e.target.value }))
              }
              placeholder="Ej. Toda la ciudad y municipios cercanos / Envíos a domicilio"
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-medium text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-6">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
              Página de Facebook / Instagram / Catálogo (Privado para verificación)
            </label>
            <input
              type="text"
              value={perfilForm.redes_sociales}
              onChange={(e) =>
                setPerfilForm((p) => ({ ...p, redes_sociales: e.target.value }))
              }
              placeholder="Ej. facebook.com/minegocio o @minegocio"
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-medium text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-12">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
              Descripción Breve de tus Servicios
            </label>
            <textarea
              rows={2}
              value={perfilForm.descripcion}
              onChange={(e) =>
                setPerfilForm((p) => ({ ...p, descripcion: e.target.value }))
              }
              placeholder="Describe qué ofreces, experiencia, horarios o detalles clave de tu negocio..."
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] p-3 text-xs font-medium text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-col items-stretch justify-between gap-3 border-t border-[#F0F2F8] pt-4 sm:flex-row sm:items-center">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#2D3047]">
            <input
              type="checkbox"
              checked={perfilForm.activo_proveedor}
              onChange={(e) =>
                setPerfilForm((p) => ({
                  ...p,
                  activo_proveedor: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded accent-[#5C4EE5]"
            />
            <span>Negocio disponible actualmente para recibir pedidos</span>
          </label>

          <button
            type="submit"
            disabled={savingPerfil}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5C4EE5] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#4B3DD6] disabled:opacity-60 sm:w-auto"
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

      {/* SECCIÓN 2: MIS PAQUETES Y ACUERDOS DE PORCENTAJE CON RECUÉRDALO */}
      <div className="rounded-3xl border border-[#E6E9F4] bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#F0F2F8] pb-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]">
              <Package className="h-5 w-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#059669]">
                PASO 2 • CATÁLOGO Y ACUERDOS COMERCIALES
              </span>
              <h3 className="truncate text-sm font-extrabold text-[#1E2235] sm:text-base">
                Mis Paquetes, Espacios o Artículos ({paquetes.length})
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={!registrado}
            onClick={abrirNuevoPaquete}
            title={
              registrado
                ? "Agregar un nuevo paquete o servicio"
                : "Primero guarda los datos de tu negocio en el Paso 1"
            }
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Plus className="h-4 w-4 shrink-0 stroke-[2.5]" />
            <span>Agregar Paquete o Servicio</span>
          </button>
        </div>

        {!registrado ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#DCE0F0] bg-[#F7F8FC] p-6 text-center text-xs text-[#6E748A]">
            Completa y guarda primero el <strong>Paso 1 (Datos de tu Negocio)</strong> para empezar a subir tus paquetes, fotos y precios.
          </div>
        ) : paquetes.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#DCE0F0] bg-[#F7F8FC] p-8 text-center">
            <Package className="mx-auto h-8 w-8 text-[#8E94A9]" />
            <p className="mt-2 text-sm font-bold text-[#2D3047]">
              Aún no has subido paquetes o productos
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#6E748A]">
              Agrega tus opciones (ej. «Paquete de dulces para 50 personas», «Renta de quinta con alberca» o «Kit de 100 vasos personalizados») para que Recuérdalo te envíe la propuesta de acuerdo comercial.
            </p>
            <button
              type="button"
              onClick={abrirNuevoPaquete}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#5C4EE5] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#4B3DD6]"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Crear mi Primer Paquete</span>
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
            {paquetes.map((paq) => {
              const esPropuesta = paq.estatus_acuerdo === "Propuesta enviada";
              const esAcordado = paq.estatus_acuerdo === "Acordado y Activo";
              const esAjuste = paq.estatus_acuerdo === "Ajuste solicitado";
              const esRechazado = paq.estatus_acuerdo === "Rechazado";

              return (
                <div
                  key={paq.idpaquete}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    esPropuesta
                      ? "border-amber-400 bg-amber-50/40 ring-2 ring-amber-400/20"
                      : esAcordado
                      ? "border-emerald-300 bg-white"
                      : "border-[#E6E9F4] bg-[#F9FAFD]"
                  }`}
                >
                  <div>
                    {/* Cabecera de la tarjeta del paquete */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-md bg-[#ECEFFA] px-2 py-0.5 text-[10px] font-bold text-[#5C4EE5]">
                          {paq.categoria}
                        </span>
                        <h4 className="mt-1 text-sm font-extrabold text-[#1E2235] sm:text-base">
                          {paq.titulo}
                        </h4>
                        {paq.capacidad_sugerida && (
                          <p className="text-[11px] font-semibold text-[#6E748A]">
                            Capacidad / Unidad: {paq.capacidad_sugerida}
                          </p>
                        )}
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                          esAcordado
                            ? "bg-emerald-500/15 text-emerald-700"
                            : esPropuesta
                            ? "bg-amber-500/20 text-amber-800"
                            : esAjuste
                            ? "bg-indigo-500/15 text-indigo-700"
                            : esRechazado
                            ? "bg-rose-500/15 text-rose-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {paq.estatus_acuerdo}
                      </span>
                    </div>

                    {/* Mini galería de fotos */}
                    {Array.isArray(paq.fotos) && paq.fotos.length > 0 && (
                      <div className="mt-3 grid grid-cols-4 gap-2">
                        {paq.fotos.map((src, idx) => (
                          <img
                            key={idx}
                            src={src}
                            alt={`${paq.titulo} ${idx + 1}`}
                            className="h-16 w-full rounded-xl border border-[#E6E9F4] object-cover sm:h-20"
                          />
                        ))}
                      </div>
                    )}

                    {paq.incluye && (
                      <p className="mt-3 text-xs text-[#2D3047]">
                        <strong>Incluye:</strong> {paq.incluye}
                      </p>
                    )}
                    {paq.descripcion && (
                      <p className="mt-1 text-xs text-[#6E748A]">
                        {paq.descripcion}
                      </p>
                    )}

                    {/* BLOQUE DE TRANSPARENCIA FINANCIERA Y ACUERDO DE PORCENTAJE */}
                    <div className="mt-3.5 rounded-2xl border border-[#E2E6F3] bg-white p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F2F8] pb-2">
                        <span className="font-bold text-[#6E748A]">
                          Tu precio capturado:
                        </span>
                        <strong className="text-sm font-black text-[#1E2235]">
                          {formatMXN(paq.precio_base_proveedor)}
                        </strong>
                      </div>

                      {paq.estatus_acuerdo === "En revisión" ? (
                        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#6E748A]">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#5C4EE5]" />
                          <span>
                            En revisión por Recuerdalo.com.mx. Aquí aparecerá la propuesta de porcentaje para que confirmes si estás de acuerdo.
                          </span>
                        </p>
                      ) : (
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[#6E748A]">
                              Precio al organizador en Recuérdalo:
                            </span>
                            <span className="font-bold text-[#1E2235]">
                              {formatMXN(paq.precio_publico_final)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#6E748A]">
                              Porcentaje Recuérdalo ({paq.porcentaje_recuerdalo}% •{" "}
                              {paq.modo_calculo === "sumar"
                                ? "sumado al cliente"
                                : "comisión sobre precio"}
                              ):
                            </span>
                            <span className="font-bold text-[#5C4EE5]">
                              {formatMXN(paq.ganancia_recuerdalo)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-2.5 py-2 font-extrabold text-emerald-900">
                            <span>Monto neto que recibes tú por venta:</span>
                            <span className="text-sm text-[#059669]">
                              {formatMXN(paq.pago_neto_proveedor)}
                            </span>
                          </div>

                          {paq.comentario_admin && (
                            <p className="mt-1.5 rounded-lg bg-[#F7F8FC] p-2 text-[11px] text-[#2D3047]">
                              <strong>Nota de Recuérdalo:</strong>{" "}
                              {paq.comentario_admin}
                            </p>
                          )}

                          {esAcordado && paq.fecha_aceptacion_proveedor && (
                            <p className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[#059669]">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                Acuerdo aceptado el{" "}
                                {new Date(
                                  paq.fecha_aceptacion_proveedor
                                ).toLocaleDateString("es-MX")}
                                . (Si modificas el precio base volverá a revisión).
                              </span>
                            </p>
                          )}
                        </div>
                      )}

                      {/* BOTONES DE CONFIRMACIÓN DEL PROVEEDOR CUANDO HAY PROPUESTA ENVIADA */}
                      {esPropuesta && (
                        <div className="mt-3 border-t border-amber-200 pt-3">
                          <p className="mb-2 text-[11px] font-bold text-amber-900">
                            ¿Estás de acuerdo con este porcentaje y el monto neto a recibir?
                          </p>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <button
                              type="button"
                              disabled={respondingId === paq.idpaquete}
                              onClick={() =>
                                handleResponderPropuesta(paq.idpaquete, "aceptar")
                              }
                              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#047857] disabled:opacity-60"
                            >
                              <Check className="h-4 w-4 shrink-0 stroke-[2.5]" />
                              <span>Estoy de acuerdo, autorizar paquete</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAjusteAbiertoId(
                                  ajusteAbiertoId === paq.idpaquete
                                    ? null
                                    : paq.idpaquete
                                );
                                setComentarioAjuste(paq.comentario_proveedor || "");
                              }}
                              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE0F0] bg-white px-3.5 py-2 text-xs font-bold text-[#2D3047] transition hover:bg-[#F7F8FC]"
                            >
                              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                              <span>Solicitar ajuste</span>
                            </button>
                          </div>

                          {ajusteAbiertoId === paq.idpaquete && (
                            <div className="mt-2.5 space-y-2 rounded-xl bg-[#F7F8FC] p-2.5">
                              <textarea
                                rows={2}
                                value={comentarioAjuste}
                                onChange={(e) => setComentarioAjuste(e.target.value)}
                                placeholder="Escribe tu comentario o propuesta para el administrador de Recuérdalo..."
                                className="w-full rounded-lg border border-[#DCE0F0] bg-white p-2 text-xs text-[#1E2235] outline-none focus:border-[#5C4EE5]"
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
                                className="w-full cursor-pointer rounded-lg bg-[#2D3047] py-1.5 text-xs font-bold text-white hover:bg-[#1E2135]"
                              >
                                Enviar comentario al administrador
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pie de controles del paquete */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEFFA] pt-3 text-[11px]">
                    <div className="flex items-center gap-3 text-[#6E748A]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        <span>{paq.vistas_contador} vistas</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#5C4EE5]" />
                        <span>{paq.clics_solicitud_contador} solicitudes</span>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleDisponibilidad(paq)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold transition ${
                          paq.disponible_proveedor
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-slate-200 text-slate-700 hover:bg-slate-300"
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
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DCE0F0] bg-white px-2.5 py-1.5 font-bold text-[#2D3047] transition hover:bg-[#F0F2F8]"
                      >
                        <Edit3 className="h-3.5 w-3.5 shrink-0" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEliminarPaquete(paq)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL CREAR / EDITAR PAQUETE */}
      {showPaqueteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D3047]/70 p-3 backdrop-blur-xs sm:p-4"
          onClick={() => !savingPaquete && setShowPaqueteModal(false)}
        >
          <form
            onSubmit={handleGuardarPaquete}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#DCE0F0] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#F0F2F8] pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C4EE5]">
                  {editingPaqueteId ? "EDITAR PAQUETE" : "NUEVO PAQUETE O SERVICIO"}
                </span>
                <h3 className="text-base font-extrabold text-[#1E2235] sm:text-lg">
                  {editingPaqueteId
                    ? "Actualizar información del paquete"
                    : "Registrar paquete para eventos"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPaqueteModal(false)}
                className="rounded-xl p-1.5 text-[#8E94A9] hover:bg-[#F0F2F8] hover:text-[#1E2235]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#2D3047]">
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
                  className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#2D3047]">
                    Categoría *
                  </label>
                  <select
                    value={paqueteForm.categoria}
                    onChange={(e) =>
                      setPaqueteForm((p) => ({ ...p, categoria: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3 py-2.5 font-semibold text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                  >
                    {categorias.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-[#2D3047]">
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
                    className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 font-bold text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#2D3047]">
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
                  className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#2D3047]">
                  ¿Qué incluye exactamente este paquete?
                </label>
                <textarea
                  rows={3}
                  value={paqueteForm.incluye}
                  onChange={(e) =>
                    setPaqueteForm((p) => ({ ...p, incluye: e.target.value }))
                  }
                  placeholder="Ej. Incluye montaje, mobiliario decorativo, 8 variedades de dulces, vasos personalizados..."
                  className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] p-3 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#2D3047]">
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
                  className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] p-3 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                />
              </div>

              {/* Fotografías del paquete (máx 4) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-bold text-[#2D3047]">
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
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#ECEFFA] px-2.5 py-1 text-[11px] font-bold text-[#5C4EE5] hover:bg-[#DFE4FA]"
                    >
                      <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>Subir fotos</span>
                    </button>
                  )}
                </div>

                {paqueteForm.fotos.length === 0 ? (
                  <div
                    onClick={() => fotosInputRef.current?.click()}
                    className="cursor-pointer rounded-2xl border border-dashed border-[#B8C0E0] bg-[#F7F8FC] p-4 text-center text-[11px] text-[#6E748A] hover:border-[#5C4EE5]"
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
                          className="h-20 w-full rounded-xl border border-[#DCE0F0] object-cover"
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

              <div className="rounded-xl bg-[#F5F7FF] p-3 text-[11px] text-[#2D3047]">
                <Info className="mr-1 inline h-3.5 w-3.5 text-[#5C4EE5]" />
                Al guardar, el administrador de <strong>Recuerdalo.com.mx</strong> revisará tu paquete y te enviará la propuesta de porcentaje comercial para que la aceptes desde tu panel antes de activarse.
              </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={savingPaquete}
                onClick={() => setShowPaqueteModal(false)}
                className="w-full cursor-pointer rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-4 py-2.5 text-xs font-bold text-[#2D3047] hover:bg-[#ECEFFA] sm:w-auto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingPaquete}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#047857] disabled:opacity-60 sm:w-auto"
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
      )}
    </div>
  );
}
