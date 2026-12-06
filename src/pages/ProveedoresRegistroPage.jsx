import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Portal from "../components/Portal.jsx";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Building2,
  Candy,
  CheckCircle2,
  DollarSign,
  GlassWater,
  Handshake,
  Hourglass,
  Lock,
  LogIn,
  LogOut,
  Music,
  Package,
  PartyPopper,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Waves,
  X,
} from "lucide-react";
import PasswordField from "../components/PasswordField.jsx";
import PanelMiProveedor from "../components/dashboard/PanelMiProveedor.jsx";
import {
  registerProveedorAuthRequest,
  loginProveedorAuthRequest,
  verifyProveedorAuthRequest,
  logoutProveedorAuthRequest,
} from "../api/proveedores.js";

const CATEGORIAS_DESTACADAS = [
  {
    icon: Waves,
    title: "Quintas, Jardines y Piscinas",
    desc: "Renta de espacios con alberca, terrazas, palapas y salones para fiestas privadas.",
    tabColor: "#1652F0",
  },
  {
    icon: Candy,
    title: "Mesas de Dulces y Postres",
    desc: "Paquetes de dulces, snacks, pastelería creativa y barras de postres por número de invitados.",
    tabColor: "#38BDF8",
  },
  {
    icon: GlassWater,
    title: "Utilería y Artículos de Fiesta",
    desc: "Vasos, platos, termos personalizados, decoración con globos, letreros neón y recuerdos.",
    tabColor: "#6D28D9",
  },
  {
    icon: Music,
    title: "Mobiliario, Banquetes y DJ",
    desc: "Sillas, mesas, carpas, inflables, taquizas, barra de bebidas, audio e iluminación.",
    tabColor: "#10B981",
  },
];

const PASOS_PROVEEDOR = [
  {
    num: "1",
    title: "Crea tu cuenta con correo y contraseña",
    desc: "Regístrate en segundos ingresando únicamente tu correo y creando tu contraseña para entrar a tu sesión de proveedor.",
    tabColor: "#1652F0",
  },
  {
    num: "2",
    title: "Completa tu perfil y sube tus paquetes",
    desc: "Ya dentro de tu sesión, elige Persona Física o Moral, completa los datos de tu negocio y registra tus paquetes con fotos y precios.",
    tabColor: "#6D28D9",
  },
  {
    num: "3",
    title: "Nosotros cerramos la venta por ti",
    desc: "Conectamos tus paquetes con anfitriones reales que ya están organizando su fiesta en nuestra plataforma y coordinamos contigo cada pedido.",
    tabColor: "#10B981",
  },
];

