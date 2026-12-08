import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Gift,
  MapPin,
  Music,
  Store,
  UtensilsCrossed,
} from "lucide-react";

const SLIDES = [
  {
    id: "recuerdalo",
    eyebrow: "✦ Recuerdalo.com.mx",
    titleTop: "Tu evento es tu",
    highlight: "Primera",
    titleBottom: "Impresión.",
    description:
      "Diseña invitaciones digitales, controla confirmaciones en vivo y recibe a tus invitados con código QR. Todo desde un solo panel, en minutos.",
    primary: { label: "Crear mi evento", to: "/home?section=crear" },
    secondary: { label: "Ver mis eventos", to: "/home?section=eventos" },
    accent: "from-[#7C3AED] via-[#A855F7] to-[#E879F9]",
    image:
      "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=900&q=80",
    mockTag: "Invitación digital",
    mockTitle: "Bodas, XV Años, Galas y Corporativos",
    statLabel: "Plantillas listas",
    statValue: "+120 diseños",
  },
  {
    id: "proveedores",
    eyebrow: "🏪 Red de proveedores",
    titleTop: "Los mejores",
    highlight: "Proveedores",
    titleBottom: "En tu zona.",
    description:
      "Quintas con alberca, banquetes, mesas de dulces, mobiliario y sonido. Encuentra y contrata servicios verificados cerca de tu evento.",
    primary: { label: "Explorar servicios", to: "/home?section=paquetes" },
    secondary: { label: "Ser proveedor", to: "/proveedores" },
    accent: "from-[#0EA5E9] via-[#22D3EE] to-[#A855F7]",
    image:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80",
    mockTag: "Servicios verificados",
    mockTitle: "Paquetes a la medida de tu celebración",
    statLabel: "Cobertura",
    statValue: "Tu municipio",
  },
  {
    id: "promociones",
    eyebrow: "🎁 Promociones",
    titleTop: "Ofertas que",
    highlight: "Enamoran",
    titleBottom: "Tu evento.",
    description:
      "Descuentos de temporada, combos y paquetes especiales de proveedores y de Recuerdalo.com.mx. Nuevas publicaciones cada semana.",
    primary: { label: "Ver promociones", to: "/home?section=paquetes" },
    secondary: { label: "Mis eventos", to: "/home?section=eventos" },
    accent: "from-[#F43F5E] via-[#FB7185] to-[#A855F7]",
    artIcon: Gift,
    mockTag: "Promo de temporada",
    mockTitle: "Combos y paquetes con descuento",
    statLabel: "Ahorro promedio",
    statValue: "hasta 30%",
  },
  {
    id: "album",
    eyebrow: "📸 Recuerdos en vivo",
    titleTop: "Fotos y reels",
    highlight: "En tiempo",
    titleBottom: "Real.",
    description:
      "Tus invitados suben fotos y reels al álbum del evento al instante. Un muro de recuerdos compartido, sin instalar aplicaciones.",
    primary: { label: "Crear evento", to: "/home?section=crear" },
    secondary: { label: "Mis eventos", to: "/home?section=eventos" },
    accent: "from-[#8B5CF6] via-[#D946EF] to-[#F472B6]",
    artIcon: Camera,
    mockTag: "Álbum compartido",
    mockTitle: "Recuerdos ilimitados en la nube",
    statLabel: "Fotos y reels",
    statValue: "Ilimitados",
  },
];

const PROVIDERS = [
  {
    id: "quintas",
    icon: MapPin,
    title: "Quintas y Salones",
    desc: "Espacios con alberca, jardines, terrazas y salones para tu celebración.",
    tone: "from-[#38BDF8] to-[#5C7CFA]",
  },
  {
    id: "banquetes",
    icon: UtensilsCrossed,
    title: "Banquetes y Comida",
    desc: "Menús, taquizas, pasteles y montaje gastronómico para cualquier evento.",
    tone: "from-[#FF76A8] to-[#FF9F68]",
  },
  {
    id: "dulces",
    icon: Gift,
    title: "Mesas de Dulces",
    desc: "Paquetes de dulces, snacks, postres y decoración temática.",
    tone: "from-[#35E2B4] to-[#12B886]",
  },
  {
    id: "musica",
    icon: Music,
    title: "Música y Mobiliario",
    desc: "Sonido, DJ, sillas, carpas, inflables y todo para ambientar.",
    tone: "from-[#C882FF] to-[#7950F2]",
  },
];

