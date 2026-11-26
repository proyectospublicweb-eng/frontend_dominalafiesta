import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Candy,
  CheckCircle2,
  GlassWater,
  Handshake,
  Music,
  PartyPopper,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Waves,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import AuthModal from "../components/AuthModal.jsx";

const CATEGORIAS_DESTACADAS = [
  {
    icon: Waves,
    title: "Quintas, Jardines y Piscinas",
    desc: "Renta de espacios con alberca, terrazas, palapas y salones para fiestas privadas.",
    gradient: "from-[#38BDF8] to-[#4F46E5]",
  },
  {
    icon: Candy,
    title: "Mesas de Dulces y Postres",
    desc: "Paquetes de dulces, snacks, pastelería creativa y barras de postres por número de invitados.",
    gradient: "from-[#FF76A8] to-[#FF9F68]",
  },
  {
    icon: GlassWater,
    title: "Utilería y Artículos de Fiesta",
    desc: "Vasos, platos, termos personalizados, decoración con globos, letreros neón y recuerdos.",
    gradient: "from-[#34D399] to-[#059669]",
  },
  {
    icon: Music,
    title: "Mobiliario, Banquetes y DJ",
    desc: "Sillas, mesas, carpas, inflables, taquizas, barra de bebidas, audio e iluminación.",
    gradient: "from-[#A855F7] to-[#6D28D9]",
  },
];

const PASOS_PROVEEDOR = [
  {
    num: "1",
    title: "Crea tu cuenta de proveedor gratis",
    desc: "Registra el nombre de tu negocio, tu cobertura por Estado y Municipio, y sube tus paquetes con fotos y precios.",
  },
  {
    num: "2",
    title: "Acordamos el porcentaje con total transparencia",
    desc: "Recuerdalo.com.mx revisa tus paquetes y te muestra en tu panel exactamente cuánto recibirás libre en cada evento antes de publicar.",
  },
  {
    num: "3",
    title: "Nosotros cerramos la venta por ti",
    desc: "Conectamos tus paquetes con anfitriones reales que ya están organizando su fiesta en nuestra plataforma y coordinamos contigo cada pedido.",
  },
];

