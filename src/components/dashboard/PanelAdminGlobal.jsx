import { useEffect, useRef, useState } from "react";
import {
  cleanFeedbackMessage,
  inferFeedbackType,
} from "../../utils/feedback.js";
import NotificationModal from "../NotificationModal.jsx";
import {
  BarChart3,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Crown,
  FileText,
  Hourglass,
  Inbox,
  Info,
  Lightbulb,
  Lock,
  MoveHorizontal,
  PartyPopper,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  getPlatformConfigAdminRequest,
  updatePlatformConfigAdminRequest,
  upsertCuentaAdminRequest,
  deleteCuentaAdminRequest,
  listarPlantillasPlatformAdminRequest,
  ejecutarVerificacionRecordatoriosAdminRequest,
  limpiarAlbumEventoAdminRequest,
  ejecutarAutolimpiezaAlbumesAdminRequest,
} from "../../api/eventos.js";
import PasswordField from "../PasswordField.jsx";
import AdminProveedoresModulo from "./AdminProveedoresModulo.jsx";
import { probarConexionWhatsAppRequest } from "../../api/whatsapp.js";

export default function PanelAdminGlobal({
  sectionMode = "all", // "all" | "usuarios" | "sistema"
  onStatsLoaded,
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAdminAcc, setSavingAdminAcc] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [runningCron, setRunningCron] = useState(false);
  const [runningAlbumCleanup, setRunningAlbumCleanup] = useState(false);
  const [cleaningEventId, setCleaningEventId] = useState(null);
  const [notice, setNotice] = useState("");
  const [templatesList, setTemplatesList] = useState([]);
  const [cuentasAdmin, setCuentasAdmin] = useState([]);
  const [usuariosList, setUsuariosList] = useState([]);
  const [albumesEventos, setAlbumesEventos] = useState([]);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userFilterType, setUserFilterType] = useState("all");
  const [userSortOrder, setUserSortOrder] = useState("newest");
  const [refreshingUsers, setRefreshingUsers] = useState(false);
  const [expandedUserEventsId, setExpandedUserEventsId] = useState(null);
  const tableScrollRef = useRef(null);

  const scrollUsersTable = (direction) => {
    if (!tableScrollRef.current) return;
    tableScrollRef.current.scrollBy({
      left: direction * 280,
      behavior: "smooth",
    });
  };

  const [form, setForm] = useState({
    configured: false,
    wabaId: "",
    phoneNumberId: "",
    accessToken: "",
    tokenMasked: "",
    templateName: "recordatorio_evento_recuerdalo",
    templateLang: "es_MX",
    mode: "template",
    cronHour: 10,
    adminEmails: [],
    photoQuality: "hd",
    albumRetentionDays: 30,
    webhookVerifyToken: "",
    appSecret: "",
    appSecretMasked: "",
    whatsappAdministracion: "",
  });

  const [webhookInfo, setWebhookInfo] = useState(null);
  const [testingConnection, setTestingConnection] = useState(false);

  const showToast = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4500);
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const { data } = await getPlatformConfigAdminRequest();
      if (data?.config) {
        setForm({
          configured: Boolean(data.config.configured),
          wabaId: data.config.wabaId || "",
          phoneNumberId: data.config.phoneNumberId || "",
          accessToken: "",
          tokenMasked: data.config.tokenMasked || "",
          templateName:
            data.config.templateName || "recordatorio_evento_recuerdalo",
          templateLang: data.config.templateLang || "es_MX",
          mode: data.config.mode || "template",
          cronHour: Number(data.config.cronHour ?? 10),
          adminEmails: Array.isArray(data.config.adminEmails)
            ? data.config.adminEmails
            : [],
          photoQuality: data.config.photoQuality || "hd",
          albumRetentionDays: Number(data.config.albumRetentionDays ?? 30) || 30,
          webhookVerifyToken: data.config.webhookVerifyToken || "",
          appSecret: "",
          appSecretMasked: data.config.appSecretMasked || "",
          whatsappAdministracion: data.config.whatsappAdministracion || "",
        });
        if (data?.webhookInfo) setWebhookInfo(data.webhookInfo);
      }
      if (Array.isArray(data?.cuentasAdmin)) {
        setCuentasAdmin(data.cuentasAdmin);
      }
      if (Array.isArray(data?.usuarios)) {
        setUsuariosList(data.usuarios);
      }
      if (Array.isArray(data?.albumesEventos)) {
        setAlbumesEventos(data.albumesEventos);
      }
      if (typeof onStatsLoaded === "function") {
        onStatsLoaded({
          totalUsuarios: Array.isArray(data?.usuarios)
            ? data.usuarios.length
            : 0,
          totalAdmins: Array.isArray(data?.cuentasAdmin)
            ? data.cuentasAdmin.length
            : 0,
          metaConfigured: Boolean(data?.config?.configured),
        });
      }
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "No se pudo cargar la configuración global de administradores."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleSaveConfig = async (customAdminEmails = null) => {
    try {
      setSaving(true);
      const emailsToSave = Array.isArray(customAdminEmails)
        ? customAdminEmails
        : form.adminEmails;

      const { data } = await updatePlatformConfigAdminRequest({
        wabaId: form.wabaId,
        phoneNumberId: form.phoneNumberId,
        accessToken: form.accessToken,
        templateName: form.templateName,
        templateLang: form.templateLang,
        mode: form.mode,
        cronHour: Number(form.cronHour ?? 10),
        adminEmails: emailsToSave,
        photoQuality: form.photoQuality,
        albumRetentionDays: Number(form.albumRetentionDays ?? 30) || 30,
        webhookVerifyToken: form.webhookVerifyToken,
        appSecret: form.appSecret,
        whatsappAdministracion: form.whatsappAdministracion,
      });

      if (data?.config) {
        setForm((prev) => ({
          ...prev,
          configured: Boolean(data.config.configured),
          wabaId: data.config.wabaId || "",
          phoneNumberId: data.config.phoneNumberId || "",
          accessToken: "",
          tokenMasked: data.config.tokenMasked || "",
          templateName:
            data.config.templateName || "recordatorio_evento_recuerdalo",
          templateLang: data.config.templateLang || "es_MX",
          mode: data.config.mode || "template",
          cronHour: Number(data.config.cronHour ?? 10),
          adminEmails: Array.isArray(data.config.adminEmails)
            ? data.config.adminEmails
            : [],
          photoQuality: data.config.photoQuality || "hd",
          albumRetentionDays: Number(data.config.albumRetentionDays ?? 30) || 30,
          webhookVerifyToken: data.config.webhookVerifyToken || "",
          appSecret: "",
          appSecretMasked: data.config.appSecretMasked || "",
          whatsappAdministracion: data.config.whatsappAdministracion || "",
        }));
        if (data?.webhookInfo) setWebhookInfo(data.webhookInfo);
        if (Array.isArray(data?.albumesEventos)) {
          setAlbumesEventos(data.albumesEventos);
        }
        setUsuariosList((prev) =>
          prev.map((u) => {
            const emailLower = String(u.correoregistro || "")
              .trim()
              .toLowerCase();
            return {
              ...u,
              isAdmin:
                u.isPrimarySuperAdmin ||
                (data.config.adminEmails || []).includes(emailLower),
            };
          })
        );
      }
      showToast(
        `✓ ${
          data?.message ||
          "Configuración global de Recuerdalo.com.mx guardada correctamente."
        }`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Error al guardar la configuración global."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleProbarConexionWa = async () => {
    try {
      setTestingConnection(true);
      const { data } = await probarConexionWhatsAppRequest();
      showToast(
        `✓ ${
          data?.message || "Conexión con Meta WhatsApp verificada."
        }${data?.displayPhoneNumber ? ` (${data.displayPhoneNumber})` : ""}`
      );
    } catch (err) {
      showToast(
        `⚠️ ${
          err.response?.data?.message ||
          "No se pudo verificar la conexión con Meta WhatsApp."
        }`
      );
    } finally {
      setTestingConnection(false);
    }
  };

  const handleListTemplates = async () => {
    const cleanWaba = String(form.wabaId || "").trim();
    if (!cleanWaba) return;
    try {
      setLoadingTemplates(true);
      showToast("⏳ Consultando plantillas autorizadas de tu WABA en Meta...");
      const { data } = await listarPlantillasPlatformAdminRequest({
        wabaId: cleanWaba,
        accessToken: form.accessToken,
      });
      const list = Array.isArray(data?.templates) ? data.templates : [];
      setTemplatesList(list);
      if (list.length === 0) {
        showToast("ℹ️ No se encontraron plantillas en esta cuenta WABA.");
      } else {
        showToast(
          `✓ Se encontraron ${list.length} plantilla(s) en tu cuenta comercial de Meta. Haz clic en cualquiera para seleccionarla.`
        );
      }
    } catch (err) {
      showToast(
        `⚠️ ${
          err.response?.data?.message ||
          "Error al consultar las plantillas del WABA ID en Meta"
        }`
      );
    } finally {
      setLoadingTemplates(false);
    }
  };

  const handleAddAdminByEmail = async (e) => {
    e.preventDefault();
    const emailLower = String(newAdminEmail || "").trim().toLowerCase();
    const passClean = String(newAdminPassword || "");
    if (!emailLower || !emailLower.includes("@")) {
      showToast("⚠️ Ingresa un correo electrónico válido.");
      return;
    }
    if (passClean.length < 8) {
      showToast("⚠️ Asigna una contraseña de al menos 8 caracteres para el administrador.");
      return;
    }
    try {
      setSavingAdminAcc(true);
      const { data } = await upsertCuentaAdminRequest({
        correo: emailLower,
        password: passClean,
      });
      setNewAdminEmail("");
      setNewAdminPassword("");
      showToast(`✓ ${data?.message || "Cuenta administradora guardada."}`);
      await fetchAdminData();
    } catch (err) {
      showToast(
        `⚠️ ${
          err.response?.data?.message ||
          "No se pudo guardar la cuenta administradora."
        }`
      );
    } finally {
      setSavingAdminAcc(false);
    }
  };

  const handleRevocarCuentaAdmin = async (correoRevocar) => {
    if (
      !window.confirm(
        `¿Revocar y eliminar el acceso de administrador para "${correoRevocar}"?`
      )
    ) {
      return;
    }
    try {
      setSavingAdminAcc(true);
      const { data } = await deleteCuentaAdminRequest(correoRevocar);
      showToast(`✓ ${data?.message || "Acceso administrativo revocado."}`);
      await fetchAdminData();
    } catch (err) {
      showToast(
        `⚠️ ${
          err.response?.data?.message ||
          "No se pudo revocar la cuenta administradora."
        }`
      );
    } finally {
      setSavingAdminAcc(false);
    }
  };

  const handleRunReminderCheckNow = async () => {
    try {
      setRunningCron(true);
      const { data } = await ejecutarVerificacionRecordatoriosAdminRequest();
      showToast(
        `✓ ${
          data?.message ||
          "Verificación de recordatorios automáticos ejecutada."
        }`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Error al ejecutar la verificación de recordatorios."
      );
    } finally {
      setRunningCron(false);
    }
  };

  const handleRunAlbumCleanupNow = async () => {
    try {
      setRunningAlbumCleanup(true);
      const { data } = await ejecutarAutolimpiezaAlbumesAdminRequest();
      if (Array.isArray(data?.albumesEventos)) {
        setAlbumesEventos(data.albumesEventos);
      }
      showToast(`✓ ${data?.message || "Autolimpieza de álbumes ejecutada."}`);
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "Error al ejecutar la autolimpieza de álbumes."
      );
    } finally {
      setRunningAlbumCleanup(false);
    }
  };

  const handleCleanEventAlbum = async (evAlbum) => {
    if (!evAlbum?.idevento) return;
    try {
      setCleaningEventId(evAlbum.idevento);
      const { data } = await limpiarAlbumEventoAdminRequest(evAlbum.idevento);
      if (Array.isArray(data?.albumesEventos)) {
        setAlbumesEventos(data.albumesEventos);
      }
      showToast(
        `🗑️ ${
          data?.message ||
          `Álbum del evento "${evAlbum.nombre}" limpiado exitosamente.`
        }`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "No se pudo limpiar el álbum de este evento."
      );
    } finally {
      setCleaningEventId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-8 text-center ring-1 ring-inset ring-white/50 backdrop-blur-2xl shadow-xs">
        <p className="inline-flex items-center justify-center gap-2 text-sm font-bold text-[#6C7EE1]">
          <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
          <span>Cargando configuración global de administradores...</span>
        </p>
      </div>
    );
  }

  const handleRefreshUsers = async () => {
    try {
      setRefreshingUsers(true);
      const { data } = await getPlatformConfigAdminRequest();
      if (Array.isArray(data?.cuentasAdmin)) {
        setCuentasAdmin(data.cuentasAdmin);
      }
      if (Array.isArray(data?.usuarios)) {
        setUsuariosList(data.usuarios);
      }
      if (Array.isArray(data?.albumesEventos)) {
        setAlbumesEventos(data.albumesEventos);
      }
      if (typeof onStatsLoaded === "function") {
        onStatsLoaded({
          totalUsuarios: Array.isArray(data?.usuarios)
            ? data.usuarios.length
            : 0,
          totalAdmins: Array.isArray(data?.cuentasAdmin)
            ? data.cuentasAdmin.length
            : 0,
          metaConfigured: Boolean(data?.config?.configured),
        });
      }
      showToast(
        `✓ Lista de usuarios actualizada (${
          Array.isArray(data?.usuarios) ? data.usuarios.length : usuariosList.length
        } registrados).`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "No se pudo actualizar la lista de usuarios registrados."
      );
    } finally {
      setRefreshingUsers(false);
    }
  };

  const nowMs = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  const isRegisteredWithinDays = (creadoEn, days = 7) => {
    if (!creadoEn) return false;
    const ts = new Date(creadoEn).getTime();
    if (Number.isNaN(ts)) return false;
    return nowMs - ts <= days * DAY_MS;
  };

  const isRegisteredToday = (creadoEn) => {
    if (!creadoEn) return false;
    const d = new Date(creadoEn);
    if (Number.isNaN(d.getTime())) return false;
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  };

  const formatFechaRegistro = (creadoEn) => {
    if (!creadoEn) return "Fecha no disponible";
    const d = new Date(creadoEn);
    if (Number.isNaN(d.getTime())) return String(creadoEn).slice(0, 16);
    const fecha = d.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const hora = d.toLocaleTimeString("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${fecha} • ${hora} hrs`;
  };

  const formatTiempoRelativo = (creadoEn) => {
    if (!creadoEn) return "";
    const ts = new Date(creadoEn).getTime();
    if (Number.isNaN(ts)) return "";
    const diffMs = Math.max(0, nowMs - ts);
    const mins = Math.floor(diffMs / 60000);
    if (mins < 2) return "Hace un momento";
    if (mins < 60) return `Hace ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Hace ${hours} h`;
    const days = Math.floor(hours / 24);
    if (days === 1) return "Ayer";
    if (days < 30) return `Hace ${days} días`;
    const months = Math.floor(days / 30);
    if (months === 1) return "Hace 1 mes";
    if (months < 12) return `Hace ${months} meses`;
    return `Hace +1 año`;
  };

  const recent7DaysCount = usuariosList.filter((u) =>
    isRegisteredWithinDays(u.creado_en, 7)
  ).length;
  const registeredTodayCount = usuariosList.filter((u) =>
    isRegisteredToday(u.creado_en)
  ).length;
  const usersWithEventsCount = usuariosList.filter(
    (u) => Number(u.total_eventos) > 0
  ).length;
  const usersWithoutEventsCount = usuariosList.filter(
    (u) => Number(u.total_eventos) === 0
  ).length;
  const adminUsersCount = usuariosList.filter(
    (u) => u.isAdmin || u.isPrimarySuperAdmin
  ).length;
  const totalPlatformEvents = usuariosList.reduce(
    (acc, u) => acc + (Number(u.total_eventos) || 0),
    0
  );
  const totalPlatformGuests = usuariosList.reduce(
    (acc, u) => acc + (Number(u.total_invitados) || 0),
    0
  );

  const filteredUsuarios = usuariosList
    .filter((u) => {
      if (userFilterType === "recent") {
        if (!isRegisteredWithinDays(u.creado_en, 7)) return false;
      } else if (userFilterType === "with_events") {
        if ((Number(u.total_eventos) || 0) === 0) return false;
      } else if (userFilterType === "without_events") {
        if ((Number(u.total_eventos) || 0) > 0) return false;
      } else if (userFilterType === "admins") {
        if (!u.isAdmin && !u.isPrimarySuperAdmin) return false;
      }

      const q = String(userSearchQuery || "").trim().toLowerCase();
      if (!q) return true;
      const emailMatch = String(u.correoregistro || "")
        .toLowerCase()
        .includes(q);
      const idMatch =
        String(u.idusuario).includes(q.replace(/^#/, "")) ||
        `#${u.idusuario}` === q;
      const eventMatch =
        Array.isArray(u.eventos_resumen) &&
        u.eventos_resumen.some((ev) =>
          String(ev?.nombre || "")
            .toLowerCase()
            .includes(q)
        );
      return emailMatch || idMatch || eventMatch;
    })
    .sort((a, b) => {
      if (userSortOrder === "oldest") {
        return Number(a.idusuario) - Number(b.idusuario);
      }
      if (userSortOrder === "most_events") {
        const diffEv =
          (Number(b.total_eventos) || 0) - (Number(a.total_eventos) || 0);
        if (diffEv !== 0) return diffEv;
      }
      return Number(b.idusuario) - Number(a.idusuario);
    });

  return (
    <div className="min-w-0 max-w-full space-y-5 sm:space-y-6">
      <NotificationModal
        open={Boolean(notice)}
        type={inferFeedbackType(notice)}
        message={cleanFeedbackMessage(notice)}
        onClose={() => setNotice("")}
      />

      {/* Encabezado Exclusivo de Administradores (solo cuando se muestra completo) */}
      {sectionMode === "all" && (
        <div className="min-w-0 max-w-full rounded-3xl border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-4 text-[#1B254B] shadow-[0_20px_50px_rgba(122,140,192,0.22)] sm:p-6 lg:p-7">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FF] px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#1652F0]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Zona Exclusiva • SuperAdmin</span>
              </span>
              <h2 className="mt-2 font-display text-lg font-extrabold uppercase tracking-wide text-[#1B254B] sm:text-2xl lg:text-3xl">
                Configuración Global de Recuerdalo.com.mx
              </h2>
              <p className="mt-1 text-xs text-[#5E6B8A]">
                Este apartado es invisible para los clientes. Todo lo que configures aquí aplica de forma centralizada para la plataforma.
              </p>
            </div>
            <div className="grid shrink-0 grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center">
              <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/70 bg-white/60 px-3.5 py-2 text-center text-xs font-extrabold text-[#2457C5] backdrop-blur-md sm:w-auto">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>{usuariosList.length} Usuario(s) Registrado(s)</span>
              </span>
              <span
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-center text-xs font-extrabold sm:w-auto ${
                  form.configured
                    ? "bg-emerald-500/20 text-[#10B981]"
                    : "bg-amber-500/20 text-amber-300"
                }`}
              >
                {form.configured ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>API Meta Global Activa</span>
                  </>
                ) : (
                  <>
                    <Settings className="h-3.5 w-3.5 shrink-0" />
                    <span>API Meta Pendiente</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Módulo 1: WhatsApp Business Cloud API (Meta) Global */}
      {(sectionMode === "all" || sectionMode === "sistema") && (
      <div className="min-w-0 max-w-full rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-xs ring-1 ring-inset ring-white/50 backdrop-blur-2xl sm:p-6">
        <div className="mb-4 flex flex-col justify-between gap-2 border-b border-white/70 pb-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#10B981]">
              MÓDULO 1 • CONEXIÓN CENTRAL META CLOUD API
            </span>
            <h3 className="flex items-start gap-2 font-display text-base font-bold uppercase tracking-wide text-[#1B254B] sm:items-center sm:text-xl lg:text-2xl">
              <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981] sm:mt-0" />
              <span>Credenciales Globales de WhatsApp Business API</span>
            </h3>
            <p className="text-xs text-[#8F9BBA]">
              Configura la cuenta oficial de Meta de Recuerdalo.com.mx para el disparo silencioso y automático de recordatorios en todos los eventos.
            </p>
          </div>
          {form.tokenMasked && (
            <span className="self-start rounded-xl border border-emerald-500/30 bg-emerald-50 px-3 py-1.5 font-mono text-xs font-bold text-[#10B981] sm:self-auto">
              Token activo: {form.tokenMasked}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-12">
          <div className="sm:col-span-1 xl:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Phone Number ID *
            </label>
            <input
              type="text"
              value={form.phoneNumberId}
              onChange={(e) =>
                setForm((p) => ({ ...p, phoneNumberId: e.target.value }))
              }
              placeholder="Ej. 109283746510293"
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-1 xl:col-span-8">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Token de Acceso Permanente (System User) *
            </label>
            <input
              type="password"
              value={form.accessToken}
              onChange={(e) =>
                setForm((p) => ({ ...p, accessToken: e.target.value }))
              }
              placeholder={
                form.tokenMasked
                  ? `Actual: ${form.tokenMasked} (deja vacío para conservar)`
                  : "EAAGm0PX4ZCps..."
              }
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-2 xl:col-span-12">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              WhatsApp de Administración (número sincronizado)
            </label>
            <input
              type="tel"
              value={form.whatsappAdministracion}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  whatsappAdministracion: e.target.value,
                }))
              }
              placeholder="Ej. +52 999 123 4567"
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
            />
            <p className="mt-1 text-[10px] text-[#5E6B8A]">
              Número que atiende los pedidos desde administración. Se usará como
              valor por defecto en el formulario de WhatsApp de la Central de
              Pedidos y del módulo de Proveedores.
            </p>
          </div>

          {/* Campo WABA ID con Tooltip y Botón Listar Plantillas */}
          <div className="group relative sm:col-span-2 xl:col-span-6">
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[#1B254B]">
              <span>WABA ID (Opcional)</span>
              <span
                title="No es necesario para enviar los mensajes si los campos de Phone Number ID, Token de Acceso Permanente, Nombre de la Plantilla e Idioma se conocen."
                className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-emerald-600/15 text-[10px] font-extrabold text-[#10B981]"
              >
                ?
              </span>
            </label>
            <div className="pointer-events-none invisible absolute bottom-full left-0 z-30 mb-1.5 w-72 max-w-[calc(100vw-3rem)] rounded-xl border border-[#10B981]/40 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-2.5 text-[11px] leading-snug text-[#1B254B] opacity-0 shadow-xl transition-all group-hover:visible group-hover:opacity-100">
              <span className="inline-flex items-center gap-1 font-bold text-[#10B981]">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>Sugerencia:</span>
              </span>{" "}
              No es necesario para enviar los mensajes si los campos de{" "}
              <strong>
                Phone Number ID, Token de Acceso Permanente, Nombre de la Plantilla e Idioma
              </strong>{" "}
              se conocen. Solo complétalo si deseas consultar y listar automáticamente las plantillas autorizadas de tu cuenta comercial.
            </div>
            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                value={form.wabaId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, wabaId: e.target.value }))
                }
                title="No es necesario para enviar los mensajes si los campos de Phone Number ID, Token de Acceso Permanente, Nombre de la Plantilla e Idioma se conocen."
                placeholder="Ej. 102938475610293"
                className="w-full min-w-0 flex-1 rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
              />
              <button
                type="button"
                disabled={!String(form.wabaId || "").trim() || loadingTemplates}
                onClick={handleListTemplates}
                title={
                  String(form.wabaId || "").trim()
                    ? "Consultar plantillas autorizadas de esta cuenta WABA"
                    : "Completa el campo WABA ID para habilitar la consulta de plantillas"
                }
                className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#10B981] bg-white px-4 py-2.5 text-center text-xs font-extrabold text-[#10B981] transition hover:bg-[#10B981] hover:text-white disabled:cursor-not-allowed disabled:border-white/70 disabled:bg-gray-100 disabled:text-gray-400 sm:w-auto"
              >
                {loadingTemplates ? (
                  <>
                    <Hourglass className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                    <span>Consultando...</span>
                  </>
                ) : (
                  <>
                    <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                    <span>Listar Plantillas</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="sm:col-span-2 xl:col-span-6">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Nombre de Plantilla Meta
            </label>
            <input
              type="text"
              value={form.templateName}
              onChange={(e) =>
                setForm((p) => ({ ...p, templateName: e.target.value }))
              }
              placeholder="recordatorio_evento_recuerdalo"
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-1 xl:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Idioma
            </label>
            <input
              type="text"
              value={form.templateLang}
              onChange={(e) =>
                setForm((p) => ({ ...p, templateLang: e.target.value }))
              }
              placeholder="es_MX"
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-1 xl:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Modo Envío
            </label>
            <select
              value={form.mode}
              onChange={(e) =>
                setForm((p) => ({ ...p, mode: e.target.value }))
              }
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2.5 text-xs font-semibold text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
            >
              <option value="template">Plantilla</option>
              <option value="text">Texto (24h)</option>
            </select>
          </div>

          <div className="sm:col-span-2 xl:col-span-4">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Hora Disparo Diario (CDMX)
            </label>
            <select
              value={form.cronHour}
              onChange={(e) =>
                setForm((p) => ({ ...p, cronHour: Number(e.target.value) }))
              }
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2.5 text-xs font-semibold text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, "0")}:00 hrs
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Webhook e Inbox de WhatsApp */}
        <div className="mt-4 rounded-2xl border border-[#10B981]/30 bg-emerald-50/40 p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#10B981]">
              <Inbox className="h-3.5 w-3.5 shrink-0" />
              <span>Webhook del Inbox de WhatsApp</span>
            </span>
            <button
              type="button"
              disabled={testingConnection}
              onClick={handleProbarConexionWa}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#10B981]/50 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#10B981] transition hover:bg-[#10B981] hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${
                  testingConnection ? "animate-spin" : ""
                }`}
              />
              <span>Probar conexión</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1B254B]">
                Webhook Verify Token
              </label>
              <input
                type="text"
                value={form.webhookVerifyToken}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    webhookVerifyToken: e.target.value,
                  }))
                }
                placeholder="Token secreto que tú defines"
                className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
              />
              <p className="mt-1 text-[10px] font-medium text-[#5E6B8A]">
                Pégalo también en Meta → WhatsApp → Configuration → Verify
                token.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1B254B]">
                App Secret (firma X-Hub-Signature-256)
              </label>
              <input
                type="password"
                value={form.appSecret}
                onChange={(e) =>
                  setForm((p) => ({ ...p, appSecret: e.target.value }))
                }
                placeholder={
                  form.appSecretMasked
                    ? `Actual: ${form.appSecretMasked} (deja vacío para conservar)`
                    : "App Secret de tu app de Meta"
                }
                className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#10B981] focus:bg-white"
              />
              <p className="mt-1 text-[10px] font-medium text-[#5E6B8A]">
                Si se define, se valida la firma de cada webhook entrante.
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-[#1B254B]">
                URL del Webhook (para pegar en Meta)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  readOnly
                  value={
                    webhookInfo?.webhookUrl ||
                    "/apiproyectoeventos/whatsapp/webhook"
                  }
                  className="w-full min-w-0 flex-1 rounded-xl border border-white/70 bg-white px-3.5 py-2.5 font-mono text-[11px] text-[#1B254B] outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const url =
                      webhookInfo?.webhookUrl ||
                      "/apiproyectoeventos/whatsapp/webhook";
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard
                        .writeText(url)
                        .then(() => showToast("✓ URL del webhook copiada."))
                        .catch(() => showToast("No se pudo copiar la URL."));
                    } else {
                      showToast("Copia manualmente la URL del webhook.");
                    }
                  }}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-600"
                >
                  <Copy className="h-3.5 w-3.5 shrink-0" />
                  <span>Copiar</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                form.configured
                  ? "bg-[#DDF7EC] text-[#17875D]"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <Check className="h-3 w-3" />
              Credenciales Meta
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                String(form.webhookVerifyToken || "").trim()
                  ? "bg-[#DDF7EC] text-[#17875D]"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <Check className="h-3 w-3" />
              Verify Token
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                form.appSecretMasked || String(form.appSecret || "").trim()
                  ? "bg-[#DDF7EC] text-[#17875D]"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <Check className="h-3 w-3" />
              App Secret
            </span>
          </div>

          <p className="mt-2 text-[10px] font-medium leading-relaxed text-[#5E6B8A]">
            <strong>Pasos externos en Meta:</strong> crear App + WABA, agregar
            un número real dedicado, generar token permanente, definir el Verify
            Token, guardar la URL del webhook y suscribir el campo{" "}
            <code className="rounded bg-white px-1">messages</code>; además,
            completar la verificación de negocio, el App Review del permiso{" "}
            <code className="rounded bg-white px-1">
              whatsapp_business_messaging
            </code>{" "}
            y el método de pago. En modo desarrollo solo se puede escribir a
            números de prueba.
          </p>
        </div>

        {templatesList.length > 0 && (
          <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-50/40 p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#10B981]">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Plantillas Encontradas en tu WABA ({templatesList.length}) — Haz clic para usar:
                </span>
              </span>
              <button
                type="button"
                onClick={() => setTemplatesList([])}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#8F9BBA] hover:text-[#1B254B]"
              >
                <X className="h-3.5 w-3.5 shrink-0" />
                <span>Cerrar lista</span>
              </button>
            </div>
            <div className="grid max-h-52 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
              {templatesList.map((tpl, idx) => {
                const isSelected =
                  form.templateName === tpl.name &&
                  form.templateLang === tpl.language;
                return (
                  <div
                    key={`${tpl.name}-${tpl.language}-${idx}`}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        templateName: tpl.name,
                        templateLang: tpl.language,
                      }))
                    }
                    className={`cursor-pointer rounded-xl border p-2.5 text-xs transition ${
                      isSelected
                        ? "border-[#10B981] bg-white ring-2 ring-[#10B981]/25"
                        : "border-white/70 bg-white/80 hover:border-emerald-400 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-mono text-xs font-bold text-[#1B254B]">
                        {tpl.name}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                          tpl.status === "APPROVED"
                            ? "bg-emerald-500/15 text-[#10B981]"
                            : "bg-amber-500/15 text-[#D97706]"
                        }`}
                      >
                        {tpl.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] font-semibold text-[#6C7EE1]">
                      Idioma: {tpl.language} • {tpl.category}
                    </p>
                    {tpl.bodyText && (
                      <p className="mt-1 line-clamp-2 text-[10px] text-[#5E6B8A]">
                        {tpl.bodyText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col items-stretch justify-between gap-3 border-t border-white/70 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
          <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#5E6B8A]">
            <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              Tip: Para pruebas rápidas puedes usar la plantilla preaprobada{" "}
              <code className="rounded bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-1.5 py-0.5 font-mono font-bold text-[#10B981]">
                hello_world
              </code>{" "}
              con idioma{" "}
              <code className="rounded bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-1.5 py-0.5 font-mono font-bold text-[#10B981]">
                en_US
              </code>
              .
            </span>
          </p>
          <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={runningCron}
              onClick={handleRunReminderCheckNow}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-center text-xs font-bold text-[#D97706] transition hover:bg-amber-500/20 disabled:opacity-50 sm:w-auto"
            >
              {runningCron ? (
                <>
                  <Hourglass className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                  <span>Verificando...</span>
                </>
              ) : (
                <>
                  <Zap className="h-3.5 w-3.5 shrink-0" />
                  <span>Ejecutar Ciclo Automático Ahora</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveConfig()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-5 py-2.5 text-center text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50 sm:w-auto"
            >
              {saving ? (
                <>
                  <Hourglass className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5 shrink-0" />
                  <span>Guardar Configuración Global</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Módulo 2: Cuentas Administradoras Independientes de Recuerdalo.com.mx */}
      {(sectionMode === "all" || sectionMode === "usuarios") && (
      <div className="min-w-0 max-w-full rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-xs ring-1 ring-inset ring-white/50 backdrop-blur-2xl sm:p-6">
        <div className="mb-4 border-b border-white/70 pb-4">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#1652F0]">
            CONTROL DE ACCESO ADMINISTRATIVO • /ADMIN-RECUERDALO
          </span>
          <h3 className="mt-0.5 flex items-start gap-2 text-base font-extrabold text-[#1B254B] sm:items-center sm:text-xl">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#6D28D9] sm:mt-0" />
            <span>Cuentas Administradoras de Recuerdalo.com.mx</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#5E6B8A]">
            El panel de administración no tiene registro público. Da de alta aquí
            nuevos administradores asignándoles su correo y contraseña de acceso,
            o actualiza la contraseña de una cuenta existente.
          </p>

          <form
            onSubmit={handleAddAdminByEmail}
            className="mt-4 grid grid-cols-1 gap-3 rounded-none border border-[#DDD6FE] bg-[#EDE9FE]/70 p-3.5 sm:p-4 md:grid-cols-2 xl:grid-cols-12 xl:items-end"
          >
            <div className="md:col-span-1 xl:col-span-5">
              <label className="mb-1 block text-xs font-bold text-[#1B254B]">
                Correo del Administrador *
              </label>
              <input
                type="email"
                required
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="admin@recuerdalo.com.mx"
                className="w-full rounded-none border border-[#DDD6FE] bg-white px-3.5 py-2.5 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div className="md:col-span-1 xl:col-span-4">
              <label className="mb-1 block text-xs font-bold text-[#1B254B]">
                Contraseña de Acceso (mín. 8 caracteres) *
              </label>
              <PasswordField
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Asignar contraseña..."
                inputClassName="w-full rounded-none border border-[#DDD6FE] bg-white py-2.5 pr-10 pl-3.5 text-xs text-[#1B254B] outline-none focus:border-[#6D28D9]"
              />
            </div>

            <div className="md:col-span-2 xl:col-span-3">
              <button
                type="submit"
                disabled={savingAdminAcc}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2.5 text-center text-xs font-semibold text-white transition hover:bg-[#5B21B6] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {savingAdminAcc ? "Guardando..." : "Guardar Cuenta Admin"}
                </span>
              </button>
            </div>
          </form>
        </div>

        <div className="space-y-2.5">
          {cuentasAdmin.length === 0 ? (
            <p className="rounded-none bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 text-center text-xs text-[#5E6B8A]">
              Cargando cuentas administradoras...
            </p>
          ) : (
            cuentasAdmin.map((adm) => (
              <div
                key={adm.correo}
                className="relative flex flex-col items-stretch justify-between gap-3 rounded-none border border-[#DDD6FE] bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 pr-5 text-xs md:flex-row md:items-center"
              >
                <span
                  className={`pointer-events-none absolute top-1/2 right-0 h-12 w-2 -translate-y-1/2 rounded-l-xl ${
                    adm.isPrimarySuperAdmin ? "bg-[#10B981]" : "bg-[#1652F0]"
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all font-extrabold text-[#1B254B]">
                      {adm.correo}
                    </span>
                    {adm.isPrimarySuperAdmin ? (
                      <span className="inline-flex items-center gap-1 bg-[#1B254B] px-2.5 py-0.5 text-[10px] font-extrabold text-[#10B981]">
                        <Crown className="h-3 w-3 shrink-0" />
                        <span>SuperAdmin Principal</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-[#EEF3FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1652F0]">
                        <ShieldCheck className="h-3 w-3 shrink-0" />
                        <span>Administrador</span>
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 text-[10px] font-extrabold ${
                        adm.tienePassword
                          ? "bg-[#DDF7EC] text-[#17875D]"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {adm.tienePassword
                        ? "✓ Contraseña Activa"
                        : "⚠️ Asignar Contraseña"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5E6B8A]">
                    {adm.creado_en
                      ? `Cuenta activa desde: ${formatFechaRegistro(adm.creado_en)}`
                      : "Asigna una contraseña arriba para habilitar su acceso directo en /Admin-Recuerdalo"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewAdminEmail(adm.correo);
                      showToast(
                        `ℹ️ Escribe la nueva contraseña para ${adm.correo} y haz clic en «Guardar Cuenta Admin».`
                      );
                    }}
                    className="w-full cursor-pointer rounded-none border border-[#6D28D9] bg-white px-3.5 py-2 text-center text-[11px] font-semibold text-[#6D28D9] transition hover:bg-[#F3E8FF]/60 sm:w-auto"
                  >
                    Cambiar Contraseña
                  </button>

                  {!adm.isPrimarySuperAdmin && (
                    <button
                      type="button"
                      disabled={savingAdminAcc}
                      onClick={() => handleRevocarCuentaAdmin(adm.correo)}
                      className="w-full cursor-pointer rounded-none border border-rose-300 bg-rose-50 px-3.5 py-2 text-center text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 sm:w-auto"
                    >
                      Revocar Acceso
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      )}

      {/* Módulo 3: Zona / Monitor de Organizadores Registrados en Recuerdalo.com.mx */}
      {(sectionMode === "all" || sectionMode === "usuarios") && (
      <div className="min-w-0 max-w-full rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-xs ring-1 ring-inset ring-white/50 backdrop-blur-2xl sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 border-b border-white/70 pb-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#6C7EE1]">
              MÓDULO 3 • MONITOR DE REGISTROS DE PLATAFORMA
            </span>
            <h3 className="flex items-start gap-2 font-display text-base font-bold uppercase tracking-wide text-[#1B254B] sm:items-center sm:text-xl lg:text-2xl">
              <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#6C7EE1] sm:mt-0" />
              <span>Usuarios Registrados en Recuerdalo.com.mx</span>
            </h3>
            <p className="text-xs text-[#8F9BBA]">
              Supervisa en tiempo real cada cuenta que se va registrando en la plataforma, su fecha exacta de alta, eventos creados y actividad.
            </p>
          </div>

          <button
            type="button"
            disabled={refreshingUsers}
            onClick={handleRefreshUsers}
            className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#6C7EE1] bg-[#EEF3FF]/60 px-4 py-2.5 text-center text-xs font-extrabold text-[#6C7EE1] transition hover:bg-[#6C7EE1] hover:text-white disabled:opacity-50 sm:w-auto"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${
                refreshingUsers ? "animate-spin" : ""
              }`}
            />
            <span>
              {refreshingUsers ? "Actualizando..." : "Actualizar Registros"}
            </span>
          </button>
        </div>

        {/* Tarjetas KPI de Usuarios Registrados */}
        <div className="mb-5 grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-2 xl:grid-cols-4 sm:gap-3">
          <div className="min-w-0 rounded-2xl border border-white/70 bg-gradient-to-br from-[#F4F7FE] to-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] font-extrabold uppercase tracking-wider text-[#6C7EE1]">
                Total Registrados
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#6C7EE1]/12 px-2 py-0.5 text-[10px] font-extrabold text-[#6C7EE1]">
                <Users className="h-3 w-3 shrink-0" />
                <span>Directorio</span>
              </span>
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold text-[#1B254B]">
              {usuariosList.length}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8F9BBA]">
              Cuentas creadas en Recuerdalo.com.mx
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-50/50 to-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] font-extrabold uppercase tracking-wider text-[#10B981]">
                Nuevos (Últimos 7 Días)
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-[#10B981]">
                <Zap className="h-3 w-3 shrink-0" />
                <span>Hoy: {registeredTodayCount}</span>
              </span>
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold text-[#10B981]">
              +{recent7DaysCount}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8F9BBA]">
              Usuarios registrados recientemente
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-white/70 bg-gradient-to-br from-[#F4F7FE] to-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] font-extrabold uppercase tracking-wider text-[#1B254B]">
                Usuarios con Eventos
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700">
                <PartyPopper className="h-3 w-3 shrink-0" />
                <span>{totalPlatformEvents} evento(s)</span>
              </span>
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold text-[#1B254B]">
              {usersWithEventsCount}{" "}
              <span className="text-xs font-bold text-[#8F9BBA]">
                / {usuariosList.length}
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#8F9BBA]">
              {usersWithoutEventsCount} cuenta(s) aún sin eventos
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-white/70 bg-gradient-to-br from-[#F4F7FE] to-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] font-extrabold uppercase tracking-wider text-[#6C7EE1]">
                Invitados en Plataforma
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1B254B]/10 px-2 py-0.5 text-[10px] font-extrabold text-[#1B254B]">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                <span>{adminUsersCount} Admin(s)</span>
              </span>
            </div>
            <p className="mt-1.5 font-display text-2xl font-extrabold text-[#1B254B]">
              {totalPlatformGuests}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8F9BBA]">
              Invitados acumulados en todos los eventos
            </p>
          </div>
        </div>

        {/* Barra de Búsqueda, Filtros y Ordenamiento */}
        <div className="mb-4 flex min-w-0 flex-col gap-3 rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3">
          <div className="flex min-w-0 flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8F9BBA]" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Buscar por correo electrónico, #ID de usuario o nombre de evento..."
                className="w-full rounded-xl border border-white/70 bg-white py-2.5 pr-8 pl-9 text-xs text-[#1B254B] outline-none focus:border-[#6C7EE1]"
              />
              {userSearchQuery && (
                <button
                  type="button"
                  onClick={() => setUserSearchQuery("")}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg px-2 py-0.5 text-xs font-bold text-[#8F9BBA] hover:text-[#1B254B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
              <label className="shrink-0 text-[11px] font-bold text-[#5E6B8A]">
                Ordenar:
              </label>
              <select
                value={userSortOrder}
                onChange={(e) => setUserSortOrder(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-white/70 bg-white px-3 py-2 text-xs font-bold text-[#1B254B] outline-none focus:border-[#6C7EE1] sm:w-auto"
              >
                <option value="newest">
                  Más recientes primero (Últimos registros)
                </option>
                <option value="oldest">
                  Más antiguos primero (Primeros registros)
                </option>
                <option value="most_events">
                  Mayor cantidad de eventos creados
                </option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              {
                id: "all",
                label: `Todos (${usuariosList.length})`,
                Icon: null,
              },
              {
                id: "recent",
                label: `Nuevos 7 días (${recent7DaysCount})`,
                Icon: Sparkles,
              },
              {
                id: "with_events",
                label: `Con Eventos (${usersWithEventsCount})`,
                Icon: PartyPopper,
              },
              {
                id: "without_events",
                label: `Sin Eventos (${usersWithoutEventsCount})`,
                Icon: Inbox,
              },
              {
                id: "admins",
                label: `Administradores (${adminUsersCount})`,
                Icon: ShieldCheck,
              },
            ].map((tab) => {
              const active = userFilterType === tab.id;
              const TabIcon = tab.Icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setUserFilterType(tab.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-extrabold transition ${
                    active
                      ? "bg-[#6D28D9] text-white shadow-xs"
                      : "border border-white/70 bg-white text-[#5E6B8A] hover:border-[#6C7EE1] hover:text-[#1B254B]"
                  }`}
                >
                  {TabIcon && <TabIcon className="h-3.5 w-3.5 shrink-0" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tabla de Usuarios Registrados con Scroll Horizontal y Vertical */}
        {filteredUsuarios.length === 0 ? (
          <div className="rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-6 text-center">
            <p className="text-xs font-bold text-[#5E6B8A]">
              No se encontraron usuarios registrados con el filtro o búsqueda actual.
            </p>
          </div>
        ) : (
          <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl shadow-2xs">
            {/* Barra superior de ayuda y botones de desplazamiento horizontal */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5E6B8A]">
                <MoveHorizontal className="h-3.5 w-3.5 shrink-0 text-[#6C7EE1]" />
                <span>
                  Desliza horizontalmente la tabla para explorar todas las columnas ({filteredUsuarios.length} registro{filteredUsuarios.length === 1 ? "" : "s"})
                </span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollUsersTable(-1)}
                  title="Desplazar tabla hacia la izquierda"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/70 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1B254B] shadow-2xs transition hover:border-[#6C7EE1] hover:text-[#6C7EE1]"
                >
                  <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
                  <span>Izq.</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollUsersTable(1)}
                  title="Desplazar tabla hacia la derecha"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/70 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#1B254B] shadow-2xs transition hover:border-[#6C7EE1] hover:text-[#6C7EE1]"
                >
                  <span>Der.</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>

            <div
              ref={tableScrollRef}
              className="admin-table-scroll max-h-[520px] w-full max-w-full overflow-x-auto overflow-y-auto"
            >
              <table className="w-max min-w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-white/70 bg-[#EEF3FF] text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                  <tr>
                    <th className="px-3.5 py-3 whitespace-nowrap">ID</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">
                      Usuario / Correo Electrónico
                    </th>
                    <th className="px-3.5 py-3 whitespace-nowrap">Rol</th>
                    <th className="px-3.5 py-3 whitespace-nowrap">
                      Fecha de Alta
                    </th>
                    <th className="px-3.5 py-3 whitespace-nowrap">
                      Actividad
                    </th>
                    <th className="px-3.5 py-3 whitespace-nowrap">
                      Eventos Creados
                    </th>
                    <th className="px-3.5 py-3 text-right whitespace-nowrap">
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECF8]">
                  {filteredUsuarios.map((u) => {
                    const isRecent = isRegisteredWithinDays(u.creado_en, 7);
                    const isToday = isRegisteredToday(u.creado_en);
                    const relativeTime = formatTiempoRelativo(u.creado_en);
                    const initial = String(u.correoregistro || "U")
                      .trim()
                      .charAt(0)
                      .toUpperCase();
                    const eventosResumen = Array.isArray(u.eventos_resumen)
                      ? u.eventos_resumen
                      : [];
                    const isExpanded = expandedUserEventsId === u.idusuario;
                    const visibleEvents = isExpanded
                      ? eventosResumen
                      : eventosResumen.slice(0, 3);

                    return (
                      <tr
                        key={`reg-${u.idusuario}`}
                        className={`align-middle transition hover:bg-[#EEF3FF]/45 ${
                          isToday
                            ? "bg-emerald-50/35"
                            : isRecent
                            ? "bg-gradient-to-br from-white/55 via-white/42 to-white/32/80"
                            : "bg-white"
                        }`}
                      >
                        {/* Columna 1: ID */}
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-lg bg-[#1B254B]/10 px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#1B254B]">
                            ID #{u.idusuario}
                          </span>
                        </td>

                        {/* Columna 2: Usuario / Correo */}
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-xs font-extrabold text-white shadow-2xs ${
                                u.isPrimarySuperAdmin
                                  ? "bg-[#1B254B]"
                                  : u.isAdmin
                                  ? "bg-[#6C7EE1]"
                                  : isToday
                                  ? "bg-[#10B981]"
                                  : "bg-[#5E6B8A]"
                              }`}
                            >
                              {initial}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#1B254B]">
                                {u.correoregistro}
                              </span>
                              {isToday ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                                  <Zap className="h-2.5 w-2.5 shrink-0" />
                                  <span>Hoy</span>
                                </span>
                              ) : isRecent ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#10B981]">
                                  <Sparkles className="h-2.5 w-2.5 shrink-0" />
                                  <span>Nuevo (7d)</span>
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>

                        {/* Columna 3: Rol */}
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          {u.isPrimarySuperAdmin ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B254B] px-2.5 py-1 text-[10px] font-extrabold text-[#10B981]">
                              <Crown className="h-3 w-3 shrink-0" />
                              <span>SuperAdmin Principal</span>
                            </span>
                          ) : u.isAdmin ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#6C7EE1]/15 px-2.5 py-1 text-[10px] font-extrabold text-[#6C7EE1]">
                              <ShieldCheck className="h-3 w-3 shrink-0" />
                              <span>Administrador</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-200/80 px-2.5 py-1 text-[10px] font-semibold text-[#5E6B8A]">
                              <User className="h-3 w-3 shrink-0" />
                              <span>Cliente / Organizador</span>
                            </span>
                          )}
                        </td>

                        {/* Columna 4: Fecha de Alta */}
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B254B]">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#6C7EE1]" />
                              <span>{formatFechaRegistro(u.creado_en)}</span>
                            </span>
                            {relativeTime && (
                              <span className="rounded bg-[#6C7EE1]/12 px-2 py-0.5 text-[10px] font-bold text-[#6C7EE1]">
                                {relativeTime}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Columna 5: Actividad */}
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2.5 text-[11px] text-[#5E6B8A]">
                            <span className="inline-flex items-center gap-1">
                              <PartyPopper className="h-3 w-3 shrink-0 text-amber-600" />
                              <strong className="text-[#1B254B]">
                                {u.total_eventos || 0}
                              </strong>{" "}
                              evento(s)
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Ticket className="h-3 w-3 shrink-0 text-[#6C7EE1]" />
                              <strong className="text-[#1B254B]">
                                {u.total_invitados || 0}
                              </strong>{" "}
                              invitado(s)
                            </span>
                          </div>
                        </td>

                        {/* Columna 6: Eventos Creados */}
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          {eventosResumen.length > 0 ? (
                            <div className="flex items-center gap-1.5 whitespace-nowrap">
                              {visibleEvents.map((ev) => (
                                <span
                                  key={`u-${u.idusuario}-ev-${ev.idevento}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-2 py-0.5 text-[10px] font-semibold text-[#1B254B]"
                                >
                                  <strong className="text-[#6C7EE1]">
                                    #{ev.idevento}
                                  </strong>{" "}
                                  <span>{ev.nombre}</span>
                                  {ev.fecha_evento && (
                                    <span className="text-[#8F9BBA]">
                                      • {String(ev.fecha_evento).slice(0, 10)}
                                    </span>
                                  )}
                                </span>
                              ))}
                              {eventosResumen.length > 3 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedUserEventsId(
                                      isExpanded ? null : u.idusuario
                                    )
                                  }
                                  className="cursor-pointer rounded-lg bg-[#EEF3FF] px-2 py-0.5 text-[10px] font-extrabold text-[#6C7EE1] transition hover:bg-[#6C7EE1] hover:text-white"
                                >
                                  {isExpanded
                                    ? "Ver menos"
                                    : `+${eventosResumen.length - 3} más`}
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] italic text-[#8F9BBA]">
                              <Inbox className="h-3 w-3 shrink-0" />
                              <span>Sin eventos creados</span>
                            </span>
                          )}
                        </td>

                        {/* Columna 7: Acción rápida (copiar correo para alta admin si se requiere) */}
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 bg-[#EEF3FF] px-2.5 py-1 text-[10px] font-bold text-[#5E6B8A]">
                            Cuenta Organizador
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Módulo 4: Cámara en Vivo y Álbumes de Recuerdos HD por Evento */}
      {(sectionMode === "all" || sectionMode === "sistema") && (
      <div className="min-w-0 max-w-full rounded-none border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-xs ring-1 ring-inset ring-white/50 backdrop-blur-2xl sm:p-6">
        <div className="mb-4 flex flex-col justify-between gap-2 border-b border-white/70 pb-4 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#6C7EE1]">
              MÓDULO 4 • CÁMARA EN VIVO Y ÁLBUMES DE RECUERDOS HD
            </span>
            <h3 className="flex items-start gap-2 font-display text-base font-bold uppercase tracking-wide text-[#1B254B] sm:items-center sm:text-xl lg:text-2xl">
              <Camera className="mt-0.5 h-5 w-5 shrink-0 text-[#6C7EE1] sm:mt-0" />
              <span>
                Calidad Fotográfica Global y Autolimpieza de Álbumes (30 Días)
              </span>
            </h3>
            <p className="text-xs text-[#8F9BBA]">
              Cada evento cuenta con su propio álbum ilimitado en Alta Definición. Configura el nivel de calidad WebP y el periodo de vigencia antes de su eliminación automática.
            </p>
          </div>
          <span className="self-start rounded-xl border border-emerald-500/30 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700 sm:self-auto">
            ∞ Fotos Ilimitadas por Evento • Vigencia: {form.albumRetentionDays} días
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-12">
          <div className="sm:col-span-1 xl:col-span-6">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Calidad Fotográfica Global (Motor Dual WebP HD)
            </label>
            <select
              value={form.photoQuality}
              onChange={(e) =>
                setForm((p) => ({ ...p, photoQuality: e.target.value }))
              }
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs font-semibold text-[#1B254B] outline-none focus:border-[#6C7EE1] focus:bg-white"
            >
              <option value="standard">
                Estándar Full HD (1920px · ~180 KB — Máximo ahorro)
              </option>
              <option value="hd">
                Alta Definición HD 2.5K (2560px · ~480 KB — Recomendado Gama Alta)
              </option>
              <option value="ultrahd">
                Ultra HD 4K Fotográfico (3840px · ~950 KB — Impresión / Pantallas 4K)
              </option>
            </select>
          </div>

          <div className="sm:col-span-1 xl:col-span-6">
            <label className="mb-1 block text-xs font-bold text-[#1B254B]">
              Periodo de Vigencia para Descargar Álbum (Días antes de Autolimpieza)
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={form.albumRetentionDays}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  albumRetentionDays: Math.max(
                    1,
                    Math.min(365, Number(e.target.value) || 30)
                  ),
                }))
              }
              className="w-full rounded-xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 px-3.5 py-2.5 text-xs font-semibold text-[#1B254B] outline-none focus:border-[#6C7EE1] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col items-stretch justify-between gap-3 border-b border-white/70 pb-4 sm:flex-row sm:flex-wrap sm:items-center">
          <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#5E6B8A]">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#6C7EE1]" />
            <span>
              Al cumplirse los <strong>{form.albumRetentionDays} días</strong>, el servidor elimina automáticamente las fotos del evento vencido para mantener el disco libre.
            </span>
          </p>
          <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={runningAlbumCleanup}
              onClick={handleRunAlbumCleanupNow}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-center text-xs font-bold text-[#D97706] transition hover:bg-amber-500/20 disabled:opacity-50 sm:w-auto"
            >
              {runningAlbumCleanup ? (
                <>
                  <Hourglass className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                  <span>Revisando álbumes...</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Ejecutar Autolimpieza de Vencidos</span>
                </>
              )}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveConfig()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#6C7EE1] px-5 py-2.5 text-center text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#1652F0] disabled:opacity-50 sm:w-auto"
            >
              {saving ? (
                <>
                  <Hourglass className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5 shrink-0" />
                  <span>Guardar Calidad y Vigencia</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Monitor de Álbumes por Evento */}
        <div className="mt-4">
          <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1B254B]">
            <BarChart3 className="h-4 w-4 shrink-0 text-[#6C7EE1]" />
            <span>
              Monitor de Álbumes Fotográficos por Evento ({albumesEventos.length})
            </span>
          </h4>
          {albumesEventos.length === 0 ? (
            <p className="rounded-xl bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-4 text-center text-xs text-[#5E6B8A]">
              Aún no hay eventos registrados en la plataforma.
            </p>
          ) : (
            <div className="space-y-2.5">
              {albumesEventos.map((ev) => (
                <div
                  key={ev.idevento}
                  className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-white/70 bg-gradient-to-br from-white/55 via-white/42 to-white/32 p-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#1B254B]">
                        #{ev.idevento} • {ev.nombre}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#6C7EE1]/12 px-2.5 py-0.5 text-[10px] font-extrabold text-[#6C7EE1]">
                        <Camera className="h-3 w-3 shrink-0" />
                        <span>
                          {ev.totalPhotos} foto(s) ({ev.totalMb} MB)
                        </span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          ev.daysRemaining <= 5
                            ? "bg-amber-500/20 text-amber-800"
                            : "bg-emerald-500/15 text-emerald-700"
                        }`}
                      >
                        <Hourglass className="h-3 w-3 shrink-0" />
                        <span>
                          Restan {ev.daysRemaining} días (Expira:{" "}
                          {String(ev.expiresAt || "").slice(0, 10)})
                        </span>
                      </span>
                    </div>
                    <p className="mt-0.5 break-words text-[10px] text-[#8F9BBA]">
                      Anfitrión:{" "}
                      <span className="break-all">{ev.propietario_email || "—"}</span>{" "}
                      • Fecha evento: {String(ev.fecha_evento || "").slice(0, 10)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={
                      ev.totalPhotos === 0 || cleaningEventId === ev.idevento
                    }
                    onClick={() => handleCleanEventAlbum(ev)}
                    className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-center text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 sm:w-auto"
                  >
                    {cleaningEventId === ev.idevento ? (
                      <>
                        <Hourglass className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                        <span>Limpiando...</span>
                      </>
                    ) : ev.totalPhotos > 0 ? (
                      <>
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Limpiar Álbum ({ev.totalMb} MB)</span>
                      </>
                    ) : (
                      "Álbum Vacío"
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Módulo 5: Red de Proveedores, Paquetes y Acuerdos de Porcentaje (%) */}
      {sectionMode === "all" && <AdminProveedoresModulo onNotify={showToast} />}
    </div>
  );
}

