import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Copy,
  Globe2,
  MessageCircle,
  Smartphone,
  UserRound,
  X,
} from "lucide-react";

function normalizarTelefono(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `52${digits}`;
  return digits;
}

const ACCENTS = {
  purple: {
    chip: "bg-[#EDE9FE] text-[#6D28D9]",
    primary: "bg-[#6D28D9] hover:bg-[#5B21B6]",
    secondary:
      "border border-[#DDD6FE] bg-white text-[#6D28D9] hover:bg-[#EEF3FF]",
    focus: "focus:border-[#6D28D9]",
  },
  green: {
    chip: "bg-[#DDF7EC] text-[#17875D]",
    primary: "bg-[#10B981] hover:bg-[#17875D]",
    secondary:
      "border border-[#A7F3D0] bg-white text-[#17875D] hover:bg-[#ECFDF5]",
    focus: "focus:border-[#10B981]",
  },
};

function abrirEnlace(href) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.rel = "noopener noreferrer";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export default function WhatsAppComposerModal({
  open = false,
  onClose,
  contactName = "",
  contactRole = "",
  initialPhone = "",
  initialMessage = "",
  defaultAdminPhone = "",
  accent = "purple",
}) {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react/set-state-in-effect
    setPhone(initialPhone || "");
    setMessage(initialMessage || "");
    setError("");
    setNotice("");
  }, [open, initialPhone, initialMessage]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && typeof onClose === "function") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const theme = ACCENTS[accent] || ACCENTS.purple;
  const phoneDigits = normalizarTelefono(phone);
  const adminDigits = normalizarTelefono(defaultAdminPhone);

  const validar = () => {
    if (!phoneDigits) {
      setError(
        "Ingresa un número de WhatsApp válido (10 dígitos o con LADA/país)."
      );
      return false;
    }
    setError("");
    return true;
  };

  const abrirApp = () => {
    if (!validar()) return;
    abrirEnlace(
      `whatsapp://send?phone=${phoneDigits}&text=${encodeURIComponent(message)}`
    );
  };

  const abrirWeb = () => {
    if (!validar()) return;
    const url = `https://web.whatsapp.com/send?phone=${phoneDigits}&text=${encodeURIComponent(
      message
    )}`;
    const width = 480;
    const height = 760;
    const left = Math.max(0, Math.round((window.screen.width - width) / 2));
    const top = Math.max(0, Math.round((window.screen.height - height) / 2));
    const features = `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`;
    const win = window.open(url, "recuerdalo_whatsapp_web", features);
    if (win) {
      win.opener = null;
      win.focus();
    } else {
      setError(
        "Tu navegador bloqueó la ventana de WhatsApp. Permite las ventanas emergentes e inténtalo de nuevo."
      );
    }
  };

  const copiar = async (texto, etiqueta) => {
    const value = String(texto || "").trim();
    if (!value) {
      setError(`No hay ${etiqueta.toLowerCase()} para copiar.`);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setError("");
      setNotice(`✓ ${etiqueta} copiado al portapapeles.`);
      setTimeout(() => setNotice(""), 3000);
    } catch {
      setError("No se pudo copiar al portapapeles.");
    }
  };

  const usarNumeroAdministracion = () => {
    if (!defaultAdminPhone) return;
    setPhone(defaultAdminPhone);
    setError("");
  };

  const modal = (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Enviar mensaje de WhatsApp"
    >
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-none border-[7px] border-transparent bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] p-4 text-[#1B254B] shadow-[0_24px_60px_rgba(30,42,70,0.32)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-none bg-white/70 text-[#5E6B8A] transition hover:bg-white hover:text-[#1B254B]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 pr-8">
          <span
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center ${theme.chip}`}
          >
            <MessageCircle className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-black leading-tight text-[#1B254B] sm:text-lg">
              Enviar WhatsApp
            </h3>
            {(contactName || contactRole) && (
              <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] font-semibold text-[#5E6B8A]">
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {contactName || "Contacto"}
                  {contactRole ? ` • ${contactRole}` : ""}
                </span>
              </p>
            )}
          </div>
        </div>

        {defaultAdminPhone ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-white/70 bg-white/55 p-2.5 text-[11px]">
            <span className="min-w-0">
              <strong className="block text-[10px] uppercase tracking-wider text-[#5E6B8A]">
                Número de administración (sincronizado)
              </strong>
              <span className="font-mono font-bold text-[#1B254B]">
                {defaultAdminPhone}
              </span>
            </span>
            <button
              type="button"
              onClick={usarNumeroAdministracion}
              className={`shrink-0 cursor-pointer px-2.5 py-1.5 text-[10px] font-extrabold uppercase ${theme.secondary}`}
            >
              Usar este número
            </button>
          </div>
        ) : (
          <p className="mt-4 border border-dashed border-white/80 bg-white/40 p-2.5 text-[11px] text-[#5E6B8A]">
            Aún no hay un <strong>número de administración</strong> guardado.
            Captúralo en <strong>Configuración Global → WhatsApp API</strong>{" "}
            para reutilizarlo aquí.
          </p>
        )}

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
              Número de WhatsApp destino
            </label>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError("");
              }}
              placeholder="Ej. 999 123 4567"
              className={`w-full rounded-none border border-white/80 bg-white/85 px-3.5 py-2.5 text-sm font-semibold text-[#1B254B] outline-none ${theme.focus}`}
            />
            {adminDigits && phoneDigits && phoneDigits === adminDigits ? (
              <p className="mt-1 text-[10px] font-semibold text-[#17875D]">
                Usando el número de administración.
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[#5E6B8A]">
              Mensaje
            </label>
            <textarea
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Escribe el mensaje que se enviará por WhatsApp..."
              className={`w-full resize-y rounded-none border border-white/80 bg-white/85 px-3.5 py-2.5 text-xs leading-relaxed text-[#1B254B] outline-none ${theme.focus}`}
            />
            <p className="mt-1 text-[10px] font-medium text-[#5E6B8A]">
              Puedes editar el texto antes de abrir WhatsApp. El mensaje se
              copia automáticamente en el chat.
            </p>
          </div>
        </div>

        {error ? (
          <p className="mt-3 border-l-4 border-rose-500 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="mt-3 border-l-4 border-[#10B981] bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-[#17875D]">
            {notice}
          </p>
        ) : null}

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={abrirApp}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-white shadow-sm transition ${theme.primary}`}
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            <span>Abrir WhatsApp (app)</span>
          </button>

          <button
            type="button"
            onClick={abrirWeb}
            className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide transition ${theme.secondary}`}
          >
            <Globe2 className="h-4 w-4 shrink-0" />
            <span>Abrir WhatsApp Web</span>
          </button>

          <button
            type="button"
            onClick={() => copiar(message, "Mensaje")}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none border border-white/80 bg-white/70 px-4 py-2.5 text-xs font-bold text-[#1B254B] transition hover:bg-white"
          >
            <Copy className="h-4 w-4 shrink-0" />
            <span>Copiar mensaje</span>
          </button>

          <button
            type="button"
            onClick={() => copiar(phoneDigits || phone, "Número")}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none border border-white/80 bg-white/70 px-4 py-2.5 text-xs font-bold text-[#1B254B] transition hover:bg-white"
          >
            <Copy className="h-4 w-4 shrink-0" />
            <span>Copiar número</span>
          </button>
        </div>

        <p className="mt-4 border-t border-white/70 pt-3 text-[10px] leading-relaxed text-[#5E6B8A]">
          <strong>Solución temporal:</strong> «Abrir WhatsApp Web» muestra una
          ventana aparte (~480×760) sin cerrar este panel. Comparte la sesión del
          navegador: la primera vez pide escanear el <strong>QR</strong> con el
          teléfono y después reutiliza esa sincronización. «Abrir WhatsApp (app)»
          usa la app de escritorio. Se sustituirá por el envío nativo cuando
          estén listas las credenciales de Meta.
        </p>
      </div>
    </div>
  );

  if (typeof document === "undefined") return modal;
  return createPortal(modal, document.body);
}
