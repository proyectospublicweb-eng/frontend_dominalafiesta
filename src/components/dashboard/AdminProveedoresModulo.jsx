import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  Hourglass,
  Image as ImageIcon,
  Inbox,
  MapPin,
  MessageCircle,
  Package,
  Percent,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Store,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  listarProveedoresAdminRequest,
  getDocumentoProveedorUrl,
  actualizarConfigVitrinaAdminRequest,
  actualizarEstatusProveedorAdminRequest,
  actualizarInfoComercialProveedorAdminRequest,
  enviarPropuestaComisionPaqueteAdminRequest,
  actualizarEstatusSolicitudAdminRequest,
  crearComboOficialAdminRequest,
  actualizarComboOficialAdminRequest,
  eliminarComboOficialAdminRequest,
} from "../../api/proveedores.js";
import Portal from "../Portal.jsx";
import WhatsAppComposerModal from "./WhatsAppComposerModal.jsx";

function formatMXN(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  });
}

function calcularVistaPrevia(precioBase, porcentaje, modo) {
  const base = Math.max(0, Number(precioBase) || 0);
  const pct = Math.min(7, Math.max(0, Number(porcentaje) || 0));
  if (modo === "sumar") {
    const ganancia = Math.round(base * pct) / 100;
    return {
      precioPublico: base + ganancia,
      ganancia,
      pagoNetoProveedor: base,
    };
  }
  const ganancia = Math.round(base * pct) / 100;
  return {
    precioPublico: base,
    ganancia,
    pagoNetoProveedor: Math.max(0, base - ganancia),
  };
}

