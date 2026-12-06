import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  ClipboardList,
  Hourglass,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Store,
  Users,
  X,
} from "lucide-react";
import PasswordField from "../components/PasswordField.jsx";
import {
  cleanFeedbackMessage,
  inferFeedbackType,
} from "../utils/feedback.js";
import NotificationModal from "../components/NotificationModal.jsx";
import PanelAdminPedidosEventos from "../components/dashboard/PanelAdminPedidosEventos.jsx";
import AdminProveedoresModulo from "../components/dashboard/AdminProveedoresModulo.jsx";
import PanelAdminGlobal from "../components/dashboard/PanelAdminGlobal.jsx";
import WhatsAppInboxAdmin from "../components/dashboard/WhatsAppInboxAdmin.jsx";
import {
  loginAdminAuthRequest,
  verifyAdminAuthRequest,
  logoutAdminAuthRequest,
} from "../api/admin.js";
import { listarProveedoresAdminRequest } from "../api/proveedores.js";
import { getPlatformConfigAdminRequest } from "../api/eventos.js";
import { resumenWhatsAppRequest } from "../api/whatsapp.js";

export default function AdministracionRecPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [adminUser, setAdminUser] = useState(null);

  // Estado del formulario de acceso administrativo (sin registro público)
  const [correoLogin, setCorreoLogin] = useState("");
  const [passwordLogin, setPasswordLogin] = useState("");
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState("");

  // Navegación del Dashboard Admin (idéntico estilo visual a Proveedores)
  // "pedidos" | "proveedores" | "usuarios" | "sistema"
  const [activeTab, setActiveTab] = useState("pedidos");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const [sidebarStats, setSidebarStats] = useState({
    pedidosPendientes: 0,
    totalProveedores: 0,
    paquetesPorRevisar: 0,
    totalUsuarios: 0,
    totalAdmins: 1,
    metaConfigured: false,
    whatsappNoLeidos: 0,
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 4500);
  };

  const cargarResumenLateral = async () => {
    try {
      const [provRes, cfgRes] = await Promise.allSettled([
        listarProveedoresAdminRequest(),
        getPlatformConfigAdminRequest(),
      ]);

      const waRes = await resumenWhatsAppRequest().catch(() => null);

      setSidebarStats((prev) => {
        const next = { ...prev };
        if (waRes?.data) {
          next.whatsappNoLeidos = Number(waRes.data.totalNoLeidos) || 0;
        }
        if (provRes.status === "fulfilled") {
          const data = provRes.value?.data;
          const sols = Array.isArray(data?.solicitudes) ? data.solicitudes : [];
          next.pedidosPendientes = sols.filter(
            (s) =>
              s.estatus_solicitud === "Nueva" ||
              s.estatus_solicitud === "En seguimiento"
          ).length;
          next.totalProveedores = Number(data?.resumen?.totalProveedores) || 0;
          next.paquetesPorRevisar =
            Number(data?.resumen?.paquetesPorRevisar) || 0;
        }
        if (cfgRes.status === "fulfilled") {
          const data = cfgRes.value?.data;
          next.totalUsuarios = Array.isArray(data?.usuarios)
            ? data.usuarios.length
            : 0;
          next.totalAdmins = Array.isArray(data?.cuentasAdmin)
            ? data.cuentasAdmin.length
            : 1;
          next.metaConfigured = Boolean(data?.config?.configured);
        }
        return next;
      });
    } catch {
      // silencioso
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await verifyAdminAuthRequest();
        if (mounted && data?.id) {
          setAdminUser(data);
        }
      } catch {
        if (mounted) setAdminUser(null);
      } finally {
        if (mounted) setCheckingSession(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (adminUser) {
      cargarResumenLateral();
    }
  }, [adminUser]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    const emailClean = String(correoLogin || "").trim().toLowerCase();
    if (!emailClean || !passwordLogin) {
      setAuthError("Ingresa tu correo y contraseña de administrador.");
      return;
    }

    try {
      setSubmittingAuth(true);
      const { data } = await loginAdminAuthRequest({
        correoRegistro: emailClean,
        password: passwordLogin,
        remember: true,
      });
      setAdminUser(data);
      setPasswordLogin("");
    } catch (err) {
      setAuthError(
        err.response?.data?.message ||
          "No fue posible iniciar sesión administrativa. Verifica tus credenciales."
      );
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleCerrarSesionAdmin = async () => {
    try {
      await logoutAdminAuthRequest();
    } catch {
      // ignore
    }
    setAdminUser(null);
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-6">
        <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 px-8 py-6 text-center shadow-[0_12px_32px_rgba(98,118,182,0.18)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl">
          <p className="inline-flex items-center gap-2.5 text-sm font-extrabold text-[#1652F0]">
            <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
            <span>Verificando sesión de Administración Recuérdalo...</span>
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PANTALLA DE ACCESO EXCLUSIVO (CUANDO ENTRA DIRECTO A /Admin-Recuerdalo SIN SESIÓN)
  // =========================================================================
  if (!adminUser) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] px-4 py-8 text-[#1B254B]">
        <div className="mx-auto w-full max-w-5xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#5E6B8A] transition hover:text-[#1B254B]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver a Recuerdalo.com.mx</span>
          </Link>
        </div>

        <div className="mx-auto my-6 w-full max-w-md sm:my-8">
          <div className="relative overflow-hidden rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-5 pr-6 text-[#1B254B] shadow-[0_24px_60px_rgba(98,118,182,0.38)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl sm:p-8">
            <span className="pointer-events-none absolute top-1/2 right-0 h-20 w-2.5 -translate-y-1/2 rounded-l-xl bg-[#6D28D9]" />

            <div className="flex items-center gap-3 border-b border-white/70 pb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-[#EEF3FF] text-[#1652F0]">
                <ShieldCheck className="h-6 w-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                  PORTAL CENTRAL • RECUERDALO.COM.MX
                </span>
                <h1 className="text-lg font-extrabold text-[#1B254B] sm:text-xl">
                  Administración Recuérdalo
                </h1>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#5E6B8A]">
              Acceso exclusivo para cuentas administradoras autorizadas. Este
              portal no cuenta con registro público.
            </p>

            {authError && (
              <div className="mt-4 border-l-4 border-rose-500 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                ⚠️ {authError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4 text-xs">
              <div>
                <label className="mb-1.5 block font-bold text-[#1B254B]">
                  Correo Administrativo *
                </label>
                <input
                  type="email"
                  required
                  value={correoLogin}
                  onChange={(e) => setCorreoLogin(e.target.value)}
                  placeholder="admin@recuerdalo.com.mx"
                  className="w-full rounded-none border border-[#DDD6FE] bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-bold text-[#1B254B]">
                  Contraseña *
                </label>
                <PasswordField
                  value={passwordLogin}
                  onChange={(e) => setPasswordLogin(e.target.value)}
                  placeholder="••••••••"
                  inputClassName="w-full rounded-none border border-[#DDD6FE] bg-gradient-to-br from-white/55 via-white/42 to-white/32 py-2.5 pr-10 pl-3.5 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={submittingAuth}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-5 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:opacity-60"
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  {submittingAuth
                    ? "Verificando acceso..."
                    : "Ingresar al Panel de Administración"}
                </span>
              </button>
            </form>
          </div>
        </div>

        <div className="text-center text-[11px] text-[#94A3B8]">
          © {new Date().getFullYear()} Recuerdalo.com.mx • Panel Administrativo Independiente
        </div>
      </div>
    );
  }

  // =========================================================================
  // DASHBOARD DE ADMINISTRACIÓN ESTILO "PROVEEDORES" (100% SEPARADO DE ORGANIZADOR)
  // =========================================================================
  const TABS_ADMIN = [
    {
      id: "pedidos",
      label: `Pedidos Eventos (${sidebarStats.pedidosPendientes})`,
      mobileLabel: `Pedidos (${sidebarStats.pedidosPendientes})`,
      hasAlert: sidebarStats.pedidosPendientes > 0,
      inactiveBg: "#DCE5F2",
      zIndexBase: "z-10",
    },
    {
      id: "proveedores",
      label: `Proveedores y Combos (${sidebarStats.totalProveedores})`,
      mobileLabel: `Proveedores (${sidebarStats.totalProveedores})`,
      hasAlert: sidebarStats.paquetesPorRevisar > 0,
      inactiveBg: "#CBD7EB",
      zIndexBase: "z-[9]",
    },
    {
      id: "usuarios",
      label: `Admins y Usuarios (${sidebarStats.totalUsuarios})`,
      mobileLabel: `Usuarios (${sidebarStats.totalUsuarios})`,
      inactiveBg: "#C1CEE6",
      zIndexBase: "z-[8]",
    },
    {
      id: "sistema",
      label: "WhatsApp API y Álbumes",
      mobileLabel: "Sistema / API",
      inactiveBg: "#B6C5E0",
      zIndexBase: "z-[7]",
    },
    {
      id: "whatsapp",
      label: `WhatsApp Chat${
        sidebarStats.whatsappNoLeidos > 0
          ? ` (${sidebarStats.whatsappNoLeidos})`
          : ""
      }`,
      mobileLabel: `Chat${
        sidebarStats.whatsappNoLeidos > 0
          ? ` (${sidebarStats.whatsappNoLeidos})`
          : ""
      }`,
      hasAlert: sidebarStats.whatsappNoLeidos > 0,
      inactiveBg: "#AABAD8",
      zIndexBase: "z-[6]",
    },
  ];

  return (
    <div className="font-wallet flex min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] text-[#1B254B]">
      <NotificationModal
        open={Boolean(toastMsg)}
        type={inferFeedbackType(toastMsg)}
        message={cleanFeedbackMessage(toastMsg)}
        onClose={() => setToastMsg("")}
      />

      {/* Overlay móvil para el panel izquierdo */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* PANEL IZQUIERDO ESTILO PROVEEDORES (#1B254B) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] shrink-0 flex-col justify-between overflow-hidden bg-[#1B254B] text-white shadow-xl transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:max-w-none lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="min-h-0 flex-1 overflow-y-auto pb-4">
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

          {/* Tarjeta superior con logo Recuérdalo y etiqueta de sesión Administración */}
          <div className="mx-3.5 mt-2 mb-4 rounded-2xl bg-[#252A4A] p-3 sm:mx-4 sm:p-3.5 lg:mt-4">
            <div className="flex items-center gap-2.5">
              <Link to="/" className="shrink-0" title="Ir a Recuerdalo.com.mx">
                <img
                  src="/isotipo-recuerdalo-badge-dark.svg?v=1"
                  alt="Recuérdalo"
                  className="h-9 w-9 rounded-xl object-cover ring-1 ring-inset ring-white/20 shadow-[0_3px_10px_rgba(23,22,46,0.35)]"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <p className="truncate text-[11px] font-bold text-white sm:text-xs">
                    Recuerdalo.com.mx
                  </p>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                    <span>Administración</span>
                  </span>
                </div>
                <p className="truncate text-[10px] text-[#94A3B8]">
                  {adminUser.correoRegistro}
                </p>
              </div>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#10B981]" />
            </div>
          </div>

          {/* Menú Lateral Administrativo (Cero opciones de Organizador) */}
          <nav className="mt-2 space-y-1.5 px-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab("pedidos");
                setSidebarOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeTab === "pedidos"
                  ? "bg-[#252A4A] font-bold text-white shadow-inner"
                  : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <ClipboardList className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>Pedidos Eventos</span>
              </span>
              <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                {sidebarStats.pedidosPendientes}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("proveedores");
                setSidebarOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeTab === "proveedores"
                  ? "bg-[#252A4A] font-bold text-white shadow-inner"
                  : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Store className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>Proveedores</span>
              </span>
              <span className="rounded-full bg-[#6C7EE1]/25 px-2 py-0.5 text-[10px] font-bold text-[#93C5FD]">
                {sidebarStats.paquetesPorRevisar > 0
                  ? `${sidebarStats.paquetesPorRevisar} rev.`
                  : sidebarStats.totalProveedores}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("usuarios");
                setSidebarOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeTab === "usuarios"
                  ? "bg-[#252A4A] font-bold text-white shadow-inner"
                  : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Users className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>Admins y Usuarios</span>
              </span>
              <span className="rounded-full bg-[#10B981]/20 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                {sidebarStats.totalUsuarios}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("sistema");
                setSidebarOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeTab === "sistema"
                  ? "bg-[#252A4A] font-bold text-white shadow-inner"
                  : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Smartphone className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>WhatsApp y Álbumes</span>
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  sidebarStats.metaConfigured
                    ? "bg-[#10B981]/25 text-[#10B981]"
                    : "bg-amber-400/25 text-amber-300"
                }`}
              >
                {sidebarStats.metaConfigured ? "API OK" : "Config."}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("whatsapp");
                setSidebarOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                activeTab === "whatsapp"
                  ? "bg-[#252A4A] font-bold text-white shadow-inner"
                  : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <MessageCircle className="h-4 w-4 shrink-0 stroke-[2]" />
                <span>WhatsApp Chat</span>
              </span>
              <span className="rounded-full bg-[#25D366]/20 px-2 py-0.5 text-[10px] font-bold text-[#4ADE80]">
                {sidebarStats.whatsappNoLeidos}
              </span>
            </button>
          </nav>

          {/* Tarjeta resumen de sesión administrativa */}
          <div className="mx-4 mt-5 rounded-2xl border border-white/10 bg-[#252A4A]/80 p-3.5 text-xs">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#93C5FD]">
              Sesión Administrativa
            </span>
            <p className="mt-1 break-all font-bold text-white">
              {adminUser.correoRegistro}
            </p>
            <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2.5 text-[11px] text-[#94A3B8]">
              <div className="flex items-center justify-between">
                <span>Nivel:</span>
                <strong className="text-[#10B981]">Administrador</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Admins activos:</span>
                <strong className="text-white">{sidebarStats.totalAdmins}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Botón Inferior Rectangular Estilo Proveedores */}
        <div className="shrink-0 border-t border-white/10 bg-[#1B254B] p-4">
          <button
            type="button"
            onClick={handleCerrarSesionAdmin}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL DERECHA ESTILO PROVEEDORES */}
      <div className="flex min-w-0 flex-1 flex-col bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] text-[#1B254B]">
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="min-w-0 max-w-full space-y-5">
            {/* Cabecera Compacta Estilo Proveedores */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-start gap-2.5 sm:items-center sm:gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="mt-0.5 shrink-0 cursor-pointer rounded-xl border border-white/70 bg-white/70 p-2 text-[#1B254B] shadow-2xs backdrop-blur-md transition hover:text-[#1652F0] sm:mt-0 lg:hidden"
                  aria-label="Abrir menú lateral"
                >
                  <Menu className="h-4 w-4 stroke-[2.2]" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-base font-extrabold leading-snug tracking-tight text-[#1B254B] sm:text-xl xl:text-2xl">
                      Administración Central • Recuerdalo.com.mx
                    </h1>
                    <div className="inline-flex shrink-0 items-center gap-1.5 rounded-none border border-emerald-300 border-l-4 border-l-[#10B981] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-extrabold text-[#065F46] sm:px-3 sm:text-xs">
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      <span>Sesión Independiente Activa</span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#5E6B8A]">
                    Control integral de pedidos, proveedores aliados, cuentas
                    administradoras, usuarios y WhatsApp Cloud API.
                  </p>
                </div>
              </div>

              <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#1652F0] to-[#4338CA] text-white shadow-[0_10px_22px_rgba(84,51,255,0.28)] sm:flex">
                <ShieldCheck className="h-6 w-6" />
              </div>
            </div>

            {/* PESTAÑAS CURVAS TIPO CARPETA + CONTENEDOR BLANCO GENERAL */}
            <div className="min-w-0 max-w-full">
              <div className="flex flex-nowrap items-end gap-0">
                {TABS_ADMIN.map((tab, idx) => {
                  const isTabActive = activeTab === tab.id;
                  const fillHex = isTabActive ? "#D6E4FF" : tab.inactiveBg;
                  const isLastTab = idx === TABS_ADMIN.length - 1;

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
                        <span className="truncate md:hidden">
                          {tab.mobileLabel}
                        </span>
                        <span className="hidden truncate md:inline">
                          {tab.label}
                        </span>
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
                className={`relative min-w-0 max-w-full overflow-hidden rounded-b-[24px] border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-3.5 text-[#1B254B] shadow-[0_20px_50px_rgba(122,140,192,0.22)] sm:p-5 lg:p-7 xl:p-8 ${
                  activeTab === "pedidos"
                    ? "rounded-tl-none"
                    : "rounded-tl-[16px] sm:rounded-tl-[20px]"
                } ${
                  activeTab === "sistema"
                    ? "rounded-tr-none xl:rounded-tr-[24px]"
                    : "rounded-tr-[16px] sm:rounded-tr-[24px]"
                }`}
              >
                {/* Ondas y esferas de color azul/lavanda detrás del contenedor acrílico */}
                <div className="pointer-events-none absolute -top-16 left-12 h-64 w-80 rounded-full bg-[#60A5FA]/42 blur-3xl" />
                <div className="pointer-events-none absolute top-1/3 right-6 h-72 w-80 rounded-full bg-[#A855F7]/34 blur-3xl" />
                <div className="pointer-events-none absolute bottom-0 left-1/4 h-64 w-72 rounded-full bg-[#38BDF8]/36 blur-3xl" />
                <div className="relative z-10">
                {activeTab === "pedidos" && (
                  <PanelAdminPedidosEventos
                    onPendingCountChange={(cnt) =>
                      setSidebarStats((p) => ({ ...p, pedidosPendientes: cnt }))
                    }
                  />
                )}

                {activeTab === "proveedores" && (
                  <AdminProveedoresModulo
                    onNotify={(msg) => {
                      showToast(msg);
                      cargarResumenLateral();
                    }}
                  />
                )}

                {activeTab === "usuarios" && (
                  <PanelAdminGlobal
                    sectionMode="usuarios"
                    onStatsLoaded={({
                      totalUsuarios,
                      totalAdmins,
                      metaConfigured,
                    }) =>
                      setSidebarStats((p) => ({
                        ...p,
                        totalUsuarios,
                        totalAdmins,
                        metaConfigured,
                      }))
                    }
                  />
                )}

                {activeTab === "sistema" && (
                  <PanelAdminGlobal
                    sectionMode="sistema"
                    onStatsLoaded={({
                      totalUsuarios,
                      totalAdmins,
                      metaConfigured,
                    }) =>
                      setSidebarStats((p) => ({
                        ...p,
                        totalUsuarios,
                        totalAdmins,
                        metaConfigured,
                      }))
                    }
                  />
                )}

                {activeTab === "whatsapp" && (
                  <WhatsAppInboxAdmin
                    onUnreadChange={(cnt) =>
                      setSidebarStats((p) => ({ ...p, whatsappNoLeidos: cnt }))
                    }
                  />
                )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