export default function ProveedoresRegistroPage() {
  // Sesión independiente de Proveedor (cookie `token_proveedor`)
  // No interfiere con la sesión de Organizador (`token`) abierta en otras pestañas.
  const [proveedorUser, setProveedorUser] = useState(null);
  const [checkingProveedorAuth, setCheckingProveedorAuth] = useState(true);

  // Estado del Dashboard lateral izquierdo de Proveedor
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboardTab, setDashboardTab] = useState("perfil");
  const [nuevoPaqueteTrigger, setNuevoPaqueteTrigger] = useState(0);
  const [sidebarInfo, setSidebarInfo] = useState({
    registrado: false,
    tieneSucursal: false,
    totalSucursales: 0,
    nombreComercial: "",
    estatusPerfil: "En revisión",
    tipoPersona: "fisica",
    totalPaquetes: 0,
    paquetesAcordados: 0,
    propuestasPendientes: 0,
    totalVentas: 0,
  });

  // Modal flotante exclusivo de Acceso / Registro de Proveedores
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState("login"); // "login" | "register"
  const [loginCorreo, setLoginCorreo] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginRemember, setLoginRemember] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginErrorMsg, setLoginErrorMsg] = useState("");

  // Registro inicial rápido: únicamente correo y creación de contraseña
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [correoCuenta, setCorreoCuenta] = useState("");
  const [passwordCuenta, setPasswordCuenta] = useState("");
  const [confirmPasswordCuenta, setConfirmPasswordCuenta] = useState("");

  const verificarSesionProveedor = useCallback(async () => {
    try {
      setCheckingProveedorAuth(true);
      const { data } = await verifyProveedorAuthRequest();
      if (data?.id && data?.tipoCuenta === "proveedor") {
        setProveedorUser(data);
      } else {
        setProveedorUser(null);
      }
    } catch {
      setProveedorUser(null);
    } finally {
      setCheckingProveedorAuth(false);
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    verificarSesionProveedor();
  }, [verificarSesionProveedor]);

  const abrirModalLoginProveedor = () => {
    setLoginErrorMsg("");
    setErrorMsg("");
    setAuthModalMode("login");
    setLoginModalOpen(true);
  };

  const abrirModalRegistroProveedor = () => {
    setLoginErrorMsg("");
    setErrorMsg("");
    setAuthModalMode("register");
    setLoginModalOpen(true);
  };

  const handleLoginProveedor = async (e) => {
    e.preventDefault();
    if (!loginCorreo.trim() || !loginPassword) {
      setLoginErrorMsg("Ingresa tu correo y contraseña de proveedor.");
      return;
    }

    try {
      setLoggingIn(true);
      setLoginErrorMsg("");
      const { data } = await loginProveedorAuthRequest({
        correoRegistro: loginCorreo.trim().toLowerCase(),
        password: loginPassword,
        remember: loginRemember,
      });
      setProveedorUser(data);
      setLoginModalOpen(false);
      setLoginPassword("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setLoginErrorMsg(
        err.response?.data?.message ||
          "No se pudo iniciar sesión en tu cuenta de proveedor."
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleCerrarSesionProveedor = async () => {
    try {
      await logoutProveedorAuthRequest();
    } catch {
      // Ignorar si ya expiró
    } finally {
      setProveedorUser(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCrearCuentaProveedor = async (e) => {
    e.preventDefault();
    if (!correoCuenta.trim()) {
      setErrorMsg("Ingresa tu correo electrónico para crear tu cuenta de proveedor.");
      return;
    }
    if (passwordCuenta.length < 8) {
      setErrorMsg("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (passwordCuenta !== confirmPasswordCuenta) {
      setErrorMsg("Las contraseñas no coinciden.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");

      const { data: authData } = await registerProveedorAuthRequest({
        correoRegistro: correoCuenta.trim().toLowerCase(),
        password: passwordCuenta,
        remember: true,
      });

      // Limpiar contraseñas y entrar directo al Dashboard en la pestaña "Perfil"
      // para que dentro de su sesión registre todos los demás datos de su negocio.
      setPasswordCuenta("");
      setConfirmPasswordCuenta("");
      setLoginModalOpen(false);
      setDashboardTab("perfil");
      setProveedorUser(authData);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          "No se pudo crear la cuenta de proveedor. Revisa tus datos e inténtalo de nuevo."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // ESTADO 1: VERIFICANDO COOKIE INDEPENDIENTE DE PROVEEDOR (`token_proveedor`)
  // =========================================================================
  if (checkingProveedorAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-6">
        <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 px-8 py-6 text-center shadow-[0_12px_32px_rgba(98,118,182,0.18)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl">
          <p className="inline-flex items-center gap-2.5 text-sm font-extrabold text-[#1652F0]">
            <Hourglass className="h-4 w-4 animate-pulse" />
            <span>Verificando sesión de proveedor...</span>
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ESTADO 2: PROVEEDOR AUTENTICADO — DASHBOARD CON PANEL IZQUIERDO EN `/proveedores`
  // =========================================================================
  if (proveedorUser) {
    return (
      <div className="font-wallet flex min-h-screen overflow-x-hidden bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] text-[#1B254B]">
        {/* Overlay oscuro en móviles/tablets cuando el panel izquierdo está abierto */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* PANEL IZQUIERDO (SIDEBAR) DEL DASHBOARD DE PROVEEDORES */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] flex-col justify-between overflow-hidden bg-[#1B254B] text-white shadow-xl transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:max-w-none lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex-1 overflow-y-auto pb-4">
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

            {/* Tarjeta superior con logo Recuérdalo y cuenta del proveedor */}
            <div className="mx-3.5 mt-2 mb-4 rounded-2xl bg-[#252A4A] p-3 sm:mx-4 sm:p-3.5 lg:mt-4">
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
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#10B981]/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#10B981]">
                      <span>Proveedor</span>
                    </span>
                  </div>
                  <p className="truncate text-[10px] text-[#94A3B8]">
                    {proveedorUser.correoRegistro}
                  </p>
                </div>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#10B981]" />
              </div>
            </div>

            {/* Navegación Principal del Proveedor */}
            <nav className="mt-2 space-y-1.5 px-4">
              <button
                type="button"
                onClick={() => {
                  setNuevoPaqueteTrigger((n) => n + 1);
                  setSidebarOpen(false);
                }}
                title={
                  sidebarInfo.registrado && sidebarInfo.tieneSucursal
                    ? "Agregar un nuevo paquete o servicio"
                    : "Bloqueado hasta completar tu perfil y registrar al menos 1 sucursal"
                }
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                  sidebarInfo.registrado && sidebarInfo.tieneSucursal
                    ? "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
                    : "text-[#94A3B8]/65 hover:bg-[#252A4A]/35"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Sparkles className="h-4 w-4 shrink-0 stroke-[2]" />
                  <span>Agregar Paquete</span>
                </span>
                {sidebarInfo.registrado && sidebarInfo.tieneSucursal ? (
                  <Plus className="h-3.5 w-3.5 shrink-0 stroke-[2.5] text-[#10B981]" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0 stroke-[2.2] text-amber-300" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDashboardTab("perfil");
                  setSidebarOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                  dashboardTab === "perfil"
                    ? "bg-[#252A4A] font-bold text-white shadow-inner"
                    : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Building2 className="h-4 w-4 shrink-0 stroke-[2]" />
                  <span>Perfil</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    !sidebarInfo.registrado
                      ? "bg-amber-400/25 text-amber-300"
                      : sidebarInfo.estatusPerfil === "Aprobado"
                      ? "bg-[#10B981]/25 text-[#10B981]"
                      : sidebarInfo.estatusPerfil === "Rechazado"
                      ? "bg-rose-500/25 text-rose-300"
                      : "bg-[#6C7EE1]/25 text-[#93C5FD]"
                  }`}
                >
                  {!sidebarInfo.registrado
                    ? "Completar"
                    : sidebarInfo.estatusPerfil === "Aprobado"
                    ? "Activo"
                    : sidebarInfo.estatusPerfil === "Rechazado"
                    ? "Revisar"
                    : "Revisión"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDashboardTab("paquetes");
                  setSidebarOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                  dashboardTab === "paquetes"
                    ? "bg-[#252A4A] font-bold text-white shadow-inner"
                    : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Package className="h-4 w-4 shrink-0 stroke-[2]" />
                  <span>Paquetes</span>
                </span>
                {sidebarInfo.propuestasPendientes > 0 ? (
                  <span className="rounded-full bg-amber-400/25 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                    {sidebarInfo.propuestasPendientes} %
                  </span>
                ) : (
                  <span className="rounded-full bg-[#6C7EE1]/25 px-2 py-0.5 text-[10px] font-bold text-[#93C5FD]">
                    {sidebarInfo.totalPaquetes}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDashboardTab("historial");
                  setSidebarOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-semibold transition ${
                  dashboardTab === "historial"
                    ? "bg-[#252A4A] font-bold text-white shadow-inner"
                    : "text-[#94A3B8] hover:bg-[#252A4A]/50 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <DollarSign className="h-4 w-4 shrink-0 stroke-[2]" />
                  <span>Historial de Ventas</span>
                </span>
                <span className="rounded-full bg-[#10B981]/25 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                  {sidebarInfo.totalVentas}
                </span>
              </button>
            </nav>

            {/* Tarjeta informativa del estado comercial en el panel izquierdo */}
            <div className="mx-4 mt-5 rounded-2xl border border-white/10 bg-[#252A4A]/80 p-3.5 text-xs">
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#93C5FD]">
                Resumen de Cuenta
              </span>
              <p className="mt-1 truncate font-bold text-white">
                {sidebarInfo.nombreComercial || "Completa tu Perfil"}
              </p>
              <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2.5 text-[11px] text-[#94A3B8]">
                <div className="flex items-center justify-between">
                  <span>Régimen:</span>
                  <strong className="text-white">
                    {!sidebarInfo.registrado
                      ? "Por definir"
                      : sidebarInfo.tipoPersona === "moral"
                      ? "Persona Moral"
                      : "Persona Física"}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span>Sucursales:</span>
                  <strong
                    className={
                      sidebarInfo.totalSucursales > 0
                        ? "text-[#10B981]"
                        : "text-amber-300"
                    }
                  >
                    {sidebarInfo.totalSucursales > 0
                      ? sidebarInfo.totalSucursales
                      : "0 (Requerida)"}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span>Publicados:</span>
                  <strong className="text-[#10B981]">
                    {sidebarInfo.paquetesAcordados} de {sidebarInfo.totalPaquetes}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Pie fijo del Sidebar: Botón Cerrar Sesión */}
          <div className="shrink-0 border-t border-white/10 bg-[#1B254B] p-4">
            <button
              type="button"
              onClick={handleCerrarSesionProveedor}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6]"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </aside>

        {/* ÁREA PRINCIPAL DERECHA DEL DASHBOARD DE PROVEEDORES */}
        <div className="flex min-w-0 flex-1 flex-col bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] text-[#1B254B]">
          <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
            <PanelMiProveedor
              activeTabProp={dashboardTab}
              onTabChange={setDashboardTab}
              triggerNuevoPaquete={nuevoPaqueteTrigger}
              onOpenMobileSidebar={() => setSidebarOpen(true)}
              onDataChanged={(data) => {
                const sucsArr = Array.isArray(data?.sucursales)
                  ? data.sucursales
                  : [];
                setSidebarInfo({
                  registrado: Boolean(data?.registrado),
                  tieneSucursal: Boolean(
                    data?.tieneSucursal || sucsArr.length > 0
                  ),
                  totalSucursales: sucsArr.length,
                  nombreComercial: data?.perfil?.nombre_comercial || "",
                  estatusPerfil: data?.perfil?.estatus_perfil || "En revisión",
                  tipoPersona:
                    data?.perfil?.tipo_persona === "moral" ? "moral" : "fisica",
                  totalPaquetes: Number(data?.metricas?.totalPaquetes) || 0,
                  paquetesAcordados:
                    Number(data?.metricas?.paquetesAcordados) || 0,
                  propuestasPendientes:
                    Number(data?.metricas?.propuestasPendientes) || 0,
                  totalVentas: Array.isArray(data?.ventasAsignadas)
                    ? data.ventasAsignadas.length
                    : 0,
                });
              }}
            />
          </main>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ESTADO 3: SIN SESIÓN DE PROVEEDOR — LANDING + REGISTRO SOLO CORREO/PASSWORD
  // =========================================================================
  return (
    <div className="min-h-screen overflow-x-hidden bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] text-[#1B254B]">
      {/* CABECERA Y HERO */}
      <div className="relative overflow-hidden">
        <header className="relative z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src="/isotipo-recuerdalo-badge-dark.svg?v=1"
              alt="Recuérdalo"
              className="h-10 w-10 shrink-0 rounded-2xl object-cover ring-1 ring-inset ring-white/20 shadow-[0_8px_20px_rgba(23,22,46,0.35)]"
            />
            <div className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-tight text-[#1B254B] sm:text-lg">
                Recuerdalo<span className="text-[#1652F0]">.com.mx</span>
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D28D9]">
                Red Oficial de Proveedores
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={abrirModalLoginProveedor}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-none border border-white/70 bg-white/70 px-4 py-2 text-xs font-semibold text-[#6D28D9] shadow-xs backdrop-blur-md transition hover:bg-[#F3E8FF]/60"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
              <span>Iniciar sesión Proveedor</span>
            </button>

            <button
              type="button"
              onClick={abrirModalRegistroProveedor}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] sm:px-5"
            >
              <span>Crear Cuenta</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </header>

        <div className="relative z-20 mx-auto max-w-5xl px-4 pt-4 pb-10 text-center sm:px-8 sm:pt-8 sm:pb-14">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white bg-white px-4 py-1.5 text-[11px] font-extrabold text-[#1652F0] shadow-[0_8px_20px_rgba(98,118,182,0.09)]">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
            <span>Convocatoria Abierta • Registro en 1 minuto</span>
          </div>

          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-[#1B254B] sm:text-5xl">
            ¿Ofreces servicios, espacios o artículos para fiestas y eventos?
            <span className="mt-1.5 block bg-gradient-to-r from-[#6D28D9] to-[#4338CA] bg-clip-text text-transparent">
              Conviértete en Proveedor Aliado de Recuerdalo.com.mx
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-xs font-medium leading-relaxed text-[#4E5A78] sm:text-base">
            Conecta tus paquetes de dulces, renta de quintas con piscina, vasos,
            utilería, mobiliario o banquetes con personas reales que ya están
            organizando su evento dentro de nuestra plataforma.
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <button
              type="button"
              onClick={abrirModalRegistroProveedor}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-6 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] sm:text-sm"
            >
              <Store className="h-4 w-4 shrink-0 text-white" />
              <span>Crear mi Cuenta de Proveedor</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={abrirModalLoginProveedor}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none border border-white/70 bg-white/70 px-5 py-3 text-xs font-semibold text-[#6D28D9] shadow-xs backdrop-blur-md transition hover:bg-[#F3E8FF]/60 sm:text-sm"
            >
              <LogIn className="h-4 w-4 shrink-0 text-[#6D28D9]" />
              <span>Ya soy Proveedor • Entrar a mi Panel</span>
            </button>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-[#4E5A78] sm:gap-5 sm:text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 shadow-2xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
              <span>Sin cuota de inscripción</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 shadow-2xs">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1652F0]" />
              <span>Comienza solo con tu correo y contraseña</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 px-3 py-1.5 shadow-2xs">
              <PartyPopper className="h-4 w-4 shrink-0 text-[#10B981]" />
              <Link to="/" className="hover:text-[#1652F0] hover:underline">
                ¿Organizas un evento? Ir a portal de anfitriones
              </Link>
            </span>
          </div>
        </div>
      </div>

      {/* GIROS PARTICIPANTES */}
      <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
          {CATEGORIAS_DESTACADAS.map((cat) => {
            const IconComp = cat.icon;
            return (
              <div
                key={cat.title}
                className="relative overflow-hidden rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-5 pr-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] transition-all duration-200 hover:-translate-y-0.5 hover:from-white/72 hover:via-white/58 hover:to-white/46"
              >
                <span
                  className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl"
                  style={{ backgroundColor: cat.tabColor }}
                />
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#1B254B]">
                    <IconComp className="h-5 w-5 stroke-[2]" />
                  </div>
                  <span
                    className="rounded-full bg-[#EEF3FF] px-2.5 py-1 text-[10px] font-extrabold"
                    style={{ color: cat.tabColor }}
                  >
                    Alta demanda
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-extrabold text-[#1B254B] sm:text-base">
                  {cat.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8F9BBA]">
                  {cat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CÓMO FUNCIONA EL ESQUEMA DE PROVEEDORES */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <div className="rounded-[30px] border-[7px] border-transparent bg-gradient-to-br from-white/55 via-white/40 to-[#EDE9FE]/50 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_14px_34px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.8] sm:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-[#1652F0] shadow-2xs">
              <Handshake className="h-3.5 w-3.5 shrink-0" />
              <span>MODELO CLARO Y JUSTO</span>
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold text-[#1B254B] sm:text-3xl">
              ¿Cómo trabajamos contigo?
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PASOS_PROVEEDOR.map((step) => (
              <div
                key={step.num}
                className="relative overflow-hidden rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-5 pr-6 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]"
              >
                <span
                  className="pointer-events-none absolute top-1/2 right-0 h-16 w-2.5 -translate-y-1/2 rounded-l-xl"
                  style={{ backgroundColor: step.tabColor }}
                />
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#EEF3FF] text-sm font-black text-[#1652F0]">
                  {step.num}
                </span>
                <h3 className="mt-4 text-sm font-extrabold text-[#1B254B] sm:text-base">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#8F9BBA]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-[26px] bg-gradient-to-r from-[#6D28D9] via-[#5B21B6] to-[#4338CA] p-5 text-center text-white shadow-[0_18px_40px_rgba(84,51,255,0.28)] sm:flex-row sm:p-6 sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/18 text-[#38BDF8]">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-white sm:text-base">
                  Crea tu cuenta hoy y sé de los primeros proveedores en tu ciudad
                </h4>
                <p className="mt-0.5 text-xs text-white/80">
                  Regístrate con tu correo y contraseña, y configura tu perfil y paquetes a tu ritmo dentro de tu panel.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={abrirModalRegistroProveedor}
              className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-none border border-white/80 bg-[#6D28D9] px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] sm:w-auto"
            >
              <BadgeCheck className="h-4 w-4 shrink-0" />
              <span>Crear mi Cuenta</span>
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MODAL FLOTANTE DE INICIO DE SESIÓN Y REGISTRO DE PROVEEDOR (`/proveedores`)
         ===================================================================== */}
      {loginModalOpen && (
        <Portal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B254B]/60 p-4 backdrop-blur-xs"
          onClick={() =>
            !loggingIn && !submitting && setLoginModalOpen(false)
          }
        >
          {authModalMode === "login" ? (
            <form
              onSubmit={handleLoginProveedor}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-none border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-6 text-[#1B254B] shadow-[0_24px_60px_rgba(98,118,182,0.38)] backdrop-blur-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/70 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF3FF] text-[#1652F0]">
                    <Store className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                      PORTAL DE PROVEEDORES
                    </span>
                    <h3 className="text-base font-extrabold text-[#1B254B] sm:text-lg">
                      Iniciar Sesión como Proveedor
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(false)}
                  className="rounded-xl p-1.5 text-[#8F9BBA] hover:bg-[#EEF3FF] hover:text-[#1B254B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-3 text-xs text-[#5E6B8A]">
                Ingresa las credenciales de tu cuenta de{" "}
                <strong>Proveedor</strong> para abrir tu panel aquí mismo en{" "}
                <strong>/proveedores</strong>.
              </p>

              <div className="mt-4 space-y-3.5 text-xs">
                <div>
                  <label className="mb-1.5 block font-bold text-[#1B254B]">
                    Correo electrónico de Proveedor *
                  </label>
                  <input
                    type="email"
                    required
                    value={loginCorreo}
                    onChange={(e) => setLoginCorreo(e.target.value)}
                    placeholder="negocio@correo.com"
                    className="w-full rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-[#1B254B] outline-none focus:border-[#1652F0] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-bold text-[#1B254B]">
                    Contraseña *
                  </label>
                  <PasswordField
                    name="loginPasswordProveedor"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Tu contraseña de proveedor"
                    required
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#5E6B8A]">
                  <input
                    type="checkbox"
                    checked={loginRemember}
                    onChange={(e) => setLoginRemember(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#1652F0]"
                  />
                  <span>Mantener sesión de proveedor activa</span>
                </label>

                {loginErrorMsg && (
                  <div className="flex items-start gap-2 rounded-2xl border border-rose-300 bg-rose-50 p-3 text-xs font-bold text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{loginErrorMsg}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:opacity-60 sm:text-sm"
                >
                  <LogIn className="h-4 w-4 shrink-0" />
                  <span>
                    {loggingIn
                      ? "Ingresando..."
                      : "Entrar a mi Panel de Proveedor"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginErrorMsg("");
                    setErrorMsg("");
                    setAuthModalMode("register");
                  }}
                  className="w-full cursor-pointer rounded-none border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 py-2 text-xs font-semibold text-[#6D28D9] transition hover:bg-[#F3E8FF]/60"
                >
                  ¿Aún no eres proveedor? Crear cuenta con correo y contraseña
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleCrearCuentaProveedor}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-none border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-6 text-[#1B254B] shadow-[0_24px_60px_rgba(98,118,182,0.38)] backdrop-blur-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/70 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FF] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Paso Inicial • Cuenta de Proveedor</span>
                  </span>
                  <h3 className="mt-2 text-lg font-extrabold text-[#1B254B] sm:text-xl">
                    Crea tu Cuenta de Proveedor
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(false)}
                  className="rounded-xl p-1.5 text-[#8F9BBA] hover:bg-[#EEF3FF] hover:text-[#1B254B]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-3 text-xs text-[#8F9BBA]">
                Comienza registrando únicamente tu correo y creando tu
                contraseña. Una vez dentro de tu sesión podrás completar los
                datos de tu negocio, régimen fiscal y paquetes.
              </p>

              <div className="mt-4 space-y-3.5 text-xs">
                <div>
                  <label className="mb-1.5 block font-bold text-[#1B254B]">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    required
                    value={correoCuenta}
                    onChange={(e) => setCorreoCuenta(e.target.value)}
                    placeholder="negocio@correo.com"
                    className="w-full rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none transition focus:border-[#6D28D9] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block font-bold text-[#1B254B]">
                      Crear contraseña (mín. 8 caracteres)
                    </label>
                    <PasswordField
                      name="passwordProveedor"
                      value={passwordCuenta}
                      onChange={(e) => setPasswordCuenta(e.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      required
                      minLength={8}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-bold text-[#1B254B]">
                      Confirmar contraseña
                    </label>
                    <PasswordField
                      name="confirmPasswordProveedor"
                      value={confirmPasswordCuenta}
                      onChange={(e) => setConfirmPasswordCuenta(e.target.value)}
                      placeholder="Repite tu contraseña"
                      required
                      minLength={8}
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-bold text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorMsg}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-2.5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-6 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#5B21B6] disabled:opacity-60 sm:text-sm"
                >
                  {submitting ? (
                    <>
                      <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
                      <span>Creando tu sesión de proveedor...</span>
                    </>
                  ) : (
                    <>
                      <BadgeCheck className="h-4 w-4 shrink-0 text-white" />
                      <span>Crear Cuenta y Entrar a mi Panel</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginErrorMsg("");
                    setErrorMsg("");
                    setAuthModalMode("login");
                  }}
                  className="w-full cursor-pointer rounded-none border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 py-2 text-xs font-semibold text-[#6D28D9] transition hover:bg-[#F3E8FF]/60"
                >
                  ¿Ya tienes cuenta de Proveedor? Inicia sesión aquí
                </button>
              </div>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#8F9BBA]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                <span>
                  Cuenta independiente para proveedores (puedes usar el mismo
                  correo que en tu cuenta de organizador).
                </span>
              </p>
            </form>
          )}
        </div>
        </Portal>
      )}
    </div>
  );
}
