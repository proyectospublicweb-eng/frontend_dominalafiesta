import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Info, X } from "lucide-react";

const VARIANT_TITLES = {
  success: "¡Excelente!",
  info: "Información",
  error: "Ocurrió un problema",
};

const VARIANT_BUTTONS = {
  success: "Aceptar",
  info: "Entendido",
  error: "Entendido",
};

const ANIMATION_MS = 440;

export default function NotificationModal({
  open = false,
  type = "success",
  title,
  message,
  buttonLabel,
  onClose,
}) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const [content, setContent] = useState({ type, title, message, buttonLabel });

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react/set-state-in-effect
      setContent({ type, title, message, buttonLabel });
      setMounted(true);
      const timer = setTimeout(() => setShown(true), 20);
      return () => clearTimeout(timer);
    }

    setShown(false);
    const timer = setTimeout(() => setMounted(false), ANIMATION_MS);
    return () => clearTimeout(timer);
  }, [open, type, title, message, buttonLabel]);

  useEffect(() => {
    if (!mounted) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && typeof onClose === "function") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mounted, onClose]);

  if (!mounted) return null;

  const variant = ["success", "info", "error"].includes(content.type)
    ? content.type
    : "success";
  const isError = variant === "error";
  const isInfo = variant === "info";
  const ringClass = isError
    ? "border-rose-500 text-rose-500"
    : "border-[#7C3AED] text-[#7C3AED]";

  const motionClass = `transition-[transform,opacity] duration-[400ms] ease-out ${
    shown
      ? "translate-y-0 scale-100 opacity-100"
      : "translate-y-2 scale-[0.97] opacity-0"
  }`;

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`absolute inset-0 bg-slate-900/10 transition-opacity duration-[400ms] ease-out ${
          shown ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`relative w-full max-w-md rounded-[26px] bg-white px-6 py-8 text-center shadow-[0_18px_50px_rgba(15,23,42,0.22)] sm:px-10 sm:py-10 ${motionClass}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-200 text-slate-500 transition hover:bg-slate-300 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div
          className={`mx-auto mt-1 flex h-24 w-24 items-center justify-center rounded-full border-[6px] ${ringClass}`}
        >
          {isError ? (
            <X className="h-11 w-11 stroke-[3]" />
          ) : isInfo ? (
            <Info className="h-11 w-11" />
          ) : (
            <Check className="h-12 w-12 stroke-[3]" />
          )}
        </div>

        <h3 className="mt-6 text-2xl font-black tracking-tight text-[#1F2937] sm:text-[28px]">
          {content.title || VARIANT_TITLES[variant]}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
          {content.message}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-7 w-full cursor-pointer rounded-xl bg-[#7C3AED] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(124,58,237,0.35)] transition hover:bg-[#6D28D9]"
        >
          {content.buttonLabel || VARIANT_BUTTONS[variant]}
        </button>
      </div>
    </div>
  );

  if (typeof document === "undefined") return modal;
  return createPortal(modal, document.body);
}
