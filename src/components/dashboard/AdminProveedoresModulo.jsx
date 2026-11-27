import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Hourglass,
  Inbox,
  MessageCircle,
  Package,
  Percent,
  RefreshCw,
  Save,
  Search,
  Send,
  ShoppingBag,
  Store,
  XCircle,
} from "lucide-react";
import {
  listarProveedoresAdminRequest,
  actualizarConfigVitrinaAdminRequest,
  actualizarEstatusProveedorAdminRequest,
  enviarPropuestaComisionPaqueteAdminRequest,
  actualizarEstatusSolicitudAdminRequest,
} from "../../api/proveedores.js";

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
  const pct = Math.min(90, Math.max(0, Number(porcentaje) || 0));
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

export default function AdminProveedoresModulo({ onNotify }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingVitrina, setSavingVitrina] = useState(false);

  const [subVista, setSubVista] = useState("proveedores"); // "proveedores" | "solicitudes"
  const [proveedores, setProveedores] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const [resumen, setResumen] = useState({
    totalProveedores: 0,
    perfilesPendientes: 0,
    paquetesPorRevisar: 0,
    propuestasEnviadas: 0,
    paquetesAcordados: 0,
    totalSolicitudes: 0,
    solicitudesNuevas: 0,
    ventasCerradas: 0,
    gananciaVentasCerradas: 0,
  });

  const [configVitrina, setConfigVitrina] = useState({
    catalogoProveedoresVisible: false,
    whatsappVentasRecuerdalo: "",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState("all");
  const [expandedProveedorId, setExpandedProveedorId] = useState(null);
  const [draftsPaquetes, setDraftsPaquetes] = useState({});
  const [draftsSolicitudes, setDraftsSolicitudes] = useState({});
  const [sendingPaqueteId, setSendingPaqueteId] = useState(null);
  const [updatingProvId, setUpdatingProvId] = useState(null);
  const [savingSolicitudId, setSavingSolicitudId] = useState(null);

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
      setProveedores(list);
      setSolicitudes(solList);
      if (data?.resumen) setResumen((p) => ({ ...p, ...data.resumen }));
      if (data?.configVitrina) {
        setConfigVitrina({
          catalogoProveedoresVisible: Boolean(
            data.configVitrina.catalogoProveedoresVisible
          ),
          whatsappVentasRecuerdalo:
            data.configVitrina.whatsappVentasRecuerdalo || "",
        });
      }

      const nextDrafts = {};
      for (const prov of list) {
        for (const paq of prov.paquetes || []) {
          nextDrafts[paq.idpaquete] = {
            porcentaje_recuerdalo:
              paq.porcentaje_recuerdalo > 0
                ? paq.porcentaje_recuerdalo
                : prov.comision_default || 15,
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
        };
      }
      setDraftsSolicitudes(nextSolDrafts);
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

  const handleGuardarConfigVitrina = async (nextVisibleOverride = undefined) => {
    try {
      setSavingVitrina(true);
      const payload = {
        catalogoProveedoresVisible:
          nextVisibleOverride !== undefined
            ? Boolean(nextVisibleOverride)
            : Boolean(configVitrina.catalogoProveedoresVisible),
        whatsappVentasRecuerdalo: configVitrina.whatsappVentasRecuerdalo,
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

  const handleEnviarPropuestaPaquete = async (paq, accion = "proponer") => {
    const draft = draftsPaquetes[paq.idpaquete] || {
      porcentaje_recuerdalo: 15,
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
    const draft = draftsSolicitudes[sol.idsolicitud] || {
      estatus_solicitud: sol.estatus_solicitud,
      notas_seguimiento_admin: sol.notas_seguimiento_admin || "",
    };
    try {
      setSavingSolicitudId(sol.idsolicitud);
      const { data } = await actualizarEstatusSolicitudAdminRequest(
        sol.idsolicitud,
        draft
      );
      notify(`✓ ${data?.message || "Seguimiento actualizado."}`);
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

  const abrirWhatsAppDirecto = (rawPhone, mensaje) => {
    const digits = String(rawPhone || "").replace(/\D/g, "");
    if (!digits) {
      notify("⚠️ No hay número telefónico registrado.");
      return;
    }
    const phone = digits.length === 10 ? `52${digits}` : digits;
    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(mensaje)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="min-w-0 max-w-full rounded-3xl border border-[#6C7EE1]/35 bg-white p-3.5 shadow-xs sm:p-6">
      {/* Cabecera Módulo 5 */}
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-[#E6E9F4] pb-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#5C4EE5]">
            MÓDULO 5 • MARKETPLACE ADMINISTRADO, COMISIONES (%) Y VENTAS
          </span>
          <h3 className="mt-0.5 flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-[#2D3047] sm:text-xl lg:text-2xl">
            <Store className="h-5 w-5 shrink-0 text-[#5C4EE5]" />
            <span>Proveedores, Acuerdos de Porcentaje y Solicitudes</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#8E94A9]">
            Controla cuándo activar la vitrina para los organizadores, asigna tu
            porcentaje por paquete y atiende personalmente cada solicitud de compra.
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
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#5C4EE5]/40 bg-[#F5F7FF] px-3.5 py-2 text-xs font-extrabold text-[#5C4EE5] transition hover:bg-[#ECEFFA]"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" />
            <span>Copiar Link /proveedores</span>
          </button>

          <a
            href="/proveedores"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE0F0] bg-white px-3 py-2 text-xs font-bold text-[#2D3047] transition hover:bg-[#F7F8FC]"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span>Ver /proveedores</span>
          </a>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => fetchProveedores(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#2D3047] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#1E2135] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Refrescar</span>
          </button>
        </div>
      </div>

      {/* PANEL DE CONTROL DE LA VITRINA PÚBLICA (INTERRUPTOR + WHATSAPP DE VENTAS RECUÉRDALO) */}
      <div className="mb-5 rounded-2xl border border-[#DCE0F0] bg-[#F7F8FC] p-4">
        <div className="grid grid-cols-1 items-end gap-3.5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#2D3047]">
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
              className={`mt-1.5 inline-flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
                configVitrina.catalogoProveedoresVisible
                  ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                  : "border-amber-300 bg-amber-50 text-amber-900"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {configVitrina.catalogoProveedoresVisible ? (
                  <>
                    <Eye className="h-4 w-4 shrink-0 text-[#059669]" />
                    <span>ACTIVA para todos los organizadores</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>OCULTA al público (Solo Vista Previa Admin)</span>
                  </>
                )}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-[10px] shadow-2xs">
                {configVitrina.catalogoProveedoresVisible
                  ? "Apagar"
                  : "Encender"}
              </span>
            </button>
          </div>

          <div className="lg:col-span-5">
            <label className="mb-1 block text-xs font-bold text-[#2D3047]">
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
              className="w-full rounded-xl border border-[#DCE0F0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#2D3047] outline-none focus:border-[#5C4EE5]"
            />
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              disabled={savingVitrina}
              onClick={() => handleGuardarConfigVitrina()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#5C4EE5] px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#4B3DD6] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5 shrink-0" />
              <span>Guardar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tarjetas de métricas globales */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-[#E6E9F4] bg-[#F7F8FC] p-3">
          <span className="text-[10px] font-extrabold uppercase text-[#6E748A]">
            Proveedores
          </span>
          <p className="mt-1 text-lg font-black text-[#2D3047]">
            {resumen.totalProveedores}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-300/60 bg-amber-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-amber-800">
            Por Revisar
          </span>
          <p className="mt-1 text-lg font-black text-amber-700">
            {resumen.paquetesPorRevisar}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-300/60 bg-emerald-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-emerald-800">
            Paq. Activos
          </span>
          <p className="mt-1 text-lg font-black text-[#059669]">
            {resumen.paquetesAcordados}
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-indigo-800">
            Solicitudes Nuevas
          </span>
          <p className="mt-1 text-lg font-black text-indigo-700">
            {resumen.solicitudesNuevas}
          </p>
        </div>
        <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-3">
          <span className="text-[10px] font-extrabold uppercase text-teal-800">
            Ventas Cerradas
          </span>
          <p className="mt-1 text-lg font-black text-teal-700">
            {resumen.ventasCerradas}
          </p>
        </div>
        <div className="rounded-2xl border border-[#5C4EE5]/30 bg-[#F5F7FF] p-3">
          <span className="text-[10px] font-extrabold uppercase text-[#5C4EE5]">
            Ganancia Cerrada
          </span>
          <p className="mt-1 truncate text-sm font-black text-[#5C4EE5] sm:text-base">
            {formatMXN(resumen.gananciaVentasCerradas)}
          </p>
        </div>
      </div>

      {/* Selector de Sub-pestañas: Padrón de Proveedores vs Bandeja de Solicitudes */}
      <div className="mt-5 flex flex-wrap gap-2 border-b border-[#E6E9F4] pb-3">
        <button
          type="button"
          onClick={() => setSubVista("proveedores")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            subVista === "proveedores"
              ? "bg-[#2D3047] text-white shadow-xs"
              : "bg-[#F7F8FC] text-[#5B617A] hover:bg-[#ECEFFA]"
          }`}
        >
          <Store className="h-4 w-4 shrink-0" />
          <span>Proveedores y Acuerdos (%) ({proveedores.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubVista("solicitudes")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
            subVista === "solicitudes"
              ? "bg-[#5C4EE5] text-white shadow-xs"
              : "bg-[#F7F8FC] text-[#5B617A] hover:bg-[#ECEFFA]"
          }`}
        >
          <Inbox className="h-4 w-4 shrink-0" />
          <span>Solicitudes de Organizadores ({solicitudes.length})</span>
          {resumen.solicitudesNuevas > 0 && (
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-[#17162E]">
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
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E94A9]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre comercial, correo, categoría o ciudad..."
                className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] py-2.5 pr-3.5 pl-9 text-xs font-medium text-[#2D3047] outline-none focus:border-[#5C4EE5] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: "Todos" },
                { id: "pending", label: "Por revisar" },
                { id: "proposal", label: "Propuesta enviada" },
                { id: "agreed", label: "Acordados" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id)}
                  className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition ${
                    filterTab === t.id
                      ? "bg-[#5C4EE5] text-white shadow-2xs"
                      : "border border-[#DCE0F0] bg-[#F7F8FC] text-[#5B617A] hover:bg-[#ECEFFA]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="rounded-2xl bg-[#F7F8FC] p-6 text-center text-xs font-bold text-[#6C7EE1]">
                <Hourglass className="mr-1.5 inline h-4 w-4 animate-pulse" />
                Consultando proveedores registrados...
              </div>
            ) : filteredProveedores.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DCE0F0] bg-[#F7F8FC] p-6 text-center text-xs text-[#6E748A]">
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
                    className="overflow-hidden rounded-2xl border border-[#DCE0F0] bg-[#F9FAFD]"
                  >
                    <div className="flex flex-col justify-between gap-3 p-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 items-start gap-3">
                        {prov.logo_url ? (
                          <img
                            src={prov.logo_url}
                            alt={prov.nombre_comercial}
                            className="h-12 w-12 shrink-0 rounded-xl border border-[#DCE0F0] object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-[#5C4EE5]">
                            <Store className="h-5 w-5" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-extrabold text-[#1E2235] sm:text-base">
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
                            <span className="rounded-md bg-[#ECEFFA] px-2 py-0.5 text-[10px] font-bold text-[#5C4EE5]">
                              {prov.categoria_principal}
                            </span>
                          </div>

                          <p className="mt-1 text-[11px] text-[#5B617A]">
                            Cuenta: <strong>{prov.correoregistro}</strong> •
                            WhatsApp:{" "}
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
                              `Hola ${prov.nombre_comercial}, te escribimos del equipo de administración de Recuerdalo.com.mx respecto a tus paquetes registrados como proveedor.`
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#059669] px-3 py-2 text-[11px] font-bold text-white transition hover:bg-[#047857]"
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
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-400 bg-emerald-50 px-3 py-2 text-[11px] font-extrabold text-emerald-700 hover:bg-emerald-100"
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
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DCE0F0] bg-white px-3.5 py-2 text-xs font-extrabold text-[#2D3047] transition hover:bg-[#ECEFFA]"
                        >
                          <Package className="h-3.5 w-3.5 shrink-0 text-[#5C4EE5]" />
                          <span>
                            Paquetes ({prov.total_paquetes})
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
                      <div className="border-t border-[#E6E9F4] bg-white p-4">
                        {prov.descripcion && (
                          <p className="mb-3 rounded-xl bg-[#F7F8FC] p-3 text-xs text-[#2D3047]">
                            <strong>Descripción del proveedor:</strong>{" "}
                            {prov.descripcion}
                            {prov.cobertura_notas
                              ? ` • Cobertura: ${prov.cobertura_notas}`
                              : ""}
                          </p>
                        )}

                        {(prov.paquetes || []).length === 0 ? (
                          <p className="rounded-xl bg-[#F7F8FC] p-4 text-center text-xs text-[#6E748A]">
                            Este proveedor ya creó su perfil pero aún no ha
                            registrado paquetes.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                            {prov.paquetes.map((paq) => {
                              const draft = draftsPaquetes[paq.idpaquete] || {
                                porcentaje_recuerdalo: 15,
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
                                  className="rounded-2xl border border-[#E2E6F3] bg-[#F9FAFD] p-4 text-xs"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <span className="rounded bg-[#ECEFFA] px-2 py-0.5 text-[10px] font-bold text-[#5C4EE5]">
                                        PAQ-{String(paq.idpaquete).padStart(4, "0")} • {paq.categoria}
                                      </span>
                                      <h5 className="mt-1 text-sm font-extrabold text-[#1E2235]">
                                        {paq.titulo}
                                      </h5>
                                      <p className="text-[11px] font-bold text-[#2D3047]">
                                        Precio capturado por proveedor:{" "}
                                        <span className="text-[#5C4EE5]">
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
                                            className="h-14 w-full rounded-lg border border-[#DCE0F0] object-cover"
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

                                  <div className="mt-3 rounded-2xl border border-[#DCE0F0] bg-white p-3">
                                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                                      <div className="sm:col-span-4">
                                        <label className="mb-1 block text-[11px] font-bold text-[#2D3047]">
                                          % Ganancia Recuérdalo
                                        </label>
                                        <div className="relative">
                                          <input
                                            type="number"
                                            min="0"
                                            max="90"
                                            step="0.5"
                                            value={draft.porcentaje_recuerdalo}
                                            onChange={(e) =>
                                              setDraftsPaquetes((p) => ({
                                                ...p,
                                                [paq.idpaquete]: {
                                                  ...draft,
                                                  porcentaje_recuerdalo:
                                                    e.target.value,
                                                },
                                              }))
                                            }
                                            className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] py-2 pr-7 pl-3 text-xs font-extrabold text-[#2D3047] outline-none focus:border-[#5C4EE5] focus:bg-white"
                                          />
                                          <Percent className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#5C4EE5]" />
                                        </div>
                                      </div>

                                      <div className="sm:col-span-8">
                                        <label className="mb-1 block text-[11px] font-bold text-[#2D3047]">
                                          ¿Cómo aplicar tu porcentaje?
                                        </label>
                                        <select
                                          value={draft.modo_calculo}
                                          onChange={(e) =>
                                            setDraftsPaquetes((p) => ({
                                              ...p,
                                              [paq.idpaquete]: {
                                                ...draft,
                                                modo_calculo: e.target.value,
                                              },
                                            }))
                                          }
                                          className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3 py-2 text-xs font-semibold text-[#2D3047] outline-none focus:border-[#5C4EE5] focus:bg-white"
                                        >
                                          <option value="descontar">
                                            Descontar comisión del precio del
                                            proveedor
                                          </option>
                                          <option value="sumar">
                                            Sumar margen encima del precio del
                                            proveedor
                                          </option>
                                        </select>
                                      </div>
                                    </div>

                                    <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-xl bg-[#F5F7FF] p-2.5 text-center">
                                      <div>
                                        <span className="block text-[10px] font-semibold text-[#6E748A]">
                                          Precio Cliente
                                        </span>
                                        <strong className="text-xs font-black text-[#1E2235]">
                                          {formatMXN(preview.precioPublico)}
                                        </strong>
                                      </div>
                                      <div>
                                        <span className="block text-[10px] font-semibold text-[#5C4EE5]">
                                          Tu Ganancia
                                        </span>
                                        <strong className="text-xs font-black text-[#5C4EE5]">
                                          {formatMXN(preview.ganancia)}
                                        </strong>
                                      </div>
                                      <div>
                                        <span className="block text-[10px] font-semibold text-[#059669]">
                                          Recibe Proveedor
                                        </span>
                                        <strong className="text-xs font-black text-[#059669]">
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
                                      className="mt-2.5 w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3 py-2 text-xs text-[#2D3047] outline-none focus:border-[#5C4EE5] focus:bg-white"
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
                                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#5C4EE5] px-3.5 py-2 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#4B3DD6] disabled:opacity-50"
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

                                    {paq.estatus_acuerdo ===
                                      "Acordado y Activo" &&
                                      paq.fecha_aceptacion_proveedor && (
                                        <p className="mt-2 flex items-center gap-1 text-[10px] font-extrabold text-[#059669]">
                                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                          <span>
                                            Aceptado por el proveedor el{" "}
                                            {new Date(
                                              paq.fecha_aceptacion_proveedor
                                            ).toLocaleString("es-MX")}
                                          </span>
                                        </p>
                                      )}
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
          SUB-VISTA 2: BANDEJA DE SOLICITUDES DE ORGANIZADORES (CIERRE DE VENTAS)
         ===================================================================== */}
      {subVista === "solicitudes" && (
        <div className="mt-4 space-y-3.5">
          {solicitudes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCE0F0] bg-[#F7F8FC] p-8 text-center text-xs text-[#6E748A]">
              Aún no hay solicitudes de paquetes por parte de organizadores.
            </div>
          ) : (
            solicitudes.map((sol) => {
              const draft = draftsSolicitudes[sol.idsolicitud] || {
                estatus_solicitud: sol.estatus_solicitud,
                notas_seguimiento_admin: sol.notas_seguimiento_admin || "",
              };

              return (
                <div
                  key={sol.idsolicitud}
                  className="rounded-2xl border border-[#DCE0F0] bg-[#F9FAFD] p-4 text-xs"
                >
                  <div className="flex flex-col justify-between gap-3 border-b border-[#E6E9F4] pb-3 lg:flex-row lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#2D3047] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-white">
                          {sol.folio}
                        </span>
                        <h4 className="text-sm font-extrabold text-[#1E2235] sm:text-base">
                          {sol.paquete_titulo || "Paquete"}
                        </h4>
                        <span className="rounded bg-[#ECEFFA] px-2 py-0.5 text-[10px] font-bold text-[#5C4EE5]">
                          Proveedor: {sol.proveedor_nombre || "—"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#5B617A]">
                        Cliente: <strong>{sol.nombre_contacto || "Organizador"}</strong>{" "}
                        ({sol.correo_organizador}) • Tel Cliente:{" "}
                        <strong>{sol.telefono_organizador}</strong> • Evento:{" "}
                        <strong>{sol.evento_nombre || "Por definir"}</strong>{" "}
                        ({sol.fecha_evento || "Sin fecha"} •{" "}
                        {sol.invitados_estimados || 0} inv.)
                      </p>
                      {sol.mensaje_organizador && (
                        <p className="mt-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#2D3047]">
                          <strong>Nota del cliente:</strong>{" "}
                          {sol.mensaje_organizador}
                        </p>
                      )}
                    </div>

                    {/* Botones de contacto directo hacia Cliente y hacia Proveedor */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          abrirWhatsAppDirecto(
                            sol.telefono_organizador,
                            `¡Hola ${sol.nombre_contacto}! Te escribimos del equipo de Recuerdalo.com.mx respecto a tu solicitud ${sol.folio} para el paquete "${sol.paquete_titulo}" (${formatMXN(sol.precio_publico_cotizado)}).`
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#5C4EE5] px-3 py-2 text-[11px] font-extrabold text-white hover:bg-[#4B3DD6]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>WhatsApp Cliente</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          abrirWhatsAppDirecto(
                            sol.proveedor_whatsapp,
                            `Hola ${sol.proveedor_nombre}, te escribimos de Recuerdalo.com.mx. Tenemos un cliente interesado en tu paquete "${sol.paquete_titulo}" para la fecha ${sol.fecha_evento || "próxima"} (${sol.invitados_estimados || "varios"} invitados). ¿Cuentas con disponibilidad?`
                          )
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#059669] px-3 py-2 text-[11px] font-extrabold text-white hover:bg-[#047857]"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>WhatsApp Proveedor</span>
                      </button>
                    </div>
                  </div>

                  {/* Desglose financiero de la operación + Control de estatus */}
                  <div className="mt-3 grid grid-cols-1 items-center gap-3 lg:grid-cols-12">
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-white p-2.5 text-center lg:col-span-5">
                      <div>
                        <span className="block text-[10px] text-[#6E748A]">
                          Cobro Cliente
                        </span>
                        <strong className="font-black text-[#1E2235]">
                          {formatMXN(sol.precio_publico_cotizado)}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#5C4EE5]">
                          Tu Ganancia ({sol.porcentaje_recuerdalo}%)
                        </span>
                        <strong className="font-black text-[#5C4EE5]">
                          {formatMXN(sol.ganancia_estimada_recuerdalo)}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#059669]">
                          Pago Proveedor
                        </span>
                        <strong className="font-black text-[#059669]">
                          {formatMXN(sol.pago_neto_proveedor)}
                        </strong>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row lg:col-span-7">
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
                        className="rounded-xl border border-[#DCE0F0] bg-white px-3 py-2 text-xs font-extrabold text-[#2D3047] outline-none focus:border-[#5C4EE5]"
                      >
                        <option value="Nueva">Estatus: Nueva</option>
                        <option value="En seguimiento">En seguimiento</option>
                        <option value="Venta cerrada">✓ Venta cerrada</option>
                        <option value="Descartada">Descartada</option>
                      </select>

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
                        placeholder="Notas internas (anticipo, entrega...)"
                        className="min-w-0 flex-1 rounded-xl border border-[#DCE0F0] bg-white px-3 py-2 text-xs text-[#2D3047] outline-none focus:border-[#5C4EE5]"
                      />

                      <button
                        type="button"
                        disabled={savingSolicitudId === sol.idsolicitud}
                        onClick={() => handleGuardarSeguimientoSolicitud(sol)}
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#2D3047] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1E2135] disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5 shrink-0" />
                        <span>Guardar</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