function compressComboImageToWebP(file, maxSide = 1280, quality = 0.84) {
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

export default function AdminProveedoresModulo({ onNotify }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingVitrina, setSavingVitrina] = useState(false);

  // "proveedores" | "combos" | "solicitudes"
  const [subVista, setSubVista] = useState("proveedores");
  const [proveedores, setProveedores] = useState([]);
  const [combosOficiales, setCombosOficiales] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [categorias, setCategorias] = useState([
    "Paquetes Integrales Todo en Uno",
    "Espacios, Quintas y Albercas",
    "Mesas de Dulces y Postres",
    "Utilería, Vasos y Artículos de Fiesta",
  ]);
  const [resumen, setResumen] = useState({
    totalProveedores: 0,
    perfilesPendientes: 0,
    paquetesPorRevisar: 0,
    propuestasEnviadas: 0,
    paquetesAcordados: 0,
    combosOficialesCount: 0,
    totalSolicitudes: 0,
    solicitudesNuevas: 0,
    ventasCerradas: 0,
    gananciaVentasCerradas: 0,
    totalCobradoClientes: 0,
    pendienteLiquidarProveedores: 0,
  });

  const [configVitrina, setConfigVitrina] = useState({
    catalogoProveedoresVisible: false,
    whatsappVentasRecuerdalo: "",
    whatsappAdministracion: "",
    comisionTope: 7,
    comisionEscalones: [
      { desde: 0, pct: 7 },
      { desde: 5, pct: 6 },
      { desde: 10, pct: 5 },
    ],
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState("all");
  const [expandedProveedorId, setExpandedProveedorId] = useState(null);
  const [draftsPaquetes, setDraftsPaquetes] = useState({});
  const [draftsSolicitudes, setDraftsSolicitudes] = useState({});
  const [draftsInfoComercial, setDraftsInfoComercial] = useState({});
  const [sendingPaqueteId, setSendingPaqueteId] = useState(null);
  const [updatingProvId, setUpdatingProvId] = useState(null);
  const [updatingInfoProvId, setUpdatingInfoProvId] = useState(null);
  const [savingSolicitudId, setSavingSolicitudId] = useState(null);

  // Modal de Combos Oficiales Recuérdalo (Fase 3)
  const [showComboModal, setShowComboModal] = useState(false);
  const [editingComboId, setEditingComboId] = useState(null);
  const [savingCombo, setSavingCombo] = useState(false);
  const [comboForm, setComboForm] = useState({
    titulo: "",
    categoria: "Paquetes Integrales Todo en Uno",
    capacidad_sugerida: "",
    precio_publico_final: "",
    costo_proveedores_aliados: "",
    incluye: "",
    descripcion: "",
    fotos: [],
    disponible_proveedor: true,
  });
  const comboFotosRef = useRef(null);

  const [waComposer, setWaComposer] = useState({
    open: false,
    contactName: "",
    contactRole: "",
    phone: "",
    message: "",
    accent: "green",
  });

  const notify = (msg) => {
    if (typeof onNotify === "function") onNotify(msg);
  };

  const fetchProveedores = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const { data } = await listarProveedoresAdminRequest();
      const list = Array.isArray(data?.proveedores) ? data.proveedores : [];
      const solList = Array.isArray(data?.solicitudes) ? data.solicitudes : [];
      const combosList = Array.isArray(data?.combosOficiales)
        ? data.combosOficiales
        : [];
      setProveedores(list);
      setCombosOficiales(combosList);
      setSolicitudes(solList);
      if (Array.isArray(data?.categoriasDisponibles)) {
        setCategorias(data.categoriasDisponibles);
      }
      if (data?.resumen) setResumen((p) => ({ ...p, ...data.resumen }));
      if (data?.configVitrina) {
        setConfigVitrina({
          catalogoProveedoresVisible: Boolean(
            data.configVitrina.catalogoProveedoresVisible
          ),
          whatsappVentasRecuerdalo:
            data.configVitrina.whatsappVentasRecuerdalo || "",
          whatsappAdministracion:
            data.configVitrina.whatsappAdministracion || "",
          comisionTope: Number(data.configVitrina.comisionTope ?? 7) || 7,
          comisionEscalones: Array.isArray(
            data.configVitrina.comisionEscalones
          )
            ? data.configVitrina.comisionEscalones
            : [
                { desde: 0, pct: 7 },
                { desde: 5, pct: 6 },
                { desde: 10, pct: 5 },
              ],
        });
      }

      const nextDrafts = {};
      for (const prov of list) {
        for (const paq of prov.paquetes || []) {
          nextDrafts[paq.idpaquete] = {
            porcentaje_recuerdalo:
              paq.porcentaje_recuerdalo > 0
                ? paq.porcentaje_recuerdalo
                : prov.comision_default || 7,
            modo_calculo:
              paq.modo_calculo || prov.modo_comision_default || "descontar",
            comentario_admin: paq.comentario_admin || "",
          };
        }
      }
      setDraftsPaquetes((prev) => ({ ...nextDrafts, ...prev }));

      const nextSolDrafts = {};
      for (const s of solList) {
        nextSolDrafts[s.idsolicitud] = {
          estatus_solicitud: s.estatus_solicitud || "Nueva",
          notas_seguimiento_admin: s.notas_seguimiento_admin || "",
          estatus_cobro_cliente: s.estatus_cobro_cliente || "Pendiente",
          monto_cobrado_cliente: String(s.monto_cobrado_cliente ?? 0),
          estatus_liquidacion_proveedor:
            s.estatus_liquidacion_proveedor || "Pendiente",
          monto_pagado_proveedor: String(s.monto_pagado_proveedor ?? 0),
          referencia_pago_proveedor: s.referencia_pago_proveedor || "",
        };
      }
      setDraftsSolicitudes(nextSolDrafts);

      const nextInfoDrafts = {};
      for (const prov of list) {
        nextInfoDrafts[prov.idproveedor] = {
          observaciones_info_comercial:
            prov.observaciones_info_comercial || "",
        };
      }
      setDraftsInfoComercial((prev) => ({ ...nextInfoDrafts, ...prev }));
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo cargar el módulo de proveedores."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProveedores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inviteProveedoresUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/proveedores`
      : "https://recuerdalo.com.mx/proveedores";

  const filteredProveedores = useMemo(() => {
    return proveedores.filter((prov) => {
      if (filterTab === "pending") {
        const hasPending =
          prov.estatus_perfil === "En revisión" || prov.paquetes_revision > 0;
        if (!hasPending) return false;
      } else if (filterTab === "proposal") {
        const hasProp = (prov.paquetes || []).some(
          (p) => p.estatus_acuerdo === "Propuesta enviada"
        );
        if (!hasProp) return false;
      } else if (filterTab === "agreed") {
        if ((prov.paquetes_acordados || 0) === 0) return false;
      } else if (filterTab === "info") {
        if (prov.estatus_info_comercial !== "Pendiente por Validar") {
          return false;
        }
      }

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        String(prov.nombre_comercial || "").toLowerCase().includes(q) ||
        String(prov.correoregistro || "").toLowerCase().includes(q) ||
        String(prov.categoria_principal || "").toLowerCase().includes(q) ||
        String(prov.estado_cobertura || "").toLowerCase().includes(q) ||
        String(prov.municipio_cobertura || "").toLowerCase().includes(q)
      );
    });
  }, [proveedores, filterTab, searchQuery]);

  const actualizarEscalonComision = (idx, campo, valor) => {
    setConfigVitrina((p) => {
      const list = [...(p.comisionEscalones || [])];
      list[idx] = { ...(list[idx] || {}), [campo]: valor };
      return { ...p, comisionEscalones: list };
    });
  };

  const agregarEscalonComision = () => {
    setConfigVitrina((p) => {
      const list = [...(p.comisionEscalones || [])];
      const ultimo =
        list.length > 0 ? Number(list[list.length - 1].desde) || 0 : 0;
      list.push({ desde: ultimo + 5, pct: 7 });
      return { ...p, comisionEscalones: list };
    });
  };

  const eliminarEscalonComision = (idx) => {
    setConfigVitrina((p) => ({
      ...p,
      comisionEscalones: (p.comisionEscalones || []).filter(
        (_, i) => i !== idx
      ),
    }));
  };

  const handleGuardarConfigVitrina = async (nextVisibleOverride = undefined) => {
    try {
      setSavingVitrina(true);
      const payload = {
        catalogoProveedoresVisible:
          nextVisibleOverride !== undefined
            ? Boolean(nextVisibleOverride)
            : Boolean(configVitrina.catalogoProveedoresVisible),
        whatsappVentasRecuerdalo: configVitrina.whatsappVentasRecuerdalo,
        comisionTope: Number(configVitrina.comisionTope) || 7,
        comisionEscalones: (configVitrina.comisionEscalones || []).map((e) => ({
          desde: Number(e.desde) || 0,
          pct: Number(e.pct) || 0,
        })),
      };
      const { data } = await actualizarConfigVitrinaAdminRequest(payload);
      if (data?.configVitrina) {
        setConfigVitrina(data.configVitrina);
      }
      notify(data?.message || "✓ Configuración de vitrina actualizada.");
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo guardar la configuración de la vitrina."
      );
    } finally {
      setSavingVitrina(false);
    }
  };

  const handleCambiarEstatusProveedor = async (prov, nuevoEstatus) => {
    try {
      setUpdatingProvId(prov.idproveedor);
      const { data } = await actualizarEstatusProveedorAdminRequest(
        prov.idproveedor,
        { estatus_perfil: nuevoEstatus }
      );
      notify(`✓ ${data?.message || "Estatus del proveedor actualizado."}`);
      await fetchProveedores(true);
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo actualizar el estatus del proveedor."
      );
    } finally {
      setUpdatingProvId(null);
    }
  };

  const handleCambiarInfoComercial = async (prov, nuevoEstatus) => {
    const draft = draftsInfoComercial[prov.idproveedor] || {};
    const observaciones = String(
      draft.observaciones_info_comercial || ""
    ).trim();

    if (
      nuevoEstatus === "Información no Válida" &&
      !observaciones
    ) {
      notify(
        "Escribe el motivo u observaciones por el cual la Información Comercial no es válida."
      );
      return;
    }

    try {
      setUpdatingInfoProvId(prov.idproveedor);
      const { data } = await actualizarInfoComercialProveedorAdminRequest(
        prov.idproveedor,
        {
          estatus_info_comercial: nuevoEstatus,
          observaciones_info_comercial: observaciones,
        }
      );
      notify(`✓ ${data?.message || "Información Comercial actualizada."}`);
      setDraftsInfoComercial((prev) => ({
        ...prev,
        [prov.idproveedor]: { observaciones_info_comercial: "" },
      }));
      await fetchProveedores(true);
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo actualizar la Información Comercial del proveedor."
      );
    } finally {
      setUpdatingInfoProvId(null);
    }
  };

  const handleEnviarPropuestaPaquete = async (paq, accion = "proponer") => {
    const draft = draftsPaquetes[paq.idpaquete] || {
      porcentaje_recuerdalo: 7,
      modo_calculo: "descontar",
      comentario_admin: "",
    };
    try {
      setSendingPaqueteId(paq.idpaquete);
      const { data } = await enviarPropuestaComisionPaqueteAdminRequest(
        paq.idpaquete,
        {
          porcentaje_recuerdalo: Number(draft.porcentaje_recuerdalo) || 0,
          modo_calculo: draft.modo_calculo,
          comentario_admin: draft.comentario_admin,
          accion,
        }
      );
      notify(`✓ ${data?.message || "Propuesta enviada al proveedor."}`);
      await fetchProveedores(true);
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "Error al enviar la propuesta al proveedor."
      );
    } finally {
      setSendingPaqueteId(null);
    }
  };

  const handleGuardarSeguimientoSolicitud = async (sol) => {
    const draft = draftsSolicitudes[sol.idsolicitud] || {};
    try {
      setSavingSolicitudId(sol.idsolicitud);
      const { data } = await actualizarEstatusSolicitudAdminRequest(
        sol.idsolicitud,
        {
          ...draft,
          monto_cobrado_cliente: Number(draft.monto_cobrado_cliente) || 0,
          monto_pagado_proveedor: Number(draft.monto_pagado_proveedor) || 0,
        }
      );
      notify(`✓ ${data?.message || "Seguimiento y liquidación actualizados."}`);
      await fetchProveedores(true);
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo actualizar el seguimiento de la solicitud."
      );
    } finally {
      setSavingSolicitudId(null);
    }
  };

  const abrirNuevoCombo = () => {
    setEditingComboId(null);
    setComboForm({
      titulo: "",
      categoria: "Paquetes Integrales Todo en Uno",
      capacidad_sugerida: "",
      precio_publico_final: "",
      costo_proveedores_aliados: "",
      incluye: "",
      descripcion: "",
      fotos: [],
      disponible_proveedor: true,
    });
    setShowComboModal(true);
  };

  const abrirEditarCombo = (combo) => {
    setEditingComboId(combo.idpaquete);
    setComboForm({
      titulo: combo.titulo || "",
      categoria: combo.categoria || "Paquetes Integrales Todo en Uno",
      capacidad_sugerida: combo.capacidad_sugerida || "",
      precio_publico_final: String(combo.precio_publico_final || ""),
      costo_proveedores_aliados: String(combo.pago_neto_proveedor || ""),
      incluye: combo.incluye || "",
      descripcion: combo.descripcion || "",
      fotos: Array.isArray(combo.fotos) ? combo.fotos : [],
      disponible_proveedor: combo.disponible_proveedor !== false,
    });
    setShowComboModal(true);
  };

  const handleSubirFotosCombo = async (e) => {
    const files = Array.from(e.target.files || []);
    if (comboFotosRef.current) comboFotosRef.current.value = "";
    if (files.length === 0) return;
    const cupo = Math.max(0, 4 - comboForm.fotos.length);
    if (cupo === 0) return;
    try {
      const nuevas = [];
      for (const f of files.slice(0, cupo)) {
        nuevas.push(await compressComboImageToWebP(f, 1280, 0.84));
      }
      setComboForm((p) => ({
        ...p,
        fotos: [...p.fotos, ...nuevas].slice(0, 4),
      }));
    } catch (err) {
      notify(`⚠️ ${err.message || "Error al procesar foto."}`);
    }
  };

  const handleGuardarCombo = async (e) => {
    e.preventDefault();
    try {
      setSavingCombo(true);
      const payload = {
        ...comboForm,
        precio_publico_final: Number(comboForm.precio_publico_final) || 0,
        costo_proveedores_aliados:
          Number(comboForm.costo_proveedores_aliados) || 0,
      };
      const { data } = editingComboId
        ? await actualizarComboOficialAdminRequest(editingComboId, payload)
        : await crearComboOficialAdminRequest(payload);
      notify(data?.message || "✓ Combo Oficial guardado.");
      setShowComboModal(false);
      await fetchProveedores(true);
    } catch (err) {
      notify(
        err.response?.data?.message || "No se pudo guardar el Combo Oficial."
      );
    } finally {
      setSavingCombo(false);
    }
  };

  const handleEliminarCombo = async (combo) => {
    if (!window.confirm(`¿Eliminar el Combo Oficial "${combo.titulo}"?`)) return;
    try {
      const { data } = await eliminarComboOficialAdminRequest(combo.idpaquete);
      notify(data?.message || "🗑️ Combo eliminado.");
      await fetchProveedores(true);
    } catch (err) {
      notify(
        err.response?.data?.message || "No se pudo eliminar el Combo Oficial."
      );
    }
  };

  const abrirWhatsAppDirecto = (
    rawPhone,
    mensaje,
    contactName = "",
    contactRole = "Proveedor",
    accent = "green"
  ) => {
    setWaComposer({
      open: true,
      contactName,
      contactRole,
      phone: String(rawPhone || ""),
      message: mensaje || "",
      accent,
    });
  };

  const cerrarWhatsAppComposer = () =>
    setWaComposer((p) => ({ ...p, open: false }));

  const gananciaComboPreview = Math.max(
    0,
    (Number(comboForm.precio_publico_final) || 0) -
      (Number(comboForm.costo_proveedores_aliados) || 0)
  );

  return (
    <div className="min-w-0 max-w-full rounded-3xl border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-3.5 shadow-[0_20px_50px_rgba(122,140,192,0.22)] sm:p-6">
      {/* Cabecera Módulo 5 */}
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-white/70 pb-4 xl:flex-row xl:items-center">
        <div className="min-w-0">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#6D28D9]">
            MÓDULO 5 • MARKETPLACE ADMINISTRADO, COMISIONES (%), COMBOS Y LIQUIDACIONES
          </span>
          <h3 className="mt-0.5 flex items-start gap-2 font-display text-base font-bold uppercase tracking-wide text-[#1B254B] sm:items-center sm:text-xl lg:text-2xl">
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-[#6D28D9] sm:mt-0" />
            <span>Proveedores, Combos Oficiales y Control de Ventas</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#8F9BBA]">
            Gestiona proveedores aliados, arma Combos Oficiales «Todo en Uno» y
            controla anticipos de clientes y liquidaciones a proveedores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(inviteProveedoresUrl);
              notify(
                "✓ Link de registro para proveedores copiado al portapapeles."
              );
            }}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#6D28D9]/40 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2 text-xs font-extrabold text-[#6D28D9] transition hover:bg-[#EEF3FF] sm:flex-initial"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" />
            <span>Copiar Link /proveedores</span>
          </button>

          <a
            href="/proveedores"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/70 bg-white px-3 py-2 text-xs font-bold text-[#1B254B] transition hover:bg-gradient-to-br from-white/55 via-white/42 to-white/32 sm:flex-initial"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span>Ver /proveedores</span>
          </a>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => fetchProveedores(true)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B254B] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1B254B] disabled:opacity-50 sm:flex-initial"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Refrescar</span>
          </button>
        </div>
      </div>

      {/* PANEL DE CONTROL DE LA VITRINA PÚBLICA */}
      <div className="mb-5 rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3.5 sm:p-4">
        <div className="grid grid-cols-1 items-end gap-3.5 md:grid-cols-2 xl:grid-cols-12">
          <div className="md:col-span-2 xl:col-span-5">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#1B254B]">
              Visibilidad de «Paquetes Fiesta» para Organizadores
            </span>
            <button
              type="button"
              disabled={savingVitrina}
              onClick={() => {
                const nextVal = !configVitrina.catalogoProveedoresVisible;
                setConfigVitrina((p) => ({
                  ...p,
                  catalogoProveedoresVisible: nextVal,
                }));
                handleGuardarConfigVitrina(nextVal);
              }}
              className={`mt-1.5 inline-flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-extrabold transition ${
                configVitrina.catalogoProveedoresVisible
                  ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                  : "border-amber-300 bg-amber-50 text-amber-900"
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                {configVitrina.catalogoProveedoresVisible ? (
                  <>
                    <Eye className="h-4 w-4 shrink-0 text-[#10B981]" />
                    <span>ACTIVA para todos los organizadores</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>OCULTA al público (Solo Vista Previa Admin)</span>
                  </>
                )}
              </span>
              <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[10px] shadow-2xs">
                {configVitrina.catalogoProveedoresVisible
                  ? "Apagar"
                  : "Encender"}
              </span>
            </button>
          </div>

          <div className="md:col-span-1 xl:col-span-5">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Tu WhatsApp Oficial de Ventas Recuérdalo (para recibir folios de clientes)
            </label>
            <input
              type="tel"
              value={configVitrina.whatsappVentasRecuerdalo}
              onChange={(e) =>
                setConfigVitrina((p) => ({
                  ...p,
                  whatsappVentasRecuerdalo: e.target.value,
                }))
              }
              placeholder="Ej. 999 123 4567 (opcional)"
              className="w-full rounded-xl border border-white/70 bg-white px-3.5 py-2.5 text-xs font-medium text-[#1B254B] outline-none focus:border-[#6D28D9]"
            />
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <button
              type="button"
              disabled={savingVitrina}
              onClick={() => handleGuardarConfigVitrina()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#6D28D9] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5 shrink-0" />
              <span>Guardar</span>
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-white/70 bg-white/50 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#1B254B]">
                Comisión Recuérdalo por volumen (mes calendario)
              </span>
              <p className="text-[11px] text-[#5E6B8A]">
                El porcentaje baja según los pedidos cerrados del proveedor en el
                mes. Tope máximo permitido: {configVitrina.comisionTope}%.
              </p>
            </div>
            <label className="text-[11px] font-bold text-[#1B254B]">
              Tope %
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={configVitrina.comisionTope}
                onChange={(e) =>
                  setConfigVitrina((p) => ({
                    ...p,
                    comisionTope: e.target.value,
                  }))
                }
                className="ml-2 w-16 rounded-lg border border-white/70 bg-white px-2 py-1 text-xs font-extrabold text-[#1B254B] outline-none focus:border-[#6D28D9]"
              />
            </label>
          </div>

          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(configVitrina.comisionEscalones || []).map((esc, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-lg border border-white/70 bg-white/70 px-2.5 py-2"
              >
                <label className="flex items-center gap-1 text-[11px] font-semibold text-[#1B254B]">
                  Desde
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={esc.desde}
                    onChange={(e) =>
                      actualizarEscalonComision(idx, "desde", e.target.value)
                    }
                    className="w-14 rounded-md border border-white/70 bg-white px-1.5 py-1 text-xs font-bold text-[#1B254B] outline-none focus:border-[#6D28D9]"
                  />
                </label>
                <label className="flex items-center gap-1 text-[11px] font-semibold text-[#1B254B]">
                  <input
                    type="number"
                    min="0"
                    max={configVitrina.comisionTope}
                    step="0.5"
                    value={esc.pct}
                    onChange={(e) =>
                      actualizarEscalonComision(idx, "pct", e.target.value)
                    }
                    className="w-14 rounded-md border border-white/70 bg-white px-1.5 py-1 text-xs font-bold text-[#1B254B] outline-none focus:border-[#6D28D9]"
                  />
                  %
                </label>
                <button
                  type="button"
                  onClick={() => eliminarEscalonComision(idx)}
                  className="ml-auto rounded-md p-1 text-[#8F9BBA] transition hover:bg-rose-50 hover:text-rose-600"
                  title="Eliminar escalón"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={agregarEscalonComision}
            className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#6D28D9]/40 bg-white px-3 py-1.5 text-[11px] font-bold text-[#6D28D9] transition hover:bg-[#EEF3FF]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Agregar escalón</span>
          </button>
        </div>
      </div>

      {/* Tarjetas de métricas globales + financieras Fase 3 */}
      <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
        <div className="min-w-0 rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3">
          <span className="text-[10px] font-extrabold uppercase text-[#5E6B8A]">
            Proveedores
          </span>
          <p className="mt-1 text-lg font-black text-[#1B254B]">
            {resumen.totalProveedores}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-amber-300/60 bg-amber-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-amber-800">
            Por Revisar
          </span>
          <p className="mt-1 text-lg font-black text-amber-700">
            {resumen.paquetesPorRevisar}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-emerald-300/60 bg-emerald-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-emerald-800">
            Paq. Activos
          </span>
          <p className="mt-1 text-lg font-black text-[#10B981]">
            {resumen.paquetesAcordados}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-indigo-800">
            Solicitudes Nuevas
          </span>
          <p className="mt-1 text-lg font-black text-indigo-700">
            {resumen.solicitudesNuevas}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-teal-200 bg-teal-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-teal-800">
            Cobrado Clientes
          </span>
          <p className="mt-1 truncate text-sm font-black text-teal-700">
            {formatMXN(resumen.totalCobradoClientes)}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-rose-200 bg-rose-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-rose-800">
            Por Pagar Prov.
          </span>
          <p className="mt-1 truncate text-sm font-black text-rose-700">
            {formatMXN(resumen.pendienteLiquidarProveedores)}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#6D28D9]/30 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3 min-[380px]:col-span-2 sm:col-span-3 lg:col-span-2 2xl:col-span-1">
          <span className="text-[10px] font-extrabold uppercase text-[#6D28D9]">
            Tu Ganancia
          </span>
          <p className="mt-1 truncate text-sm font-black text-[#6D28D9]">
            {formatMXN(resumen.gananciaVentasCerradas)}
          </p>
        </div>
      </div>

      {/* Selector de 3 Sub-pestañas */}
      <div className="mt-5 flex flex-col gap-2 border-b border-white/70 pb-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={() => setSubVista("proveedores")}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:w-auto sm:justify-start ${
            subVista === "proveedores"
              ? "bg-[#1B254B] text-white shadow-xs"
              : "bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#5E6B8A] hover:bg-[#EEF3FF]"
          }`}
        >
          <Store className="h-4 w-4 shrink-0" />
          <span>Proveedores y Acuerdos ({proveedores.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubVista("combos")}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:w-auto sm:justify-start ${
            subVista === "combos"
              ? "bg-amber-500 text-[#1B254B] shadow-xs"
              : "bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#5E6B8A] hover:bg-[#EEF3FF]"
          }`}
        >
          <Crown className="h-4 w-4 shrink-0" />
          <span>Combos Oficiales Recuérdalo ({combosOficiales.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubVista("solicitudes")}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:w-auto sm:justify-start ${
            subVista === "solicitudes"
              ? "bg-[#6D28D9] text-white shadow-xs"
              : "bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#5E6B8A] hover:bg-[#EEF3FF]"
          }`}
        >
          <Inbox className="h-4 w-4 shrink-0" />
          <span>Solicitudes y Liquidaciones ({solicitudes.length})</span>
          {resumen.solicitudesNuevas > 0 && (
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-[#1B254B]">
              {resumen.solicitudesNuevas} nueva(s)
            </span>
          )}
        </button>
      </div>

      {/* =====================================================================
          SUB-VISTA 1: PADRÓN DE PROVEEDORES Y CALCULADORA DE COMISIONES
         ===================================================================== */}
      {subVista === "proveedores" && (
        <>
          <div className="mt-4 flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8F9BBA]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre comercial, correo, categoría o ciudad..."
                className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 py-2.5 pr-3.5 pl-9 text-xs font-medium text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: "Todos" },
                { id: "pending", label: "Por revisar" },
                { id: "info", label: "Info. por validar" },
                { id: "proposal", label: "Propuesta enviada" },
                { id: "agreed", label: "Acordados" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id)}
                  className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition ${
                    filterTab === t.id
                      ? "bg-[#6D28D9] text-white shadow-2xs"
                      : "border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 text-[#5E6B8A] hover:bg-[#EEF3FF]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="rounded-2xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-6 text-center text-xs font-bold text-[#6C7EE1]">
                <Hourglass className="mr-1.5 inline h-4 w-4 animate-pulse" />
                Consultando proveedores registrados...
              </div>
            ) : filteredProveedores.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-6 text-center text-xs text-[#5E6B8A]">
                {proveedores.length === 0
                  ? "Aún no hay proveedores inscritos. Comparte el enlace /proveedores para empezar a recibir registros."
                  : "Ningún proveedor coincide con el filtro actual."}
              </div>
            ) : (
              filteredProveedores.map((prov) => {
                const isOpen = expandedProveedorId === prov.idproveedor;
                return (
                  <div
                    key={prov.idproveedor}
                    className="overflow-hidden rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32"
                  >
                    <div className="flex flex-col justify-between gap-3 p-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 items-start gap-3">
                        {prov.logo_url ? (
                          <img
                            src={prov.logo_url}
                            alt={prov.nombre_comercial}
                            className="h-12 w-12 shrink-0 rounded-xl border border-white/70 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FF] text-[#6D28D9]">
                            <Store className="h-5 w-5" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-extrabold text-[#1B254B] sm:text-base">
                              {prov.nombre_comercial}
                            </h4>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                prov.estatus_perfil === "Aprobado"
                                  ? "bg-emerald-500/15 text-emerald-700"
                                  : prov.estatus_perfil === "Rechazado"
                                  ? "bg-rose-500/15 text-rose-700"
                                  : "bg-amber-500/20 text-amber-800"
                              }`}
                            >
                              {prov.estatus_perfil}
                            </span>
                            {prov.estatus_info_comercial &&
                              prov.estatus_info_comercial !==
                                "Validado Correctamente" && (
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                    prov.estatus_info_comercial ===
                                    "Información no Válida"
                                      ? "bg-rose-500/15 text-rose-700"
                                      : prov.estatus_info_comercial ===
                                        "Pendiente por Validar"
                                      ? "bg-[#EEF3FF] text-[#1652F0]"
                                      : "bg-amber-500/20 text-amber-800"
                                  }`}
                                >
                                  Info: {prov.estatus_info_comercial}
                                </span>
                              )}
                            <span className="rounded-md bg-[#EEF3FF] px-2 py-0.5 text-[10px] font-bold text-[#6D28D9]">
                              {prov.categoria_principal}
                            </span>
                            <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-extrabold text-[#1B254B]">
                              {prov.tipo_persona === "moral"
                                ? "Persona Moral"
                                : "Persona Física"}
                            </span>
                          </div>

                          <p className="mt-1 break-words text-[11px] text-[#5E6B8A]">
                            Cuenta:{" "}
                            <strong className="break-all">
                              {prov.correoregistro}
                            </strong>{" "}
                            • WhatsApp:{" "}
                            <strong>{prov.telefono_whatsapp || "—"}</strong> •
                            Cobertura:{" "}
                            <strong>
                              {prov.estado_cobertura === "Ningúno"
                                ? "Nacional / Por definir"
                                : `${
                                    prov.municipio_cobertura !== "Ningúno"
                                      ? `${prov.municipio_cobertura}, `
                                      : ""
                                  }${prov.estado_cobertura}`}
                            </strong>
                          </p>
                          {prov.redes_sociales && (
                            <p className="mt-0.5 truncate text-[11px] text-[#6C7EE1]">
                              Redes / Catálogo: {prov.redes_sociales}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            abrirWhatsAppDirecto(
                              prov.telefono_whatsapp,
                              `Hola ${prov.nombre_comercial}, te escribimos del equipo de administración de Recuerdalo.com.mx respecto a tus paquetes registrados como proveedor.`,
                              prov.nombre_comercial || "Proveedor",
                              "Proveedor",
                              "green"
                            )
                          }
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#10B981] px-3 py-2 text-[11px] font-bold text-white transition hover:bg-[#17875D] sm:flex-initial"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>WhatsApp</span>
                        </button>

                        {prov.estatus_perfil !== "Aprobado" && (
                          <button
                            type="button"
                            disabled={updatingProvId === prov.idproveedor}
                            onClick={() =>
                              handleCambiarEstatusProveedor(prov, "Aprobado")
                            }
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-400 bg-emerald-50 px-3 py-2 text-[11px] font-extrabold text-emerald-700 hover:bg-emerald-100 sm:flex-initial"
                          >
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            <span>Aprobar Perfil</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedProveedorId(
                              isOpen ? null : prov.idproveedor
                            )
                          }
                          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/70 bg-white px-3.5 py-2 text-xs font-extrabold text-[#1B254B] transition hover:bg-[#EEF3FF] sm:w-auto"
                        >
                          <Package className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                          <span>
                            Expediente y Paquetes ({prov.total_paquetes})
                            {prov.paquetes_revision > 0
                              ? ` • ${prov.paquetes_revision} por revisar`
                              : ""}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4 shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="border-t border-white/70 bg-white/40 p-4 backdrop-blur-md">
                        {/* EXPEDIENTE FISCAL, LEGAL Y 2 REFERENCIAS COMERCIALES DEL PROVEEDOR */}
                        <div className="mb-4 rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/70 pb-2.5">
                            <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-[#1B254B]">
                              <FileText className="h-4 w-4 shrink-0 text-[#6D28D9]" />
                              <span>
                                Información Comercial del Proveedor (
                                {prov.tipo_persona === "moral"
                                  ? "Persona Moral"
                                  : "Persona Física"}
                                )
                              </span>
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                prov.estatus_info_comercial ===
                                "Validado Correctamente"
                                  ? "bg-emerald-500/15 text-emerald-700"
                                  : prov.estatus_info_comercial ===
                                    "Información no Válida"
                                  ? "bg-rose-500/15 text-rose-700"
                                  : prov.estatus_info_comercial ===
                                    "Pendiente por Validar"
                                  ? "bg-[#EEF3FF] text-[#1652F0]"
                                  : "bg-amber-500/20 text-amber-800"
                              }`}
                            >
                              Info. Comercial:{" "}
                              {prov.estatus_info_comercial ||
                                "Pendiente por Enviar"}
                            </span>
                          </div>

                          {/* Botones para abrir documentos adjuntos */}
                          <div className="mt-3 flex flex-wrap gap-2">
                            {[
                              {
                                key: "constancia_fiscal",
                                label: "Constancia de Situación Fiscal",
                                show: true,
                              },
                              {
                                key: "acta_constitutiva",
                                label: "Acta Constitutiva",
                                show:
                                  prov.tipo_persona === "moral" ||
                                  Boolean(
                                    prov.documentos?.acta_constitutiva?.cargado
                                  ),
                              },
                              {
                                key: "comprobante_domicilio",
                                label: "Comprobante de Domicilio (≤ 3 meses)",
                                show: true,
                              },
                            ]
                              .filter((d) => d.show)
                              .map((doc) => {
                                const info = prov.documentos?.[doc.key];
                                return info?.cargado ? (
                                  <a
                                    key={doc.key}
                                    href={getDocumentoProveedorUrl(
                                      prov.idproveedor,
                                      doc.key
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-[11px] font-extrabold text-emerald-800 transition hover:bg-emerald-100"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                                    <span>{doc.label}</span>
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                  </a>
                                ) : (
                                  <span
                                    key={doc.key}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800"
                                  >
                                    <span>⚠️ Falta: {doc.label}</span>
                                  </span>
                                );
                              })}
                          </div>

                          {/* 2 Referencias Comerciales */}
                          {Array.isArray(prov.referencias_comerciales) && (
                            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                              {prov.referencias_comerciales.map((r, rIdx) => (
                                <div
                                  key={rIdx}
                                  className="rounded-xl border border-white/70 bg-white/60 p-2.5 text-[11px] backdrop-blur-md"
                                >
                                  <span className="font-extrabold text-[#6D28D9]">
                                    Referencia Comercial #{rIdx + 1}:
                                  </span>{" "}
                                  <strong className="text-[#1B254B]">
                                    {r.nombre_empresa || "Sin registrar"}
                                  </strong>
                                  <p className="mt-0.5 break-words text-[#5E6B8A]">
                                    Contacto:{" "}
                                    <strong>{r.nombre_contacto || "—"}</strong>{" "}
                                    • Tel:{" "}
                                    <strong>{r.numero_contacto || "—"}</strong>{" "}
                                    • Correo:{" "}
                                    <strong className="break-all">
                                      {r.correo_contacto || "—"}
                                    </strong>
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                          {/* Sucursales registradas del proveedor */}
                          <div className="mt-3 rounded-xl border border-white/70 bg-white/60 p-3 backdrop-blur-md">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6D28D9]">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                  Sucursales Registradas (
                                  {Array.isArray(prov.sucursales)
                                    ? prov.sucursales.length
                                    : 0}
                                  )
                                </span>
                              </span>
                            </div>

                            {Array.isArray(prov.sucursales) &&
                            prov.sucursales.length > 0 ? (
                              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                {prov.sucursales.map((suc, sIdx) => (
                                  <div
                                    key={suc.idsucursal || sIdx}
                                    className="rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-2.5 text-[11px]"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <strong className="text-[#1B254B]">
                                        {suc.nombre_sucursal ||
                                          `Sucursal #${sIdx + 1}`}
                                      </strong>
                                      <span className="rounded bg-[#EEF3FF] px-2 py-0.5 text-[10px] font-extrabold text-[#6D28D9]">
                                        {suc.municipio}, {suc.estado}
                                      </span>
                                    </div>
                                    <p className="mt-1 break-words text-[#5E6B8A]">
                                      <strong>Dirección:</strong>{" "}
                                      {suc.direccion || "—"}
                                    </p>
                                    {suc.ubicacion_mapa && (
                                      <a
                                        href={suc.ubicacion_mapa}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-1.5 inline-flex items-center gap-1 font-bold text-[#17875D] underline hover:text-[#17875D]"
                                      >
                                        <span>Abrir Ubicación (Link Map)</span>
                                        <ExternalLink className="h-3 w-3 shrink-0" />
                                      </a>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[11px] font-semibold text-amber-700">
                                Sin sucursales registradas aún (creación de
                                paquetes bloqueada para el proveedor).
                              </p>
                            )}
                          </div>

                          {/* VALIDACIÓN MANUAL DE LA INFORMACIÓN COMERCIAL */}
                          <div className="mt-3 rounded-xl border border-[#6D28D9]/25 bg-white/70 p-3 backdrop-blur-md">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6D28D9]">
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                                <span>Validación Manual de Información Comercial</span>
                              </span>
                              <span className="text-[10px] font-bold text-[#5E6B8A]">
                                Estatus actual:{" "}
                                <strong className="text-[#1B254B]">
                                  {prov.estatus_info_comercial ||
                                    "Pendiente por Enviar"}
                                </strong>
                              </span>
                            </div>

                            {prov.estatus_info_comercial ===
                              "Información no Válida" &&
                              prov.observaciones_info_comercial && (
                                <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-800">
                                  <strong>Observaciones enviadas:</strong>{" "}
                                  {prov.observaciones_info_comercial}
                                </p>
                              )}

                            <label className="mt-2.5 block text-[11px] font-bold text-[#1B254B]">
                              Motivo / Observaciones (obligatorio para marcar
                              como no válida)
                            </label>
                            <textarea
                              rows={2}
                              value={
                                draftsInfoComercial[prov.idproveedor]
                                  ?.observaciones_info_comercial ?? ""
                              }
                              onChange={(e) =>
                                setDraftsInfoComercial((prev) => ({
                                  ...prev,
                                  [prov.idproveedor]: {
                                    ...(prev[prov.idproveedor] || {}),
                                    observaciones_info_comercial:
                                      e.target.value,
                                  },
                                }))
                              }
                              placeholder="Ej. La Constancia de Situación Fiscal está ilegible o las referencias no corresponden a empresas reales..."
                              className="w-full rounded-xl border border-white/80 bg-gradient-to-br from-white/60 via-white/45 to-white/35 px-3 py-2 text-[11px] text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
                            />

                            <div className="mt-2.5 flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={updatingInfoProvId === prov.idproveedor}
                                onClick={() =>
                                  handleCambiarInfoComercial(
                                    prov,
                                    "Validado Correctamente"
                                  )
                                }
                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400 bg-emerald-50 px-3 py-2 text-[11px] font-extrabold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 sm:flex-initial"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span>Validar Correctamente</span>
                              </button>
                              <button
                                type="button"
                                disabled={updatingInfoProvId === prov.idproveedor}
                                onClick={() =>
                                  handleCambiarInfoComercial(
                                    prov,
                                    "Información no Válida"
                                  )
                                }
                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-400 bg-rose-50 px-3 py-2 text-[11px] font-extrabold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 sm:flex-initial"
                              >
                                <XCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>Información no Válida</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {(prov.paquetes || []).length === 0 ? (
                          <p className="rounded-xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 text-center text-xs text-[#5E6B8A]">
                            Este proveedor ya creó su perfil pero aún no ha
                            registrado paquetes.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                            {prov.paquetes.map((paq) => {
                              const draft = draftsPaquetes[paq.idpaquete] || {
                                porcentaje_recuerdalo: 7,
                                modo_calculo: "descontar",
                                comentario_admin: "",
                              };
                              const preview = calcularVistaPrevia(
                                paq.precio_base_proveedor,
                                draft.porcentaje_recuerdalo,
                                draft.modo_calculo
                              );

                              return (
                                <div
                                  key={paq.idpaquete}
                                  className="rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 text-xs"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded bg-[#EEF3FF] px-2 py-0.5 text-[10px] font-bold text-[#6D28D9]">
                                          PAQ-{String(paq.idpaquete).padStart(4, "0")} • {paq.categoria}
                                        </span>
                                        <span className="inline-flex items-center gap-1 rounded bg-[#DDF7EC] px-2 py-0.5 text-[10px] font-bold text-[#17875D]">
                                          <MapPin className="h-2.5 w-2.5 shrink-0" />
                                          <span>
                                            {paq.sucursal_etiqueta ||
                                              "Todas las sucursales"}
                                          </span>
                                        </span>
                                      </div>
                                      <h5 className="mt-1 text-sm font-extrabold text-[#1B254B]">
                                        {paq.titulo}
                                      </h5>
                                      <p className="text-[11px] font-bold text-[#1B254B]">
                                        Precio proveedor:{" "}
                                        <span className="text-[#6D28D9]">
                                          {formatMXN(paq.precio_base_proveedor)}
                                        </span>
                                      </p>
                                    </div>

                                    <span
                                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                                        paq.estatus_acuerdo ===
                                        "Acordado y Activo"
                                          ? "bg-emerald-500/15 text-emerald-700"
                                          : paq.estatus_acuerdo ===
                                            "Propuesta enviada"
                                          ? "bg-amber-500/20 text-amber-800"
                                          : paq.estatus_acuerdo ===
                                            "Ajuste solicitado"
                                          ? "bg-rose-500/15 text-rose-700"
                                          : "bg-slate-200 text-slate-700"
                                      }`}
                                    >
                                      {paq.estatus_acuerdo}
                                    </span>
                                  </div>

                                  {Array.isArray(paq.fotos) &&
                                    paq.fotos.length > 0 && (
                                      <div className="mt-2.5 grid grid-cols-4 gap-2">
                                        {paq.fotos.map((src, i) => (
                                          <img
                                            key={i}
                                            src={src}
                                            alt=""
                                            className="h-14 w-full rounded-lg border border-white/70 object-cover"
                                          />
                                        ))}
                                      </div>
                                    )}

                                  {paq.comentario_proveedor && (
                                    <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-950">
                                      <strong>Comentario del proveedor:</strong>{" "}
                                      {paq.comentario_proveedor}
                                    </div>
                                  )}

                                  <div className="mt-3 rounded-2xl border border-white/70 bg-white/60 p-3 backdrop-blur-md">
                                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                                      <div className="sm:col-span-4">
                                        <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                                          % Ganancia Recuérdalo
                                        </label>
                                        <div className="relative">
                                          <input
                                            type="number"
                                            min="0"
                                            max={configVitrina.comisionTope}
                                            step="0.5"
                                            value={draft.porcentaje_recuerdalo}
                                            onChange={(e) => {
                                              const tope =
                                                Number(
                                                  configVitrina.comisionTope
                                                ) || 7;
                                              const next = Math.min(
                                                tope,
                                                Math.max(
                                                  0,
                                                  Number(e.target.value) || 0
                                                )
                                              );
                                              setDraftsPaquetes((p) => ({
                                                ...p,
                                                [paq.idpaquete]: {
                                                  ...draft,
                                                  porcentaje_recuerdalo: next,
                                                },
                                              }));
                                            }}
                                            className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 py-2 pr-7 pl-3 text-xs font-extrabold text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
                                          />
                                          <Percent className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6D28D9]" />
                                        </div>
                                      </div>

                                      <div className="sm:col-span-8">
                                        <label className="mb-1 block text-[11px] font-bold text-[#1B254B]">
                                          Modo de cálculo
                                        </label>
                                        <div className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs font-semibold text-[#1B254B]">
                                          Descontar comisión del precio del
                                          proveedor (fijo)
                                        </div>
                                      </div>
                                    </div>

                                    <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-2.5 text-center min-[420px]:grid-cols-3">
                                      <div>
                                        <span className="block text-[10px] font-semibold text-[#5E6B8A]">
                                          Precio Cliente
                                        </span>
                                        <strong className="text-xs font-black text-[#1B254B]">
                                          {formatMXN(preview.precioPublico)}
                                        </strong>
                                      </div>
                                      <div>
                                        <span className="block text-[10px] font-semibold text-[#6D28D9]">
                                          Tu Ganancia
                                        </span>
                                        <strong className="text-xs font-black text-[#6D28D9]">
                                          {formatMXN(preview.ganancia)}
                                        </strong>
                                      </div>
                                      <div>
                                        <span className="block text-[10px] font-semibold text-[#10B981]">
                                          Recibe Proveedor
                                        </span>
                                        <strong className="text-xs font-black text-[#10B981]">
                                          {formatMXN(preview.pagoNetoProveedor)}
                                        </strong>
                                      </div>
                                    </div>

                                    <input
                                      type="text"
                                      value={draft.comentario_admin}
                                      onChange={(e) =>
                                        setDraftsPaquetes((p) => ({
                                          ...p,
                                          [paq.idpaquete]: {
                                            ...draft,
                                            comentario_admin: e.target.value,
                                          },
                                        }))
                                      }
                                      placeholder="Nota opcional para el proveedor..."
                                      className="mt-2.5 w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
                                    />

                                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                                      <button
                                        type="button"
                                        disabled={
                                          sendingPaqueteId === paq.idpaquete
                                        }
                                        onClick={() =>
                                          handleEnviarPropuestaPaquete(
                                            paq,
                                            "proponer"
                                          )
                                        }
                                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#6D28D9] px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#6D28D9] disabled:opacity-50"
                                      >
                                        <Send className="h-3.5 w-3.5 shrink-0" />
                                        <span>
                                          {paq.estatus_acuerdo ===
                                          "Acordado y Activo"
                                            ? "Actualizar Propuesta de %"
                                            : "Enviar Propuesta al Proveedor"}
                                        </span>
                                      </button>

                                      <button
                                        type="button"
                                        disabled={
                                          sendingPaqueteId === paq.idpaquete
                                        }
                                        onClick={() =>
                                          handleEnviarPropuestaPaquete(
                                            paq,
                                            "rechazar"
                                          )
                                        }
                                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                                      >
                                        <XCircle className="h-3.5 w-3.5 shrink-0" />
                                        <span>Rechazar</span>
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
                );
              })
            )}
          </div>
        </>
      )}

      {/* =====================================================================
          SUB-VISTA 2: COMBOS OFICIALES RECUÉRDALO ("TODO EN UNO") — FASE 3
         ===================================================================== */}
      {subVista === "combos" && (
        <div className="mt-4">
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/50 p-4 sm:flex-row sm:items-center">
            <div>
              <h4 className="text-sm font-extrabold text-[#1B254B]">
                Combos Oficiales «Todo en Uno» armados por Recuerdalo.com.mx
              </h4>
              <p className="mt-0.5 text-xs text-[#5E6B8A]">
                Combina varios servicios (ej. Quinta con Alberca + Mesa de Dulces
                + Vasos personalizados) a precio cerrado. Aparecen primero en el
                catálogo con insignia dorada.
              </p>
            </div>
            <button
              type="button"
              onClick={abrirNuevoCombo}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B254B] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#252A4A]"
            >
              <Plus className="h-4 w-4 shrink-0 text-amber-400" />
              <span>Crear Combo Oficial</span>
            </button>
          </div>

          {combosOficiales.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-7 text-center text-xs text-[#5E6B8A]">
              Aún no has creado Combos Oficiales. Haz clic en «Crear Combo
              Oficial» para armar tu primer paquete integral.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {combosOficiales.map((combo) => (
                <div
                  key={combo.idpaquete}
                  className="flex flex-col justify-between rounded-2xl border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 ring-1 ring-amber-400/60 backdrop-blur-2xl text-xs shadow-2xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-[#1B254B]">
                          ★ COMBO-{String(combo.idpaquete).padStart(3, "0")}
                        </span>
                        <h5 className="mt-1.5 text-sm font-extrabold text-[#1B254B] sm:text-base">
                          {combo.titulo}
                        </h5>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          combo.disponible_proveedor
                            ? "bg-emerald-500/15 text-emerald-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {combo.disponible_proveedor ? "Activo" : "Pausado"}
                      </span>
                    </div>

                    {combo.incluye && (
                      <p className="mt-2 text-[#5E6B8A]">
                        <strong className="text-[#1B254B]">Incluye:</strong>{" "}
                        {combo.incluye}
                      </p>
                    )}

                    <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-2.5 text-center min-[420px]:grid-cols-3">
                      <div>
                        <span className="block text-[10px] text-[#5E6B8A]">
                          Precio Público
                        </span>
                        <strong className="font-black text-[#1B254B]">
                          {formatMXN(combo.precio_publico_final)}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#10B981]">
                          Costo Aliados
                        </span>
                        <strong className="font-black text-[#10B981]">
                          {formatMXN(combo.pago_neto_proveedor)}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#6D28D9]">
                          Tu Ganancia
                        </span>
                        <strong className="font-black text-[#6D28D9]">
                          {formatMXN(combo.ganancia_recuerdalo)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#F4F7FE] pt-3">
                    <span className="text-[11px] text-[#5E6B8A]">
                      {combo.vistas_contador} vistas •{" "}
                      {combo.clics_solicitud_contador} solicitudes
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => abrirEditarCombo(combo)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/70 bg-white px-3 py-1.5 font-bold text-[#1B254B] hover:bg-gradient-to-br from-white/55 via-white/42 to-white/32"
                      >
                        <Edit3 className="h-3.5 w-3.5 shrink-0" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEliminarCombo(combo)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          SUB-VISTA 3: BANDEJA DE SOLICITUDES, ANTICIPOS Y LIQUIDACIONES (FASE 3)
         ===================================================================== */}
      {subVista === "solicitudes" && (
        <div className="mt-4 space-y-4">
          {solicitudes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-8 text-center text-xs text-[#5E6B8A]">
              Aún no hay solicitudes de paquetes por parte de organizadores.
            </div>
          ) : (
            solicitudes.map((sol) => {
              const draft = draftsSolicitudes[sol.idsolicitud] || {
                estatus_solicitud: sol.estatus_solicitud,
                notas_seguimiento_admin: sol.notas_seguimiento_admin || "",
                estatus_cobro_cliente: sol.estatus_cobro_cliente || "Pendiente",
                monto_cobrado_cliente: String(sol.monto_cobrado_cliente ?? 0),
                estatus_liquidacion_proveedor:
                  sol.estatus_liquidacion_proveedor || "Pendiente",
                monto_pagado_proveedor: String(sol.monto_pagado_proveedor ?? 0),
                referencia_pago_proveedor: sol.referencia_pago_proveedor || "",
              };

              return (
                <div
                  key={sol.idsolicitud}
                  className="rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 text-xs"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-white/70 pb-3 lg:flex-row lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#1B254B] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white">
                          {sol.folio}
                        </span>
                        <h4 className="text-sm font-extrabold text-[#1B254B] sm:text-base">
                          {Math.max(1, Number(sol.cantidad) || 1)}×{" "}
                          {sol.paquete_titulo || "Paquete"}
                        </h4>
                        <span className="rounded bg-[#EEF3FF] px-2 py-0.5 text-[10px] font-bold text-[#6D28D9]">
                          Proveedor: {sol.proveedor_nombre || "—"}
                          {sol.proveedor_correo ? ` (${sol.proveedor_correo})` : ""}
                        </span>
                      </div>
                      <p className="mt-1 break-words text-[11px] text-[#5E6B8A]">
                        Cliente:{" "}
                        <strong>{sol.nombre_contacto || "Organizador"}</strong>{" "}
                        (<span className="break-all">{sol.correo_organizador}</span>) • Tel Cliente:{" "}
                        <strong>{sol.telefono_organizador}</strong> • Evento:{" "}
                        <strong>{sol.evento_nombre || "Por definir"}</strong> (
                        {sol.fecha_evento || "Sin fecha"} •{" "}
                        {sol.invitados_estimados || 0} inv.)
                        {sol.direccion_entrega
                          ? ` • Entrega: ${sol.direccion_entrega}`
                          : ""}
                      </p>
                      {sol.ubicacion_mapa && (
                        <a
                          href={sol.ubicacion_mapa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#1652F0] hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>Ver ubicación en Google Maps</span>
                        </a>
                      )}
                      {sol.mensaje_organizador && (
                        <p className="mt-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#1B254B]">
                          <strong>Nota del cliente:</strong>{" "}
                          {sol.mensaje_organizador}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          abrirWhatsAppDirecto(
                            sol.telefono_organizador,
                            `¡Hola ${sol.nombre_contacto}! Te escribimos del equipo de Recuerdalo.com.mx respecto a tu solicitud ${sol.folio} para el paquete "${sol.paquete_titulo}" (${formatMXN(sol.precio_publico_cotizado)}).`,
                            sol.nombre_contacto || "Organizador",
                            "Organizador",
                            "purple"
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#6D28D9] px-3 py-2 text-[11px] font-extrabold text-white hover:bg-[#6D28D9]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>WhatsApp Cliente</span>
                      </button>

                      {sol.proveedor_whatsapp && (
                        <button
                          type="button"
                          onClick={() =>
                            abrirWhatsAppDirecto(
                              sol.proveedor_whatsapp,
                              `Hola ${sol.proveedor_nombre}, te escribimos de Recuerdalo.com.mx. Tenemos un pedido (${sol.folio}) para tu paquete "${sol.paquete_titulo}" en fecha ${sol.fecha_evento || "próxima"}.`,
                              sol.proveedor_nombre || "Proveedor",
                              "Proveedor",
                              "green"
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#10B981] px-3 py-2 text-[11px] font-extrabold text-white hover:bg-[#17875D]"
                        >
                          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>WhatsApp Proveedor</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Resumen pactado de la operación */}
                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-white/60 p-2.5 backdrop-blur-md text-center min-[420px]:grid-cols-3">
                    <div>
                      <span className="block text-[10px] text-[#5E6B8A]">
                        Precio Cliente
                      </span>
                      <strong className="font-black text-[#1B254B]">
                        {formatMXN(sol.precio_publico_cotizado)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#6D28D9]">
                        Tu Ganancia ({sol.porcentaje_recuerdalo}%)
                      </span>
                      <strong className="font-black text-[#6D28D9]">
                        {formatMXN(sol.ganancia_estimada_recuerdalo)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[#10B981]">
                        Neto Proveedor
                      </span>
                      <strong className="font-black text-[#10B981]">
                        {formatMXN(sol.pago_neto_proveedor)}
                      </strong>
                    </div>
                  </div>

                  {/* Controles Fase 3: Estatus Venta + Cobro Cliente + Liquidación Proveedor */}
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
                    <div className="xl:col-span-3">
                      <label className="mb-1 block text-[10px] font-bold text-[#5E6B8A]">
                        Estatus de la Operación
                      </label>
                      <select
                        value={draft.estatus_solicitud}
                        onChange={(e) =>
                          setDraftsSolicitudes((p) => ({
                            ...p,
                            [sol.idsolicitud]: {
                              ...draft,
                              estatus_solicitud: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-xl border border-white/70 bg-white px-3 py-2 text-xs font-extrabold text-[#1B254B] outline-none focus:border-[#6D28D9]"
                      >
                        <option value="Nueva">Nueva</option>
                        <option value="En seguimiento">En seguimiento</option>
                        <option value="Venta cerrada">✓ Venta cerrada</option>
                        <option value="Descartada">Descartada</option>
                      </select>
                    </div>

                    <div className="xl:col-span-3">
                      <label className="mb-1 block text-[10px] font-bold text-[#5E6B8A]">
                        Cobro al Cliente ($ MXN)
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={draft.estatus_cobro_cliente}
                          onChange={(e) =>
                            setDraftsSolicitudes((p) => ({
                              ...p,
                              [sol.idsolicitud]: {
                                ...draft,
                                estatus_cobro_cliente: e.target.value,
                              },
                            }))
                          }
                          className="min-w-0 flex-1 rounded-xl border border-white/70 bg-white px-2 py-2 text-[11px] font-semibold text-[#1B254B]"
                        >
                          <option value="Pendiente">Pendiente</option>
                          <option value="Anticipo recibido">Anticipo</option>
                          <option value="Liquidado">Liquidado</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft.monto_cobrado_cliente}
                          onChange={(e) =>
                            setDraftsSolicitudes((p) => ({
                              ...p,
                              [sol.idsolicitud]: {
                                ...draft,
                                monto_cobrado_cliente: e.target.value,
                              },
                            }))
                          }
                          className="w-24 rounded-xl border border-white/70 bg-white px-2.5 py-2 text-xs font-bold text-[#1B254B]"
                          placeholder="$0"
                        />
                      </div>
                    </div>

                    <div className="xl:col-span-4">
                      <label className="mb-1 block text-[10px] font-bold text-[#5E6B8A]">
                        Liquidación al Proveedor ($ MXN)
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={draft.estatus_liquidacion_proveedor}
                          onChange={(e) =>
                            setDraftsSolicitudes((p) => ({
                              ...p,
                              [sol.idsolicitud]: {
                                ...draft,
                                estatus_liquidacion_proveedor: e.target.value,
                              },
                            }))
                          }
                          className="min-w-0 flex-1 rounded-xl border border-white/70 bg-white px-2 py-2 text-[11px] font-semibold text-[#1B254B]"
                        >
                          <option value="Pendiente">Pendiente</option>
                          <option value="Anticipo enviado">Anticipo</option>
                          <option value="Liquidado al proveedor">
                            Liquidado
                          </option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft.monto_pagado_proveedor}
                          onChange={(e) =>
                            setDraftsSolicitudes((p) => ({
                              ...p,
                              [sol.idsolicitud]: {
                                ...draft,
                                monto_pagado_proveedor: e.target.value,
                              },
                            }))
                          }
                          className="w-24 rounded-xl border border-white/70 bg-white px-2.5 py-2 text-xs font-bold text-[#10B981]"
                          placeholder="$0"
                        />
                      </div>
                    </div>

                    <div className="flex items-end xl:col-span-2">
                      <button
                        type="button"
                        disabled={savingSolicitudId === sol.idsolicitud}
                        onClick={() => handleGuardarSeguimientoSolicitud(sol)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1B254B] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1B254B] disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5 shrink-0" />
                        <span>Guardar</span>
                      </button>
                    </div>

                    <div className="sm:col-span-1 xl:col-span-5">
                      <input
                        type="text"
                        value={draft.referencia_pago_proveedor}
                        onChange={(e) =>
                          setDraftsSolicitudes((p) => ({
                            ...p,
                            [sol.idsolicitud]: {
                              ...draft,
                              referencia_pago_proveedor: e.target.value,
                            },
                          }))
                        }
                        placeholder="Referencia / folio transferencia al proveedor (la ve en su panel)"
                        className="w-full rounded-xl border border-white/70 bg-white px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9]"
                      />
                    </div>

                    <div className="sm:col-span-1 xl:col-span-7">
                      <input
                        type="text"
                        value={draft.notas_seguimiento_admin}
                        onChange={(e) =>
                          setDraftsSolicitudes((p) => ({
                            ...p,
                            [sol.idsolicitud]: {
                              ...draft,
                              notas_seguimiento_admin: e.target.value,
                            },
                          }))
                        }
                        placeholder="Notas internas de seguimiento (solo visibles para ti)..."
                        className="w-full rounded-xl border border-white/70 bg-white px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9]"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MODAL CREAR / EDITAR COMBO OFICIAL RECUÉRDALO */}
      {showComboModal && (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B254B]/75 p-3 backdrop-blur-xs sm:p-4"
          onClick={() => !savingCombo && setShowComboModal(false)}
        >
          <form
            onSubmit={handleGuardarCombo}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-none border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-5 shadow-[0_24px_60px_rgba(98,118,182,0.4)] sm:p-7"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#F4F7FE] pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600">
                  ★ COMBO OFICIAL RECUERDALO.COM.MX
                </span>
                <h3 className="text-base font-extrabold text-[#1B254B] sm:text-lg">
                  {editingComboId
                    ? "Editar Combo Oficial"
                    : "Crear Combo «Todo en Uno»"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowComboModal(false)}
                className="rounded-xl p-1.5 text-[#8F9BBA] hover:bg-gradient-to-br from-white/55 via-white/42 to-white/32"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#1B254B]">
                  Título del Combo Oficial *
                </label>
                <input
                  type="text"
                  required
                  value={comboForm.titulo}
                  onChange={(e) =>
                    setComboForm((p) => ({ ...p, titulo: e.target.value }))
                  }
                  placeholder="Ej. Combo Fiesta Alberca + Mesa de Dulces + 100 Vasos"
                  className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#1B254B]">
                    Categoría
                  </label>
                  <select
                    value={comboForm.categoria}
                    onChange={(e) =>
                      setComboForm((p) => ({ ...p, categoria: e.target.value }))
                    }
                    className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2.5 font-semibold text-[#1B254B]"
                  >
                    {categorias.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-[#1B254B]">
                    Capacidad / Alcance
                  </label>
                  <input
                    type="text"
                    value={comboForm.capacidad_sugerida}
                    onChange={(e) =>
                      setComboForm((p) => ({
                        ...p,
                        capacidad_sugerida: e.target.value,
                      }))
                    }
                    placeholder="Ej. Ideal para 60 a 100 invitados"
                    className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-[#1B254B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-bold text-[#1B254B]">
                    Precio Público ($ MXN) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={comboForm.precio_publico_final}
                    onChange={(e) =>
                      setComboForm((p) => ({
                        ...p,
                        precio_publico_final: e.target.value,
                      }))
                    }
                    placeholder="6500"
                    className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2.5 font-bold text-[#1B254B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#1B254B]">
                    Costo a Aliados ($ MXN)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={comboForm.costo_proveedores_aliados}
                    onChange={(e) =>
                      setComboForm((p) => ({
                        ...p,
                        costo_proveedores_aliados: e.target.value,
                      }))
                    }
                    placeholder="5000"
                    className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2.5 font-bold text-[#10B981]"
                  />
                </div>
                <div className="rounded-xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-2 text-center">
                  <span className="block text-[10px] font-bold text-[#6D28D9]">
                    Tu Ganancia Neta
                  </span>
                  <strong className="text-sm font-black text-[#6D28D9]">
                    {formatMXN(gananciaComboPreview)}
                  </strong>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#1B254B]">
                  ¿Qué servicios o productos integra el combo?
                </label>
                <textarea
                  rows={3}
                  value={comboForm.incluye}
                  onChange={(e) =>
                    setComboForm((p) => ({ ...p, incluye: e.target.value }))
                  }
                  placeholder="Detalla todo lo que recibe el organizador..."
                  className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3 text-[#1B254B]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="font-bold text-[#1B254B]">
                    Fotografías del Combo ({comboForm.fotos.length}/4)
                  </label>
                  <input
                    ref={comboFotosRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleSubirFotosCombo}
                    className="hidden"
                  />
                  {comboForm.fotos.length < 4 && (
                    <button
                      type="button"
                      onClick={() => comboFotosRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#EEF3FF] px-2.5 py-1 text-[11px] font-bold text-[#6D28D9]"
                    >
                      <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>Subir fotos</span>
                    </button>
                  )}
                </div>

                {comboForm.fotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {comboForm.fotos.map((src, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={src}
                          alt=""
                          className="h-16 w-full rounded-xl border border-white/70 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setComboForm((p) => ({
                              ...p,
                              fotos: p.fotos.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-[#1B254B]">
                <input
                  type="checkbox"
                  checked={comboForm.disponible_proveedor}
                  onChange={(e) =>
                    setComboForm((p) => ({
                      ...p,
                      disponible_proveedor: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded accent-[#6D28D9]"
                />
                <span>Combo visible en el catálogo</span>
              </label>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowComboModal(false)}
                className="w-full cursor-pointer rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-4 py-2.5 text-xs font-bold text-[#1B254B] sm:w-auto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingCombo}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1B254B] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#252A4A] disabled:opacity-60 sm:w-auto"
              >
                <Save className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  {savingCombo ? "Guardando..." : "Guardar Combo Oficial"}
                </span>
              </button>
            </div>
          </form>
        </div>
        </Portal>
      )}

      <WhatsAppComposerModal
        open={waComposer.open}
        onClose={cerrarWhatsAppComposer}
        contactName={waComposer.contactName}
        contactRole={waComposer.contactRole}
        initialPhone={waComposer.phone}
        initialMessage={waComposer.message}
        defaultAdminPhone={configVitrina.whatsappAdministracion}
        accent={waComposer.accent}
      />
    </div>
  );
}
