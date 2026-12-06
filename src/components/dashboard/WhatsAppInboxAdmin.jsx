import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCheck,
  Clock,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  User,
} from "lucide-react";
import {
  listarConversacionesWhatsAppRequest,
  listarMensajesWhatsAppRequest,
  enviarMensajeWhatsAppRequest,
} from "../../api/whatsapp.js";

const LIST_POLL_MS = 6000;
const CHAT_POLL_MS = 5000;

function formatHora(raw) {
  if (!raw) return "";
  try {
    return new Date(raw).toLocaleTimeString("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatFecha(raw) {
  if (!raw) return "";
  try {
    return new Date(raw).toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
    });
  } catch {
    return "";
  }
}

function etiquetaEstado(estado) {
  const map = {
    enviado: "Enviado",
    sent: "Enviado",
    entregado: "Entregado",
    delivered: "Entregado",
    leido: "Leído",
    read: "Leído",
    recibido: "Recibido",
    failed: "Fallido",
  };
  return map[String(estado || "").toLowerCase()] || estado || "";
}

export default function WhatsAppInboxAdmin({ onUnreadChange }) {
  const [conversaciones, setConversaciones] = useState([]);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [busqueda, setBusqueda] = useState("");

  const [selectedId, setSelectedId] = useState(null);
  const [conversacion, setConversacion] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [cargandoChat, setCargandoChat] = useState(false);

  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  const chatScrollRef = useRef(null);
  const onUnreadChangeRef = useRef(onUnreadChange);
  onUnreadChangeRef.current = onUnreadChange;

  const selectedIdRef = useRef(null);
  selectedIdRef.current = selectedId;

  const cargarLista = async (silent = false, q = busqueda) => {
    if (!silent) setCargandoLista(true);
    try {
      const { data } = await listarConversacionesWhatsAppRequest(
        q ? { q } : {}
      );
      setConversaciones(
        Array.isArray(data?.conversaciones) ? data.conversaciones : []
      );
    } catch (err) {
      if (!silent) {
        setError(
          err.response?.data?.message ||
            "No se pudieron cargar las conversaciones de WhatsApp."
        );
      }
    } finally {
      if (!silent) setCargandoLista(false);
    }
  };

  useEffect(() => {
    let active = true;
    const run = async (silent) => {
      if (!active) return;
      await cargarLista(silent);
    };
    run(false);
    const timer = setInterval(() => run(true), LIST_POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda]);

  useEffect(() => {
    const total = conversaciones.reduce(
      (acc, c) => acc + (Number(c.no_leidos) || 0),
      0
    );
    if (typeof onUnreadChangeRef.current === "function") {
      onUnreadChangeRef.current(total);
    }
  }, [conversaciones]);

  useEffect(() => {
    if (!selectedId) {
      setConversacion(null);
      setMensajes([]);
      return;
    }

    let active = true;
    const run = async (silent = false) => {
      if (!silent) setCargandoChat(true);
      try {
        const { data } = await listarMensajesWhatsAppRequest(selectedId);
        if (!active || selectedIdRef.current !== selectedId) return;
        setConversacion(data?.conversacion || null);
        setMensajes(Array.isArray(data?.mensajes) ? data.mensajes : []);
      } catch (err) {
        if (!silent && active) {
          setError(
            err.response?.data?.message ||
              "No se pudieron cargar los mensajes."
          );
        }
      } finally {
        if (!silent && active) setCargandoChat(false);
      }
    };

    run(false);
    const timer = setInterval(() => run(true), CHAT_POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedId]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensajes]);

  const totalNoLeidos = useMemo(
    () => conversaciones.reduce((acc, c) => acc + (Number(c.no_leidos) || 0), 0),
    [conversaciones]
  );

  const handleSeleccionar = (conv) => {
    setError("");
    setAviso("");
    setTexto("");
    setSelectedId(Number(conv.idconversacion));
    setConversaciones((prev) =>
      prev.map((c) =>
        Number(c.idconversacion) === Number(conv.idconversacion)
          ? { ...c, no_leidos: 0 }
          : c
      )
    );
  };

  const handleVolverLista = () => {
    setSelectedId(null);
    setConversacion(null);
    setMensajes([]);
  };

  const handleEnviar = async () => {
    const body = String(texto || "").trim();
    if (!body || !selectedId || enviando) return;
    try {
      setEnviando(true);
      setError("");
      await enviarMensajeWhatsAppRequest(selectedId, { mensaje: body });
      setTexto("");
      const { data } = await listarMensajesWhatsAppRequest(selectedId);
      setConversacion(data?.conversacion || null);
      setMensajes(Array.isArray(data?.mensajes) ? data.mensajes : []);
      cargarLista(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "No se pudo enviar el mensaje."
      );
    } finally {
      setEnviando(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleEnviar();
    }
  };

  const ventanaAbierta = Boolean(conversacion?.ventana_abierta);

  return (
    <div className="space-y-3">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#17875D]">
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span>WhatsApp Business Cloud API · Inbox</span>
          </span>
          <h2 className="text-base font-extrabold text-[#1B254B] sm:text-lg">
            Conversaciones de WhatsApp
          </h2>
          <p className="text-[11px] font-medium text-[#5E6B8A]">
            Responde dentro de la ventana de 24 h. Los mensajes se actualizan
            automáticamente.
          </p>
        </div>
        <button
          type="button"
          onClick={() => cargarLista(false)}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-white/80 px-3 py-2 text-[11px] font-bold text-[#1B254B] ring-1 ring-inset ring-white/70 transition hover:text-[#1652F0]"
        >
          <RefreshCw className="h-3.5 w-3.5 shrink-0" />
          <span>Refrescar</span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 border-l-4 border-rose-500 bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {aviso && (
        <div className="border-l-4 border-amber-500 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
          {aviso}
        </div>
      )}

      <div className="grid min-h-[520px] grid-cols-1 gap-3 lg:grid-cols-[300px_1fr]">
        {/* LISTA DE CONVERSACIONES */}
        <div
          className={`flex min-h-0 flex-col rounded-none border-[5px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 ring-1 ring-inset ring-white/50 backdrop-blur-2xl ${
            selectedId ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="border-b border-white/70 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8F9BBA]" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar nombre, número o mensaje..."
                className="w-full rounded-xl border border-white/80 bg-white/70 py-2 pr-2.5 pl-8 text-[11px] font-medium text-[#1B254B] placeholder-[#8F9BBA] outline-none focus:border-[#1652F0] focus:bg-white"
              />
            </div>
            {totalNoLeidos > 0 && (
              <p className="mt-1.5 text-[10px] font-bold text-[#6D28D9]">
                {totalNoLeidos} mensaje(s) sin leer
              </p>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {cargandoLista ? (
              <p className="p-4 text-center text-[11px] text-[#8F9BBA]">
                Cargando conversaciones...
              </p>
            ) : conversaciones.length === 0 ? (
              <div className="p-4 text-center text-[11px] text-[#8F9BBA]">
                Aún no hay conversaciones. Cuando un cliente escriba al número
                conectado en Meta, aparecerá aquí.
              </div>
            ) : (
              <ul className="divide-y divide-white/60">
                {conversaciones.map((c) => {
                  const activa = Number(c.idconversacion) === selectedId;
                  return (
                    <li key={c.idconversacion}>
                      <button
                        type="button"
                        onClick={() => handleSeleccionar(c)}
                        className={`flex w-full cursor-pointer items-start gap-2.5 px-3 py-2.5 text-left transition ${
                          activa
                            ? "bg-[#EEF3FF]"
                            : "hover:bg-white/60"
                        }`}
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DDF7EC] text-[#17875D]">
                          <User className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] font-extrabold text-[#1B254B]">
                              {c.nombre_contacto || `+${c.telefono}`}
                            </span>
                            <span className="shrink-0 text-[9px] font-semibold text-[#8F9BBA]">
                              {formatFecha(c.ultima_actividad)}
                            </span>
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="truncate text-[10px] text-[#5E6B8A]">
                              {c.ultimo_mensaje || "—"}
                            </span>
                            {Number(c.no_leidos) > 0 && (
                              <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#25D366] px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                                {c.no_leidos}
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* HILO DE CHAT */}
        <div
          className={`flex min-h-0 flex-col rounded-none border-[5px] border-transparent bg-gradient-to-br from-[#E8F5EE]/70 via-white/60 to-white/40 ring-1 ring-inset ring-white/50 backdrop-blur-2xl ${
            selectedId ? "flex" : "hidden lg:flex"
          }`}
        >
          {!selectedId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-[11px] text-[#8F9BBA]">
              <MessageCircle className="h-10 w-10 text-[#25D366]/60" />
              <p className="font-bold text-[#5E6B8A]">
                Selecciona una conversación
              </p>
              <p>Selecciona un chat de la lista para ver y responder mensajes.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 border-b border-white/70 bg-white/50 px-3 py-2">
                <button
                  type="button"
                  onClick={handleVolverLista}
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1 text-[#5E6B8A] hover:bg-white lg:hidden"
                  aria-label="Volver a la lista"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DDF7EC] text-[#17875D]">
                  <User className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-extrabold text-[#1B254B]">
                    {conversacion?.nombre_contacto ||
                      `+${conversacion?.telefono || ""}`}
                  </p>
                  <p className="truncate text-[10px] font-medium text-[#8F9BBA]">
                    +{conversacion?.telefono || ""}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[9px] font-extrabold ${
                    ventanaAbierta
                      ? "bg-[#DDF7EC] text-[#17875D]"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  <Clock className="h-3 w-3" />
                  {ventanaAbierta ? "Ventana 24 h activa" : "Ventana expirada"}
                </span>
              </div>

              <div
                ref={chatScrollRef}
                className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3"
              >
                {cargandoChat && mensajes.length === 0 ? (
                  <p className="text-center text-[11px] text-[#8F9BBA]">
                    Cargando mensajes...
                  </p>
                ) : mensajes.length === 0 ? (
                  <p className="text-center text-[11px] text-[#8F9BBA]">
                    Sin mensajes todavía.
                  </p>
                ) : (
                  mensajes.map((m) => {
                    const saliente = m.direccion === "saliente";
                    return (
                      <div
                        key={m.idmensaje}
                        className={`flex ${
                          saliente ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3 py-2 text-[11px] shadow-2xs sm:max-w-[75%] ${
                            saliente
                              ? "rounded-br-sm bg-[#D9FDD3] text-[#1B254B]"
                              : "rounded-bl-sm bg-white text-[#1B254B]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {m.cuerpo || "—"}
                          </p>
                          <div
                            className={`mt-1 flex items-center gap-1 text-[9px] ${
                              saliente
                                ? "justify-end text-[#5E6B8A]"
                                : "text-[#8F9BBA]"
                            }`}
                          >
                            <span>{formatHora(m.creado_en)}</span>
                            {saliente && (
                              <span className="inline-flex items-center gap-0.5">
                                <CheckCheck
                                  className={`h-3 w-3 ${
                                    ["entregado", "delivered", "leido", "read"].includes(
                                      String(m.estado || "").toLowerCase()
                                    )
                                      ? "text-[#17875D]"
                                      : "text-[#8F9BBA]"
                                  }`}
                                />
                                <span>{etiquetaEstado(m.estado)}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-white/70 bg-white/60 p-2.5">
                {!ventanaAbierta && (
                  <p className="mb-1.5 flex items-start gap-1.5 text-[10px] font-bold text-amber-800">
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                    <span>
                      La ventana de 24 h expiró. Meta requiere una plantilla
                      aprobada para reabrir la conversación.
                    </span>
                  </p>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    rows={1}
                    value={texto}
                    disabled={!ventanaAbierta || enviando}
                    onChange={(e) => setTexto(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      ventanaAbierta
                        ? "Escribe un mensaje..."
                        : "Ventana expirada: usa una plantilla"
                    }
                    className="max-h-28 min-h-[40px] w-full resize-y rounded-xl border border-white/80 bg-white px-3 py-2 text-[11px] text-[#1B254B] placeholder-[#8F9BBA] outline-none focus:border-[#25D366] disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={handleEnviar}
                    disabled={!ventanaAbierta || enviando || !texto.trim()}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-[11px] font-extrabold text-white transition hover:bg-[#1DA851] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">
                      {enviando ? "Enviando..." : "Enviar"}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