const MOCK_STATS = [
  { label: "Confirmados", value: "+94%" },
  { label: "Acceso QR", value: "Activo" },
  { label: "Álbum", value: "En vivo" },
];

export default function OrganizerHomePromoView() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = SLIDES.length;

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused, total]);

  const goTo = (i) => setIndex(((i % total) + total) % total);

  return (
    <div className="space-y-6 text-white">
      <section
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative overflow-hidden rounded-[28px] bg-[#0C0B1E] p-4 shadow-[0_24px_60px_rgba(15,14,36,0.35)] sm:p-6 lg:p-8"
      >
        <div className="pointer-events-none absolute -top-24 -left-10 h-72 w-72 rounded-full bg-[#7C3AED]/30 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#E879F9]/25 blur-[110px]" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-72 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3B82F6]/15 blur-[120px]" />
        <div className="pointer-events-none absolute right-5 top-5 h-24 w-24 opacity-[0.18] [background-image:radial-gradient(#A855F7_1.4px,transparent_1.4px)] [background-size:12px_12px]" />

        <div className="relative z-10 mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <img
              src="/isotipo-recuerdalo-badge-dark.svg?v=1"
              alt="Recuérdalo"
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-inset ring-white/20"
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-black uppercase tracking-[0.18em] text-[#C4B5FD]">
                Recuerdalo.com.mx
              </p>
              <p className="truncate text-[10px] font-medium text-white/45">
                Publicidad, novedades y proveedores
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#A855F7]/40 bg-[#A855F7]/10 px-3 py-1 text-[10px] font-bold text-[#DDD6FE] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4CE0B3]" />
              En vivo
            </span>
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Anterior"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:border-[#A855F7]/60 hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Siguiente"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:border-[#A855F7]/60 hover:bg-white/10 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative z-10 grid">
          {SLIDES.map((slide, i) => {
            const active = i === index;
            const ArtIcon = slide.artIcon;
            return (
              <div
                key={slide.id}
                aria-hidden={!active}
                className={`col-start-1 row-start-1 grid grid-cols-1 items-center gap-8 transition-all duration-700 xl:grid-cols-12 xl:gap-10 ${
                  active
                    ? "pointer-events-auto translate-x-0 opacity-100"
                    : "pointer-events-none translate-x-4 opacity-0"
                }`}
              >
                <div className="xl:col-span-6">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#C4B5FD]">
                    {slide.eyebrow}
                  </span>

                  <h2 className="mt-4 text-[1.7rem] font-black uppercase leading-[0.95] tracking-tight text-white [overflow-wrap:anywhere] sm:text-[2.6rem] lg:text-[3rem]">
                    <span className="block">{slide.titleTop}</span>
                    <span
                      className={`mt-1 block bg-gradient-to-r ${slide.accent} bg-clip-text text-transparent`}
                    >
                      {slide.highlight}
                    </span>
                    <span className="mt-1 block">{slide.titleBottom}</span>
                  </h2>

                  <div
                    className={`mt-5 h-1 w-24 rounded-full bg-gradient-to-r ${slide.accent}`}
                  />

                  <p className="mt-4 max-w-lg text-xs leading-relaxed font-medium text-white/60 sm:text-sm">
                    {slide.description}
                  </p>

                  <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                    <button
                      type="button"
                      onClick={() => navigate(slide.primary.to)}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r ${slide.accent} px-6 py-3 text-xs font-black text-white shadow-[0_14px_34px_rgba(124,58,237,0.4)] transition hover:-translate-y-0.5 hover:brightness-110 sm:w-auto sm:text-sm`}
                    >
                      <span>{slide.primary.label}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(slide.secondary.to)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-xs font-bold text-white/90 transition hover:border-[#A855F7]/60 hover:bg-white/10 sm:w-auto sm:text-sm"
                    >
                      <span>{slide.secondary.label}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-center xl:col-span-6">
                  <div className="relative mx-auto w-full max-w-[420px]">
                    <div
                      className={`pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br ${slide.accent} opacity-30 blur-3xl`}
                    />
                    <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#0B0A18]/95 p-3 shadow-[0_30px_80px_rgba(0,0,0,0.55)] transition duration-500 sm:[transform:perspective(1400px)_rotateY(-9deg)_rotateX(3deg)] sm:hover:[transform:perspective(1400px)_rotateY(0deg)_rotateX(0deg)]">
                      <div className="mb-3 flex items-center gap-1.5 px-1">
                        <span className="h-2 w-2 rounded-full bg-[#FF5F57]" />
                        <span className="h-2 w-2 rounded-full bg-[#FEBC2E]" />
                        <span className="h-2 w-2 rounded-full bg-[#28C840]" />
                        <span className="ml-2 truncate rounded-md bg-white/5 px-2 py-0.5 text-[9px] font-semibold text-white/40">
                          recuerdalo.com.mx
                        </span>
                      </div>

                      <div className="relative h-40 overflow-hidden rounded-2xl border border-white/10 sm:h-44">
                        {slide.image ? (
                          <img
                            src={slide.image}
                            alt={slide.mockTitle}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${slide.accent}`}
                          >
                            {ArtIcon && (
                              <ArtIcon className="h-16 w-16 text-white/85" />
                            )}
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A18] via-[#0B0A18]/30 to-transparent" />
                        <div className="absolute inset-x-3 bottom-3">
                          <span
                            className={`inline-block rounded-md bg-gradient-to-r ${slide.accent} px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white`}
                          >
                            {slide.mockTag}
                          </span>
                          <p className="mt-1.5 text-sm font-extrabold leading-tight text-white">
                            {slide.mockTitle}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {MOCK_STATS.map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-xl border border-white/10 bg-white/5 px-2 py-2 text-center"
                          >
                            <span className="block text-[9px] font-medium text-white/40">
                              {stat.label}
                            </span>
                            <strong className="text-[11px] font-extrabold text-white">
                              {stat.value}
                            </strong>
                          </div>
                        ))}
                      </div>

                      <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                        <span className="text-[10px] font-medium text-white/45">
                          {slide.statLabel}
                        </span>
                        <span className="text-[11px] font-extrabold text-[#C4B5FD]">
                          {slide.statValue}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative z-10 mt-7 flex items-center justify-center gap-2">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Ir al slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index
                  ? "w-7 bg-gradient-to-r from-[#A855F7] to-[#E879F9]"
                  : "w-2.5 bg-white/20 hover:bg-white/40"
              }`}
            />
          ))}
        </div>
      </section>

      <section className="rounded-[28px] bg-[#14132B] p-5 shadow-[0_18px_44px_rgba(15,14,36,0.28)] sm:p-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#A855F7]">
              Publicaciones
            </span>
            <h3 className="mt-1 text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Proveedores destacados en tu zona
            </h3>
            <p className="mt-1 text-xs font-medium text-white/45">
              Servicios verificados listos para tu celebración.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/home?section=paquetes")}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[11px] font-bold text-white/80 transition hover:border-[#A855F7]/60 hover:text-white"
          >
            <span>Ver catálogo</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {PROVIDERS.map((provider) => {
            const Icon = provider.icon;
            return (
              <button
                key={provider.id}
                type="button"
                onClick={() => navigate("/home?section=paquetes")}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition hover:-translate-y-1 hover:border-[#A855F7]/50 hover:bg-white/[0.07]"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${provider.tone} text-white shadow-lg`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h4 className="mt-3 text-sm font-extrabold text-white">
                  {provider.title}
                </h4>
                <p className="mt-1 text-[11px] leading-relaxed text-white/45">
                  {provider.desc}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#C4B5FD] group-hover:underline">
                  Ver paquetes
                  <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#C026D3] p-6 shadow-[0_24px_60px_rgba(124,58,237,0.35)] sm:p-9">
        <div className="pointer-events-none absolute -top-16 right-6 h-48 w-48 rounded-full bg-white/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-10 h-48 w-48 rounded-full bg-[#22D3EE]/30 blur-3xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
              <Store className="h-3.5 w-3.5" />
              Publica con Recuerdalo
            </span>
            <h3 className="mt-3 text-xl font-black leading-tight text-white sm:text-2xl">
              ¿Tienes un negocio para fiestas?
              <span className="block text-white/80">
                Publica tus paquetes y llega a más clientes.
              </span>
            </h3>
          </div>
          <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => navigate("/proveedores")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-black text-[#5B21B6] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#F5F3FF] sm:w-auto sm:text-sm"
            >
              <span>Registrarme como proveedor</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/home?section=crear")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/40 bg-white/10 px-5 py-3 text-xs font-bold text-white transition hover:bg-white/20 sm:w-auto sm:text-sm"
            >
              Crear mi evento
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
