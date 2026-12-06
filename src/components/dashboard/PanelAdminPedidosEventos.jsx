import { useEffect, useMemo, useState } from "react";
import { cleanFeedbackMessage } from "../../utils/feedback.js";
import NotificationModal from "../NotificationModal.jsx";
import WhatsAppComposerModal from "./WhatsAppComposerModal.jsx";
import {
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  Hourglass,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import {
  listarProveedoresAdminRequest,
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

function formatFechaHora(rawDate) {
  if (!rawDate) return "—";
  try {
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return String(rawDate);
    return d.toLocaleString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(rawDate);
  }
}

function MetricRing({ percent = 0, color = "#1652F0", labelText }) {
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
      <span className="absolute text-[10px] font-extrabold tracking-tight text-[#1B254B]">
        {labelText}
      </span>
    </div>
  );
}

export default function PanelAdminPedidosEventos({ onPendingCountChange }) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [solicitudes, setSolicitudes] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("nuevos"); // "nuevos" | "seguimiento" | "cerrados" | "todos"
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [adminWhatsapp, setAdminWhatsapp] = useState("");
  const [waComposer, setWaComposer] = useState({
    open: false,
    contactName: "",
    contactRole: "",
    phone: "",
    message: "",
    accent: "purple",
  });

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

  const fetchPedidos = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const { data } = await listarProveedoresAdminRequest();
      const list = Array.isArray(data?.solicitudes) ? data.solicitudes : [];
      setSolicitudes(list);
      setAdminWhatsapp(data?.configVitrina?.whatsappAdministracion || "");

      const nextDrafts = {};
      for (const s of list) {
        nextDrafts[s.idsolicitud] = {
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
      setDrafts(nextDrafts);

      if (typeof onPendingCountChange === "function") {
        const nuevosCount = list.filter(
          (x) =>
            x.estatus_solicitud === "Nueva" ||
            x.estatus_solicitud === "En seguimiento"
        ).length;
        onPendingCountChange(nuevosCount);
      }
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "No se pudieron cargar los pedidos de organizadores.",
        true
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPedidos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGuardarPedido = async (sol) => {
    const draft = drafts[sol.idsolicitud] || {};
    try {
      setSavingId(sol.idsolicitud);
      const { data } = await actualizarEstatusSolicitudAdminRequest(
        sol.idsolicitud,
        {
          ...draft,
          monto_cobrado_cliente: Number(draft.monto_cobrado_cliente) || 0,
          monto_pagado_proveedor: Number(draft.monto_pagado_proveedor) || 0,
        }
      );
      showToast(`✓ ${data?.message || "Pedido actualizado correctamente."}`);
      await fetchPedidos(true);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Error al guardar cambios del pedido.",
        true
      );
    } finally {
      setSavingId(null);
    }
  };

  const abrirWhatsApp = (
    rawPhone,
    mensaje,
    contactName = "",
    contactRole = "",
    accent = "purple"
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

  const copiarTexto = (texto, etiqueta) => {
    if (!texto) return;
    navigator.clipboard.writeText(texto);
    showToast(`✓ ${etiqueta} copiado al portapapeles.`);
  };

  const pedidosNuevos = useMemo(
    () => solicitudes.filter((s) => s.estatus_solicitud === "Nueva"),
    [solicitudes]
  );
  const pedidosSeguimiento = useMemo(
    () => solicitudes.filter((s) => s.estatus_solicitud === "En seguimiento"),
    [solicitudes]
  );
  const pedidosCerrados = useMemo(
    () => solicitudes.filter((s) => s.estatus_solicitud === "Venta cerrada"),
    [solicitudes]
  );

  const valorTotalPedidos = useMemo(
    () =>
      solicitudes
        .filter((s) => s.estatus_solicitud !== "Descartada")
        .reduce((acc, s) => acc + (Number(s.precio_publico_cotizado) || 0), 0),
    [solicitudes]
  );

  const gananciaTotalEstimada = useMemo(
    () =>
      solicitudes
        .filter((s) => s.estatus_solicitud !== "Descartada")
        .reduce(
          (acc, s) => acc + (Number(s.ganancia_estimada_recuerdalo) || 0),
          0
        ),
    [solicitudes]
  );

  const pedidosFiltrados = useMemo(() => {
    return solicitudes.filter((s) => {
      if (activeTab === "nuevos" && s.estatus_solicitud !== "Nueva")
        return false;
      if (
        activeTab === "seguimiento" &&
        s.estatus_solicitud !== "En seguimiento"
      )
        return false;
      if (activeTab === "cerrados" && s.estatus_solicitud !== "Venta cerrada")
        return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        String(s.folio || "").toLowerCase().includes(q) ||
        String(s.orden_grupo || "").toLowerCase().includes(q) ||
        String(s.paquete_titulo || "").toLowerCase().includes(q) ||
        String(s.nombre_contacto || "").toLowerCase().includes(q) ||
        String(s.correo_organizador || "").toLowerCase().includes(q) ||
        String(s.telefono_organizador || "").toLowerCase().includes(q) ||
        String(s.proveedor_nombre || "").toLowerCase().includes(q) ||
        String(s.proveedor_correo || "").toLowerCase().includes(q) ||
        String(s.evento_nombre || "").toLowerCase().includes(q) ||
        String(s.direccion_entrega || "").toLowerCase().includes(q)
      );
    });
  }, [solicitudes, activeTab, searchQuery]);

  const TABS_ADMIN_PEDIDOS = [
    {
      id: "nuevos",
      label: `Pedidos Nuevos (${pedidosNuevos.length})`,
      mobileLabel: `Nuevos (${pedidosNuevos.length})`,
      hasAlert: pedidosNuevos.length > 0,
      inactiveBg: "#DCE5F2",
      zIndexBase: "z-10",
    },
    {
      id: "seguimiento",
      label: `En Coordinación (${pedidosSeguimiento.length})`,
      mobileLabel: `Coordinación (${pedidosSeguimiento.length})`,
      inactiveBg: "#CBD7EB",
      zIndexBase: "z-[9]",
    },
    {
      id: "cerrados",
      label: `Ventas Realizadas (${pedidosCerrados.length})`,
      mobileLabel: `Realizadas (${pedidosCerrados.length})`,
      inactiveBg: "#C1CEE6",
      zIndexBase: "z-[8]",
    },
    {
      id: "todos",
      label: `Todos (${solicitudes.length})`,
      mobileLabel: `Todos (${solicitudes.length})`,
      inactiveBg: "#B6C5E0",
      zIndexBase: "z-[7]",
    },
  ];

  if (loading) {
    return (
      <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-10 text-center shadow-[0_20px_50px_rgba(122,140,192,0.22)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl">
        <p className="inline-flex items-center justify-center gap-2.5 text-sm font-extrabold text-[#1652F0]">
          <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
          <span>Cargando bandeja central de pedidos de organizadores...</span>
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-5 text-[#1B254B]">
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
      <WhatsAppComposerModal
        open={waComposer.open}
        onClose={cerrarWhatsAppComposer}
        contactName={waComposer.contactName}
        contactRole={waComposer.contactRole}
        initialPhone={waComposer.phone}
        initialMessage={waComposer.message}
        defaultAdminPhone={adminWhatsapp}
        accent={waComposer.accent}
      />

      {/* CABECERA EXCLUSIVA ADMINISTRADOR */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <span className="inline-flex flex-wrap items-center gap-1.5 bg-[#EEF3FF] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0] sm:px-3">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Panel Exclusivo SuperAdmin • Recuerdalo.com.mx</span>
          </span>
          <h2 className="mt-1.5 text-base font-extrabold leading-snug tracking-tight text-[#1B254B] sm:text-xl xl:text-2xl">
            Central de Pedidos de Organizadores y Proveedores
          </h2>
          <p className="mt-0.5 text-xs font-medium text-[#5E6B8A]">
            Consulta quién realizó cada pedido, su valor comercial y los datos de
            contacto tanto del Organizador como del Proveedor para ejecutar la orden.
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => fetchPedidos(true)}
          className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:opacity-50 sm:w-fit"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Refrescar Pedidos</span>
        </button>
      </div>

      {/* TARJETAS KPI ESTILO PROVEEDORES */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-4 pr-5 shadow-[0_6px_18px_rgba(30,42,70,0.04)]">
          <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#FF4D6D]" />
          <div className="min-w-0">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
              PEDIDOS NUEVOS POR ATENDER
            </span>
            <p className="mt-1 text-xl font-black text-[#1B254B]">
              {pedidosNuevos.length}
            </p>
            <span className="text-[11px] font-semibold text-[#E11D48]">
              Requieren contactar cliente y proveedor
            </span>
          </div>
          <MetricRing
            percent={
              solicitudes.length > 0
                ? Math.round((pedidosNuevos.length / solicitudes.length) * 100)
                : 8
            }
            color="#FF4D6D"
            labelText={`${pedidosNuevos.length}`}
          />
        </div>

        <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-4 pr-5 shadow-[0_6px_18px_rgba(30,42,70,0.04)]">
          <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#F59E0B]" />
          <div className="min-w-0">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
              EN COORDINACIÓN
            </span>
            <p className="mt-1 text-xl font-black text-[#1B254B]">
              {pedidosSeguimiento.length}
            </p>
            <span className="text-[11px] font-semibold text-[#B45309]">
              Pedidos activos en proceso
            </span>
          </div>
          <MetricRing
            percent={
              solicitudes.length > 0
                ? Math.round(
                    (pedidosSeguimiento.length / solicitudes.length) * 100
                  )
                : 8
            }
            color="#F59E0B"
            labelText={`${pedidosSeguimiento.length}`}
          />
        </div>

        <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-4 pr-5 shadow-[0_6px_18px_rgba(30,42,70,0.04)]">
          <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#1652F0]" />
          <div className="min-w-0">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
              VALOR COMERCIAL ACTIVO
            </span>
            <p className="mt-1 truncate text-lg font-black text-[#1B254B]">
              {formatMXN(valorTotalPedidos)}
            </p>
            <span className="text-[11px] font-semibold text-[#1652F0]">
              Total solicitado por organizadores
            </span>
          </div>
          <MetricRing percent={100} color="#1652F0" labelText="$" />
        </div>

        <div className="relative flex items-center justify-between gap-2 overflow-hidden rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-4 pr-5 shadow-[0_6px_18px_rgba(30,42,70,0.04)]">
          <span className="pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl bg-[#10B981]" />
          <div className="min-w-0">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
              COMISIÓN RECUERDALO.COM.MX
            </span>
            <p className="mt-1 truncate text-lg font-black text-[#17875D]">
              {formatMXN(gananciaTotalEstimada)}
            </p>
            <span className="text-[11px] font-semibold text-[#17875D]">
              {pedidosCerrados.length} venta(s) cerrada(s)
            </span>
          </div>
          <MetricRing percent={100} color="#10B981" labelText="%" />
        </div>
      </div>

      {/* PESTAÑAS CURVAS TIPO CARPETA + CONTENEDOR BLANCO */}
      <div className="min-w-0 max-w-full">
        <div className="flex flex-nowrap items-end gap-0">
          {TABS_ADMIN_PEDIDOS.map((tab, idx) => {
            const isTabActive = activeTab === tab.id;
            const fillHex = isTabActive ? "#D6E4FF" : tab.inactiveBg;
            const isLastTab = idx === TABS_ADMIN_PEDIDOS.length - 1;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{ backgroundColor: fillHex }}
                className={`group relative min-w-0 flex-1 cursor-pointer rounded-t-[14px] rounded-b-none px-1.5 py-2.5 text-center text-[9.5px] tracking-tight transition sm:rounded-t-[18px] sm:px-3 sm:py-3 sm:text-xs md:px-4 md:py-3.5 xl:flex-initial xl:px-7 xl:text-[13px] ${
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

                <span className="inline-flex max-w-full items-center justify-center gap-1 truncate sm:gap-1.5">
                  <span className="truncate md:hidden">{tab.mobileLabel}</span>
                  <span className="hidden truncate md:inline">{tab.label}</span>
                  {tab.hasAlert && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF4D6D]" />
                  )}
                </span>

                <svg
                  viewBox="0 0 12 12"
                  className={`pointer-events-none absolute -right-2.5 bottom-0 h-2.5 w-2.5 sm:-right-3 sm:h-3 sm:w-3 ${
                    isLastTab ? "hidden xl:block" : ""
                  }`}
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

        <div
          className={`min-w-0 max-w-full rounded-b-[24px] border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-3.5 text-[#1B254B] shadow-[0_20px_50px_rgba(122,140,192,0.22)] sm:p-5 lg:p-6 ${
            activeTab === "nuevos"
              ? "rounded-tl-none"
              : "rounded-tl-[16px] sm:rounded-tl-[20px]"
          } ${
            activeTab === "todos"
              ? "rounded-tr-none xl:rounded-tr-[24px]"
              : "rounded-tr-[16px] sm:rounded-tr-[24px]"
          }`}
        >
          {/* Barra de búsqueda */}
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8F9BBA]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por folio (PED-0001 / ORD-...), organizador, teléfono, proveedor o paquete..."
                className="w-full rounded-none border border-[#DDD6FE] bg-gradient-to-br from-white/55 via-white/42 to-white/32 py-2.5 pr-3.5 pl-9 text-xs font-medium text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
              />
            </div>
          </div>

          {pedidosFiltrados.length === 0 ? (
            <div className="rounded-none border border-dashed border-[#DDD6FE] bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-10 text-center">
              <ClipboardList className="mx-auto h-10 w-10 text-[#6D28D9]/60" />
              <h4 className="mt-3 text-sm font-extrabold text-[#1B254B] sm:text-base">
                No hay pedidos registrados en esta bandeja
              </h4>
              <p className="mx-auto mt-1 max-w-md text-xs text-[#5E6B8A]">
                Cambia de pestaña (por ejemplo a «Todos») o espera a que un
                organizador realice un pedido desde «Todo para tu Evento».
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {pedidosFiltrados.map((sol) => {
                const draft = drafts[sol.idsolicitud] || {
                  estatus_solicitud: sol.estatus_solicitud || "Nueva",
                  notas_seguimiento_admin: sol.notas_seguimiento_admin || "",
                  estatus_cobro_cliente: sol.estatus_cobro_cliente || "Pendiente",
                  monto_cobrado_cliente: String(sol.monto_cobrado_cliente ?? 0),
                  estatus_liquidacion_proveedor:
                    sol.estatus_liquidacion_proveedor || "Pendiente",
                  monto_pagado_proveedor: String(sol.monto_pagado_proveedor ?? 0),
                  referencia_pago_proveedor:
                    sol.referencia_pago_proveedor || "",
                };

                const cant = Math.max(1, Number(sol.cantidad) || 1);

                return (
                  <div
                    key={sol.idsolicitud}
                    className="relative overflow-hidden rounded-none border-2 border-[#DDD6FE] bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 pr-6 shadow-[0_8px_22px_rgba(30,42,70,0.05)] sm:p-5"
                  >
                    <span
                      className={`pointer-events-none absolute top-1/2 right-0 h-20 w-2.5 -translate-y-1/2 rounded-l-xl ${
                        sol.estatus_solicitud === "Venta cerrada"
                          ? "bg-[#10B981]"
                          : sol.estatus_solicitud === "En seguimiento"
                          ? "bg-[#F59E0B]"
                          : sol.estatus_solicitud === "Descartada"
                          ? "bg-rose-400"
                          : "bg-[#1652F0]"
                      }`}
                    />

                    {/* ENCABEZADO DEL PEDIDO Y VALOR */}
                    <div className="flex flex-col justify-between gap-3 border-b border-white/70 pb-3.5 lg:flex-row lg:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#1B254B] px-2.5 py-1 font-mono text-xs font-extrabold text-white">
                            {sol.folio}
                          </span>
                          {sol.orden_grupo && (
                            <span className="bg-[#EEF3FF] px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#1652F0]">
                              Carrito: {sol.orden_grupo}
                            </span>
                          )}
                          <span className="bg-white px-2.5 py-1 text-[11px] font-bold text-[#5E6B8A]">
                            {formatFechaHora(sol.creado_en)}
                          </span>
                          <span className="bg-[#F3E8FF] px-2.5 py-1 text-[11px] font-extrabold text-[#6D28D9]">
                            {sol.paquete_categoria || "Servicio"}
                          </span>
                        </div>

                        <h3 className="mt-2 text-base font-black text-[#1B254B] sm:text-lg">
                          {cant}× {sol.paquete_titulo || "Paquete solicitado"}
                        </h3>
                      </div>

                      {/* Desglose Financiero Inmediato */}
                      <div className="grid w-full grid-cols-1 gap-2 bg-white/60 p-2.5 backdrop-blur-md text-center shadow-2xs min-[420px]:grid-cols-3 lg:w-auto lg:min-w-[340px]">
                        <div className="px-2">
                          <span className="block text-[10px] font-bold uppercase text-[#5E6B8A]">
                            Valor Pedido
                          </span>
                          <strong className="text-sm font-black text-[#1B254B]">
                            {formatMXN(sol.precio_publico_cotizado)}
                          </strong>
                          {cant > 1 && (
                            <span className="block text-[10px] text-[#5E6B8A]">
                              ({formatMXN(sol.precio_unitario_publico)} c/u)
                            </span>
                          )}
                        </div>
                        <div className="border-y border-white/70 py-1.5 px-2 min-[420px]:border-x min-[420px]:border-y-0 min-[420px]:py-0">
                          <span className="block text-[10px] font-bold uppercase text-[#1652F0]">
                            Ganancia ({sol.porcentaje_recuerdalo}%)
                          </span>
                          <strong className="text-sm font-black text-[#1652F0]">
                            {formatMXN(sol.ganancia_estimada_recuerdalo)}
                          </strong>
                        </div>
                        <div className="px-2">
                          <span className="block text-[10px] font-bold uppercase text-[#17875D]">
                            Neto Proveedor
                          </span>
                          <strong className="text-sm font-black text-[#17875D]">
                            {formatMXN(sol.pago_neto_proveedor)}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* DOS COLUMNAS LADO A LADO: 1) ORGANIZADOR Y 2) PROVEEDOR */}
                    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {/* TARJETA 1: QUIÉN HIZO EL PEDIDO (ORGANIZADOR) */}
                      <div className="flex min-w-0 flex-col justify-between rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-3.5 sm:p-4">
                        <div className="min-w-0">
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/70 pb-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                              <User className="h-4 w-4 shrink-0" />
                              <span>1. Datos del Organizador (Cliente)</span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                copiarTexto(
                                  `${sol.nombre_contacto} | Tel: ${sol.telefono_organizador} | Correo: ${sol.correo_organizador} | Entrega: ${sol.direccion_entrega}`,
                                  "Ficha del organizador"
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-bold text-[#6D28D9] hover:underline"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Copiar datos</span>
                            </button>
                          </div>

                          <div className="space-y-1.5 text-xs text-[#1B254B]">
                            <p>
                              <strong className="text-[#5E6B8A]">
                                Nombre contacto:
                              </strong>{" "}
                              <strong className="text-[#1B254B]">
                                {sol.nombre_contacto || "Organizador"}
                              </strong>
                            </p>
                            <p className="flex flex-wrap items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 text-[#1652F0]" />
                              <strong className="text-[#5E6B8A]">
                                WhatsApp / Tel:
                              </strong>
                              <strong>{sol.telefono_organizador || "—"}</strong>
                            </p>
                            <p className="flex flex-wrap items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                              <strong className="text-[#5E6B8A]">
                                Correo cuenta:
                              </strong>
                              <span className="break-all">
                                {sol.correo_organizador ||
                                  sol.organizador_cuenta_correo ||
                                  "—"}
                              </span>
                            </p>
                            <p className="flex flex-wrap items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-[#1652F0]" />
                              <strong className="text-[#5E6B8A]">
                                Evento y Fecha:
                              </strong>
                              <span>
                                {sol.evento_nombre || "Sin nombre"} •{" "}
                                <strong>{sol.fecha_evento || "Por definir"}</strong>
                                {sol.invitados_estimados > 0
                                  ? ` (${sol.invitados_estimados} inv.)`
                                  : ""}
                              </span>
                            </p>
                            <p className="flex flex-wrap items-start gap-1.5">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                              <span>
                                <strong className="text-[#5E6B8A]">
                                  Entrega / Lugar:
                                </strong>{" "}
                                {sol.direccion_entrega || "Por confirmar"}
                                {sol.estado_evento &&
                                sol.estado_evento !== "Ningúno"
                                  ? ` (${
                                      sol.municipio_evento &&
                                      sol.municipio_evento !== "Ningúno"
                                        ? `${sol.municipio_evento}, `
                                        : ""
                                    }${sol.estado_evento})`
                                  : ""}
                              </span>
                            </p>
                            {sol.ubicacion_mapa && (
                              <p className="flex flex-wrap items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                                <strong className="text-[#5E6B8A]">
                                  Ubicación en Google Maps:
                                </strong>
                                <a
                                  href={sol.ubicacion_mapa}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-bold text-[#1652F0] underline hover:text-[#6D28D9]"
                                >
                                  Abrir mapa
                                </a>
                              </p>
                            )}

                            {sol.mensaje_organizador && (
                              <div className="mt-2 border-l-4 border-[#1652F0] bg-[#EEF3FF] p-2.5 text-[11px]">
                                <strong>Especificaciones del cliente:</strong>{" "}
                                {sol.mensaje_organizador}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              abrirWhatsApp(
                                sol.telefono_organizador,
                                `¡Hola ${sol.nombre_contacto}! Te saludamos de Recuerdalo.com.mx respecto a tu pedido ${sol.folio} (${cant}x "${sol.paquete_titulo}" por ${formatMXN(sol.precio_publico_cotizado)}) para la fecha ${sol.fecha_evento || "indicada"}.`,
                                sol.nombre_contacto,
                                "Organizador",
                                "purple"
                              )
                            }
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5B21B6] sm:w-[48%]"
                          >
                            <MessageCircle className="h-4 w-4 shrink-0" />
                            <span>Contactar Organizador por WhatsApp</span>
                          </button>
                        </div>
                      </div>

                      {/* TARJETA 2: PROVEEDOR ASIGNADO (CONFIDENCIAL PARA EL CLIENTE) */}
                      <div className="flex min-w-0 flex-col justify-between rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl p-3.5 sm:p-4">
                        <div className="min-w-0">
                          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/70 pb-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#17875D]">
                              <Store className="h-4 w-4 shrink-0" />
                              <span>
                                2. Datos del Proveedor (Oculto al Organizador)
                              </span>
                            </span>
                            <span className="bg-[#DDF7EC] px-2 py-0.5 text-[10px] font-extrabold text-[#17875D]">
                              {sol.proveedor_tipo_persona === "moral"
                                ? "Persona Moral"
                                : "Persona Física"}
                            </span>
                          </div>

                          <div className="space-y-1.5 text-xs text-[#1B254B]">
                            <p className="flex flex-wrap items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#17875D]" />
                              <strong className="text-[#5E6B8A]">
                                Proveedor:
                              </strong>
                              <strong className="break-words text-[#1B254B]">
                                {sol.proveedor_nombre ||
                                  "Combo Oficial Recuerdalo.com.mx"}
                              </strong>
                            </p>
                            <p className="flex flex-wrap items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 text-[#17875D]" />
                              <strong className="text-[#5E6B8A]">
                                WhatsApp Proveedor:
                              </strong>
                              <strong>{sol.proveedor_whatsapp || "—"}</strong>
                            </p>
                            <p className="flex flex-wrap items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5 shrink-0 text-[#17875D]" />
                              <strong className="text-[#5E6B8A]">
                                Correo Proveedor:
                              </strong>
                              <span className="break-all">
                                {sol.proveedor_correo || "—"}
                              </span>
                            </p>
                            <p className="flex flex-wrap items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-[#17875D]" />
                              <strong className="text-[#5E6B8A]">
                                Cobertura Proveedor:
                              </strong>
                              <span>
                                {sol.proveedor_estado &&
                                sol.proveedor_estado !== "Ningúno"
                                  ? `${
                                      sol.proveedor_municipio &&
                                      sol.proveedor_municipio !== "Ningúno"
                                        ? `${sol.proveedor_municipio}, `
                                        : ""
                                    }${sol.proveedor_estado}`
                                  : "Nacional / General"}
                              </span>
                            </p>

                            {/* Sucursal asignada al paquete o sucursales del proveedor */}
                            {sol.sucursal_asignada ? (
                              <div className="mt-1.5 rounded-none border border-[#A7F3D0] bg-[#ECFDF5] p-2 text-[11px] text-[#065F46]">
                                <p className="font-extrabold">
                                  Sucursal del paquete:{" "}
                                  {sol.sucursal_asignada.nombre_sucursal ||
                                    "Sucursal específica"}{" "}
                                  ({sol.sucursal_asignada.municipio},{" "}
                                  {sol.sucursal_asignada.estado})
                                </p>
                                <p className="mt-0.5 break-words text-[#1B254B]">
                                  <strong>Dirección:</strong>{" "}
                                  {sol.sucursal_asignada.direccion || "—"}
                                </p>
                                {sol.sucursal_asignada.ubicacion_mapa && (
                                  <a
                                    href={sol.sucursal_asignada.ubicacion_mapa}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1 inline-flex items-center gap-1 font-bold text-[#10B981] underline hover:text-[#17875D]"
                                  >
                                    <span>Ver Mapa de Sucursal</span>
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                  </a>
                                )}
                              </div>
                            ) : Array.isArray(sol.proveedor_sucursales) &&
                              sol.proveedor_sucursales.length > 0 ? (
                              <div className="mt-1.5 rounded-none border border-[#DDD6FE] bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-2 text-[11px] text-[#2B2D42]">
                                <p className="font-extrabold text-[#6D28D9]">
                                  Aplica en todas sus sucursales (
                                  {sol.proveedor_sucursales.length}):
                                </p>
                                <div className="mt-1 space-y-1">
                                  {sol.proveedor_sucursales.map((s, idxS) => (
                                    <div
                                      key={s.idsucursal || idxS}
                                      className="border-t border-white/70 pt-1 first:border-t-0 first:pt-0"
                                    >
                                      <strong>
                                        {s.nombre_sucursal ||
                                          `Sucursal #${idxS + 1}`}
                                      </strong>{" "}
                                      ({s.municipio}, {s.estado}) —{" "}
                                      <span className="text-[#5E6B8A]">
                                        {s.direccion}
                                      </span>
                                      {s.ubicacion_mapa && (
                                        <a
                                          href={s.ubicacion_mapa}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="ml-1.5 inline-flex items-center gap-0.5 font-bold text-[#10B981] underline"
                                        >
                                          <span>Mapa</span>
                                          <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                        </a>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : null}
                            {sol.proveedor_redes && (
                              <p className="truncate">
                                <strong className="text-[#5E6B8A]">
                                  Redes / Web:
                                </strong>{" "}
                                {sol.proveedor_redes}
                              </p>
                            )}
                            {sol.paquete_incluye && (
                              <div className="mt-2 border-l-4 border-[#10B981] bg-[#DDF7EC]/70 p-2.5 text-[11px] text-[#065F46]">
                                <Package className="mr-1 inline h-3.5 w-3.5" />
                                <strong>Incluye acordado:</strong>{" "}
                                {sol.paquete_incluye}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              abrirWhatsApp(
                                sol.proveedor_whatsapp,
                                `Hola ${sol.proveedor_nombre}, te escribimos de administración de Recuerdalo.com.mx para solicitar el pedido ${sol.folio}: ${cant}x "${sol.paquete_titulo}" (Neto acordado: ${formatMXN(sol.pago_neto_proveedor)}) requerido para el ${sol.fecha_evento || "próximo evento"}. ¿Confirmamos disponibilidad?`,
                                sol.proveedor_nombre || "Proveedor",
                                "Proveedor",
                                "green"
                              )
                            }
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#10B981] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#17875D] sm:w-[48%]"
                          >
                            <MessageCircle className="h-4 w-4 shrink-0" />
                            <span>Levantar Pedido con el Proveedor (WhatsApp)</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* BARRA DE CONTROL DE ESTATUS, COBRO Y LIQUIDACIÓN */}
                    <div className="mt-4 border-t border-white/70 pt-3.5">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
                        <div className="xl:col-span-3">
                          <label className="mb-1 block text-[10px] font-extrabold uppercase text-[#5E6B8A]">
                            Estatus del Pedido
                          </label>
                          <select
                            value={draft.estatus_solicitud}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [sol.idsolicitud]: {
                                  ...draft,
                                  estatus_solicitud: e.target.value,
                                },
                              }))
                            }
                            className="w-full rounded-none border border-[#DDD6FE] bg-white px-3 py-2 text-xs font-extrabold text-[#1B254B] outline-none focus:border-[#6D28D9]"
                          >
                            <option value="Nueva">Nueva (En Pedido)</option>
                            <option value="En seguimiento">
                              En Coordinación / Seguimiento
                            </option>
                            <option value="Venta cerrada">
                              ✓ Compra Realizada / Cerrada
                            </option>
                            <option value="Descartada">
                              Cancelada / Descartada
                            </option>
                          </select>
                        </div>

                        <div className="xl:col-span-3">
                          <label className="mb-1 block text-[10px] font-extrabold uppercase text-[#5E6B8A]">
                            Cobro al Organizador ($ MXN)
                          </label>
                          <div className="flex gap-1.5">
                            <select
                              value={draft.estatus_cobro_cliente}
                              onChange={(e) =>
                                setDrafts((p) => ({
                                  ...p,
                                  [sol.idsolicitud]: {
                                    ...draft,
                                    estatus_cobro_cliente: e.target.value,
                                  },
                                }))
                              }
                              className="min-w-0 flex-1 rounded-none border border-[#DDD6FE] bg-white px-2 py-2 text-[11px] font-semibold text-[#1B254B]"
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
                                setDrafts((p) => ({
                                  ...p,
                                  [sol.idsolicitud]: {
                                    ...draft,
                                    monto_cobrado_cliente: e.target.value,
                                  },
                                }))
                              }
                              className="w-24 rounded-none border border-[#DDD6FE] bg-white px-2.5 py-2 text-xs font-bold text-[#1B254B]"
                              placeholder="$0"
                            />
                          </div>
                        </div>

                        <div className="xl:col-span-4">
                          <label className="mb-1 block text-[10px] font-extrabold uppercase text-[#5E6B8A]">
                            Liquidación al Proveedor ($ MXN)
                          </label>
                          <div className="flex gap-1.5">
                            <select
                              value={draft.estatus_liquidacion_proveedor}
                              onChange={(e) =>
                                setDrafts((p) => ({
                                  ...p,
                                  [sol.idsolicitud]: {
                                    ...draft,
                                    estatus_liquidacion_proveedor: e.target.value,
                                  },
                                }))
                              }
                              className="min-w-0 flex-1 rounded-none border border-[#DDD6FE] bg-white px-2 py-2 text-[11px] font-semibold text-[#1B254B]"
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
                                setDrafts((p) => ({
                                  ...p,
                                  [sol.idsolicitud]: {
                                    ...draft,
                                    monto_pagado_proveedor: e.target.value,
                                  },
                                }))
                              }
                              className="w-24 rounded-none border border-[#DDD6FE] bg-white px-2.5 py-2 text-xs font-bold text-[#17875D]"
                              placeholder="$0"
                            />
                          </div>
                        </div>

                        <div className="flex items-end xl:col-span-2">
                          <button
                            type="button"
                            disabled={savingId === sol.idsolicitud}
                            onClick={() => handleGuardarPedido(sol)}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-50"
                          >
                            <Save className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {savingId === sol.idsolicitud
                                ? "Guardando..."
                                : "Guardar"}
                            </span>
                          </button>
                        </div>

                        <div className="sm:col-span-1 xl:col-span-5">
                          <input
                            type="text"
                            value={draft.referencia_pago_proveedor}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [sol.idsolicitud]: {
                                  ...draft,
                                  referencia_pago_proveedor: e.target.value,
                                },
                              }))
                            }
                            placeholder="Folio / referencia de pago al proveedor..."
                            className="w-full rounded-none border border-[#DDD6FE] bg-white px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9]"
                          />
                        </div>

                        <div className="sm:col-span-1 xl:col-span-7">
                          <input
                            type="text"
                            value={draft.notas_seguimiento_admin}
                            onChange={(e) =>
                              setDrafts((p) => ({
                                ...p,
                                [sol.idsolicitud]: {
                                  ...draft,
                                  notas_seguimiento_admin: e.target.value,
                                },
                              }))
                            }
                            placeholder="Notas internas de seguimiento (solo visibles para SuperAdmin)..."
                            className="w-full rounded-none border border-[#DDD6FE] bg-white px-3 py-2 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