export default function ProveedoresRegistroPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState("register");

  const handleAction = (mode = "register") => {
    if (isAuthenticated) {
      navigate("/home?section=proveedor");
      return;
    }
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#17162E] text-white">
      {/* HERO SUPERIOR */}
      <div className="relative overflow-hidden bg-[linear-gradient(125deg,#99F3EB_0%,#BCE4FF_28%,#E5B8FF_60%,#B5BCFF_100%)] text-[#17162E]">
        <header className="relative z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo-recuerdalo.png?v=6"
              alt="Recuérdalo"
              className="h-10 w-10 shrink-0 rounded-xl border border-white/70 object-cover shadow-sm"
            />
            <div className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-tight text-[#17162E] sm:text-lg">
                Recuerdalo<span className="text-[#5C4EE5]">.com.mx</span>
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4338CA]">
                Red Oficial de Proveedores
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => navigate("/home?section=proveedor")}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#17162E] px-4 py-2 text-xs font-extrabold text-white shadow-lg transition hover:bg-[#26244A] sm:px-5"
              >
                <Store className="h-3.5 w-3.5 shrink-0" />
                <span>Ir a Mi Negocio</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleAction("login")}
                  className="cursor-pointer px-3 py-2 text-xs font-extrabold text-[#17162E] transition hover:text-[#5C4EE5]"
                >
                  Ya tengo cuenta
                </button>
                <button
                  type="button"
                  onClick={() => handleAction("register")}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17162E] px-4 py-2 text-xs font-extrabold text-white shadow-md transition hover:bg-[#252347] sm:px-5"
                >
                  <span>Inscribir mi Negocio</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </>
            )}
          </div>
        </header>

        <div className="relative z-20 mx-auto max-w-5xl px-4 pt-6 pb-20 text-center sm:px-8 sm:pt-10 sm:pb-24">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/55 px-4 py-1.5 text-[11px] font-extrabold text-[#17162E] backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#5C4EE5]" />
            <span>Convocatoria Abierta • Registro sin costo de inscripción</span>
          </div>

          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-[#17162E] sm:text-5xl">
            ¿Ofreces servicios, espacios o artículos para fiestas y eventos?
            <span className="mt-1 block text-[#4338CA]">
              Conviértete en Proveedor Aliado de Recuerdalo.com.mx
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-xs font-medium leading-relaxed text-[#2F2D55] sm:text-base">
            Conecta tus paquetes de dulces, renta de quintas con piscina, vasos,
            utilería, mobiliario o banquetes con personas reales que ya están
            organizando su evento dentro de nuestra plataforma.
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <button
              type="button"
              onClick={() => handleAction("register")}
              className="inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#17162E] px-7 py-3.5 text-xs font-extrabold text-white shadow-[0_14px_30px_rgba(23,22,46,0.35)] transition hover:-translate-y-0.5 hover:bg-[#252347] sm:text-sm"
            >
              <Store className="h-4 w-4 shrink-0 text-[#4CE0B3]" />
              <span>
                {isAuthenticated
                  ? "Abrir mi Panel de Proveedor"
                  : "Registrarme como Proveedor Gratis"}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#17162E]/20 bg-white/60 px-5 py-3 text-xs font-extrabold text-[#17162E] backdrop-blur-md transition hover:bg-white"
            >
              <PartyPopper className="h-3.5 w-3.5 shrink-0 text-[#5C4EE5]" />
              <span>Ver página para organizadores</span>
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-[#17162E] sm:gap-5 sm:text-xs">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
              <span>Sin cuota de inscripción</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
              <span>Panel propio para editar paquetes y precios</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
              <span>Acuerdo transparente antes de publicar</span>
            </span>
          </div>
        </div>
      </div>

      {/* CATEGORÍAS QUE BUSCAMOS */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#7BE7FF]">
            ✦ GIROS Y SERVICIOS PARTICIPANTES
          </span>
          <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-4xl">
            Todo lo necesario para armar una celebración increíble
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIAS_DESTACADAS.map((cat) => {
            const IconComp = cat.icon;
            return (
              <div
                key={cat.title}
                className="rounded-3xl border border-[#4D5196]/45 bg-[#1E1D3B]/85 p-5 shadow-lg transition hover:-translate-y-1 hover:border-[#9B8BFF]"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${cat.gradient} text-white shadow-md`}
                >
                  <IconComp className="h-6 w-6 stroke-[2]" />
                </div>
                <h3 className="mt-4 text-base font-extrabold text-white">
                  {cat.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A3A1C2]">
                  {cat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CÓMO FUNCIONA EL ESQUEMA DE PROVEEDORES */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <div className="rounded-3xl border border-[#4D5196]/45 bg-[#1E1D3B]/80 p-6 shadow-xl sm:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#4CE0B3]">
              <Handshake className="h-4 w-4 shrink-0" />
              <span>MODELO CLARO Y JUSTO</span>
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
              ¿Cómo trabajamos contigo?
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PASOS_PROVEEDOR.map((step) => (
              <div
                key={step.num}
                className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#15142C] p-5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#5C4EE5] text-sm font-black text-white">
                  {step.num}
                </span>
                <h3 className="mt-4 text-sm font-extrabold text-white sm:text-base">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A3A1C2]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#5C4EE5]/40 bg-[#23214A] p-5 text-center sm:flex-row sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#4CE0B3]/20 text-[#4CE0B3]">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-white sm:text-base">
                  Registra tus paquetes hoy y sé de los primeros proveedores en tu ciudad
                </h4>
                <p className="mt-0.5 text-xs text-[#B8C0E0]">
                  Podrás editar precios, pausar disponibilidad y consultar tus métricas desde tu cuenta.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleAction("register")}
              className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#4CE0B3] px-6 py-3 text-xs font-extrabold text-[#17162E] shadow-md transition hover:brightness-105 sm:w-auto"
            >
              <BadgeCheck className="h-4 w-4 shrink-0" />
              <span>Comenzar Registro</span>
            </button>
          </div>
        </div>
      </section>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        redirectPath="/home?section=proveedor"
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
