import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  Gift,
  MapPin,
  Music,
  PartyPopper,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  UtensilsCrossed,
} from "lucide-react";

/**
 * Tarjetas principales estilo "Main page" de la referencia:
 * - Superficie blanca pura (#FFFFFF), bordes suaves, sombra difusa azulada
 * - Avatar circular con indicador verde, título en azul marino (#1B254B) y subtítulo gris (#8F9BBA)
 * - Curva decorativa suave en azul (#2457C5) y métrica destacada al pie
 */
const FEATURED_HOME_CARDS = [
  {
    id: "card-invitaciones",
    category: "plataforma",
    title: "Invitaciones QR",
    subtitle: "RSVP y pase digital en vivo",
    highlightBig: "100% Digital",
    highlightSub: "Confirmación automática",
    ctaLabel: "Ir a Mis Eventos",
    actionKey: "eventos",
    icon: QrCode,
    avatarBg: "from-[#1E3A8A] to-[#2563EB]",
    wavePath:
      "M4 38 C 24 38, 34 26, 52 28 C 70 30, 82 12, 104 14 C 124 16, 136 8, 156 12 C 174 16, 186 28, 206 32",
  },
  {
    id: "card-proveedores-zona",
    category: "servicios",
    title: "Proveedores Locales",
    subtitle: "Sucursales en tu municipio",
    highlightBig: "Misma Zona",
    highlightSub: "Estado y Municipio exactos",
    ctaLabel: "Explorar Servicios",
    actionKey: "catalogo",
    icon: ShoppingBag,
    avatarBg: "from-[#0F766E] to-[#10B981]",
    wavePath:
      "M4 36 C 26 34, 38 22, 58 24 C 78 26, 92 10, 114 11 C 134 12, 148 16, 168 20 C 184 24, 194 30, 206 33",
  },
  {
    id: "card-album-vivo",
    category: "experiencias",
    title: "Cámara y Álbum Live",
    subtitle: "Fotos y reels de invitados",
    highlightBig: "En Tiempo Real",
    highlightSub: "Recuerdos ilimitados",
    ctaLabel: "Crear Evento",
    actionKey: "crear",
    icon: Camera,
    avatarBg: "from-[#4338CA] to-[#7C3AED]",
    wavePath:
      "M4 39 C 22 35, 38 28, 56 26 C 76 24, 94 9, 116 10 C 138 11, 152 18, 170 22 C 186 25, 196 31, 206 34",
  },
];

/**
 * Filas inferiores estilo "Transaction History" de la referencia:
 * - Ícono circular pastel, título con acento azul (#2457C5), beneficio central y badge pastel (verde menta / rosa coral)
 * - Preparado para listar promociones reales, combos en oferta y campañas de proveedores
 */
const PROMO_SHOWCASE_ROWS = [
  {
    id: "promo-1",
    category: "servicios",
    titlePrefix: "Combos y Paquetes en",
    titleHighlight: "Tu Zona",
    subtitle: "Quintas, banquetes, dulces y mobiliario verificado",
    benefit: "Precios Oficiales",
    statusLabel: "Disponible",
    statusTone: "mint",
    iconType: "check",
    actionKey: "catalogo",
  },
  {
    id: "promo-2",
    category: "plataforma",
    titlePrefix: "Control de Invitados y",
    titleHighlight: "Acceso QR",
    subtitle: "Mesas asignadas, pases familiares y recordatorios",
    benefit: "Incluido Gratis",
    statusLabel: "Activo",
    statusTone: "mint",
    iconType: "sparkle",
    actionKey: "eventos",
  },
  {
    id: "promo-3",
    category: "promociones",
    titlePrefix: "Ofertas de Temporada",
    titleHighlight: "Proveedores",
    subtitle: "Espacio reservado para descuentos y paquetes en promoción",
    benefit: "Descuentos Especiales",
    statusLabel: "Próximamente",
    statusTone: "coral",
    iconType: "tag",
    actionKey: "catalogo",
  },
];

const CATEGORIAS_SIDEBAR = [
  {
    id: "side-quintas",
    name: "Quintas, Salones y Jardines",
    note: "Espacios disponibles en tu localidad",
    icon: PartyPopper,
    badgeBg: "bg-[#E8F0FE] text-[#1652F0]",
  },
  {
    id: "side-banquetes",
    name: "Banquetes, Dulces y Música",
    note: "Cotización garantizada por Recuerdalo",
    icon: UtensilsCrossed,
    badgeBg: "bg-[#F3E8FF] text-[#7C3AED]",
  },
];

export default function OrganizerHomePromoView({
  username = "Organizador",
  totalEventos = 0,
  totalInvitadosConfirmados = 0,
  totalPaquetesCatalogo = 0,
  onGoMisEventos,
  onGoCrearEvento,
  onGoCatalogo,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("todos");

  const runAction = (actionKey) => {
    if (actionKey === "catalogo") {
      onGoCatalogo?.();
      return;
    }
    if (actionKey === "crear") {
      onGoCrearEvento?.();
      return;
    }
    onGoMisEventos?.();
  };

  const filteredCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return FEATURED_HOME_CARDS.filter((c) => {
      if (selectedFilter !== "todos" && c.category !== selectedFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.highlightBig.toLowerCase().includes(q)
      );
    });
  }, [searchTerm, selectedFilter]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return PROMO_SHOWCASE_ROWS.filter((r) => {
      if (selectedFilter !== "todos" && r.category !== selectedFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.titlePrefix.toLowerCase().includes(q) ||
        r.titleHighlight.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.benefit.toLowerCase().includes(q)
      );
    });
  }, [searchTerm, selectedFilter]);

  const progressEventosPct = Math.min(
    100,
    Math.max(18, totalEventos > 0 ? Math.min(100, totalEventos * 25) : 22)
  );
  const progressConfirmadosPct = Math.min(
    100,
    Math.max(
      20,
      totalInvitadosConfirmados > 0
        ? Math.min(100, Math.round((totalInvitadosConfirmados / 100) * 100))
        : 28
    )
  );
  const progressCatalogoPct = Math.min(
    100,
    Math.max(
      30,
      totalPaquetesCatalogo > 0
        ? Math.min(100, totalPaquetesCatalogo * 12)
        : 45
    )
  );

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/95 bg-gradient-to-br from-[#F4F7FD] via-[#EEF3FC] to-[#F3ECF8] p-4 text-[#1B254B] shadow-[0_20px_50px_rgba(136,152,190,0.16)] sm:p-6 lg:p-7">
      {/* Esferas difuminadas suaves idénticas a la atmósfera pastel azul-lavanda de la referencia */}
      <div className="pointer-events-none absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-[#CFE2FF]/55 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-8 h-80 w-80 rounded-full bg-[#E9D0FA]/55 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-10 h-64 w-64 rounded-full bg-[#DCEBFF]/60 blur-3xl" />

      {/* =====================================================================
          BARRA SUPERIOR DE BÚSQUEDA Y FILTRO (ESTILO "Search in page | Filter")
         ===================================================================== */}
      <div className="relative z-10 mb-6 flex flex-col gap-3 rounded-2xl border border-white bg-white/95 px-4 py-2.5 shadow-[0_10px_28px_rgba(145,160,196,0.10)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Search className="h-4 w-4 shrink-0 text-[#8F9BBA]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar promociones, servicios o herramientas de Recuerdalo.com.mx..."
            className="w-full bg-transparent text-xs font-medium text-[#1B254B] placeholder-[#9AA5C4] outline-none sm:text-[13px]"
          />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#EDF1F9] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <span className="text-[11px] font-semibold text-[#8F9BBA]">
            Filtrar:
          </span>
          <div className="relative">
            <select
              value={selectedFilter}
              onChange={(e) => setSelectedFilter(e.target.value)}
              className="cursor-pointer appearance-none rounded-xl bg-[#F4F7FE] py-1.5 pr-7 pl-3 text-xs font-bold text-[#1B254B] outline-none transition hover:bg-[#E9EFFD]"
            >
              <option value="todos">Todo Recuerdalo</option>
              <option value="plataforma">Plataforma Digital</option>
              <option value="servicios">Servicios en mi Zona</option>
              <option value="promociones">Ofertas y Promos</option>
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-[#8F9BBA]" />
          </div>
        </div>
      </div>

      {/* =====================================================================
          CUERPO EN 2 COLUMNAS ASIMÉTRICAS (MAIN PAGE + PANEL DERECHO)
         ===================================================================== */}
      <div className="relative z-10 grid grid-cols-1 gap-6 xl:grid-cols-12 xl:gap-7">
        {/* ---------------- COLUMNA PRINCIPAL IZQUIERDA (8 COLS) ---------------- */}
        <div className="space-y-7 xl:col-span-8">
          {/* Encabezado de sección principal + Píldora derecha estilo "Show: Today" */}
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-[#1B254B] sm:text-lg">
                  Bienvenido a Recuerdalo.com.mx
                </h2>
                <p className="text-xs font-medium text-[#8F9BBA]">
                  Hola {username}, explora todo lo que tenemos preparado para tu
                  evento
                </p>
              </div>

              <button
                type="button"
                onClick={onGoCatalogo}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white bg-white/90 px-3.5 py-2 text-xs font-semibold text-[#6E7891] shadow-[0_6px_18px_rgba(145,160,196,0.10)] transition hover:text-[#1652F0]"
              >
                <span className="text-[#9AA5C4]">Zona:</span>
                <strong className="font-bold text-[#1B254B]">
                  Tu Municipio
                </strong>
                <MapPin className="h-3.5 w-3.5 text-[#1652F0]" />
              </button>
            </div>

            {/* 3 Tarjetas Blancas Verticales estilo imagen de referencia */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 sm:gap-5">
              {(filteredCards.length > 0
                ? filteredCards
                : FEATURED_HOME_CARDS
              ).map((card) => {
                const IconComp = card.icon;
                return (
                  <div
                    key={card.id}
                    onClick={() => runAction(card.actionKey)}
                    className="group flex cursor-pointer flex-col justify-between rounded-[22px] border border-white bg-white p-5 shadow-[0_14px_34px_rgba(140,156,194,0.12)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_42px_rgba(22,82,240,0.14)]"
                  >
                    {/* Cabecera con avatar circular + punto esmeralda + título y subtítulo */}
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br ${card.avatarBg} text-white shadow-sm`}
                        >
                          <IconComp className="h-5 w-5 stroke-[2]" />
                        </div>
                        <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#10B981] ring-2 ring-white" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-xs font-extrabold text-[#1B254B] sm:text-[13px]">
                          {card.title}
                        </h3>
                        <p className="truncate text-[11px] font-medium text-[#8F9BBA]">
                          {card.subtitle}
                        </p>
                      </div>
                    </div>

                    {/* Gráfica suave en onda azul minimalista idéntica a las tarjetas de referencia */}
                    <div className="my-5 px-1">
                      <svg
                        viewBox="0 0 210 44"
                        className="h-11 w-full overflow-visible"
                        fill="none"
                      >
                        <defs>
                          <linearGradient
                            id={`grad-${card.id}`}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#2457C5"
                              stopOpacity="0.16"
                            />
                            <stop
                              offset="100%"
                              stopColor="#2457C5"
                              stopOpacity="0.0"
                            />
                          </linearGradient>
                        </defs>
                        <path
                          d={`${card.wavePath} L 206 44 L 4 44 Z`}
                          fill={`url(#grad-${card.id})`}
                        />
                        <path
                          d={card.wavePath}
                          stroke="#2457C5"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>

                    {/* Métrica grande inferior + enlace de acción */}
                    <div>
                      <strong className="block text-lg font-extrabold tracking-tight text-[#1B254B] sm:text-xl">
                        {card.highlightBig}
                      </strong>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] font-medium text-[#8F9BBA]">
                          {card.highlightSub}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-extrabold text-[#1652F0] group-hover:underline">
                          <span>{card.ctaLabel}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* =================================================================
              CARTELERA INFERIOR BLANCA (ESTILO "Transaction History" DE LA IMAGEN)
             ================================================================= */}
          <div>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold tracking-tight text-[#1B254B] sm:text-base">
                Cartelera Publicitaria y Beneficios Recuerdalo
              </h3>
              <span className="text-[11px] font-semibold text-[#8F9BBA]">
                Espacio oficial de promociones
              </span>
            </div>

            <div className="rounded-[24px] border border-white bg-white p-5 shadow-[0_16px_38px_rgba(140,156,194,0.12)] sm:p-6">
              {/* Encabezados de tabla limpios */}
              <div className="hidden grid-cols-12 border-b border-[#F0F3FA] pb-3 text-[10px] font-extrabold uppercase tracking-wider text-[#8F9BBA] sm:grid">
                <div className="col-span-6">CAMPAÑA / SERVICIO</div>
                <div className="col-span-3">BENEFICIO</div>
                <div className="col-span-3 text-right">ESTATUS</div>
              </div>

              {/* Filas limpias */}
              <div className="divide-y divide-[#F2F5FC]">
                {filteredRows.map((row) => (
                  <div
                    key={row.id}
                    onClick={() => runAction(row.actionKey)}
                    className="grid cursor-pointer grid-cols-1 items-center gap-3 py-4 transition hover:bg-[#F9FBFF] sm:grid-cols-12 sm:px-2"
                  >
                    <div className="flex min-w-0 items-center gap-3.5 sm:col-span-6">
                      {row.iconType === "check" && (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F1FF] text-[#1652F0]">
                          <Check className="h-4 w-4 stroke-[2.5]" />
                        </span>
                      )}
                      {row.iconType === "sparkle" && (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF6E0] text-[#D97706]">
                          <Sparkles className="h-4 w-4 stroke-[2.2]" />
                        </span>
                      )}
                      {row.iconType === "tag" && (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEECEC] text-[#E11D48]">
                          <Tag className="h-4 w-4 stroke-[2.2]" />
                        </span>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#1B254B] sm:text-[13px]">
                          {row.titlePrefix}{" "}
                          <span className="font-extrabold text-[#2457C5]">
                            {row.titleHighlight}
                          </span>
                        </p>
                        <p className="truncate text-[11px] font-medium text-[#8F9BBA]">
                          {row.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:col-span-3 sm:block">
                      <span className="text-[10px] font-bold uppercase text-[#8F9BBA] sm:hidden">
                        Beneficio:
                      </span>
                      <span className="text-xs font-extrabold text-[#1B254B]">
                        {row.benefit}
                      </span>
                    </div>

                    <div className="flex items-center justify-end sm:col-span-3">
                      <span
                        className={`inline-flex items-center rounded-lg px-3 py-1 text-[11px] font-bold ${
                          row.statusTone === "mint"
                            ? "bg-[#DDF7EC] text-[#17875D]"
                            : "bg-[#FDE8E8] text-[#D94343]"
                        }`}
                      >
                        {row.statusLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Botón ancho inferior gris-azulado idéntico a "View All transactions" */}
              <button
                type="button"
                onClick={onGoCatalogo}
                className="mt-4 w-full cursor-pointer rounded-xl bg-[#F4F7FC] py-3 text-center text-xs font-extrabold text-[#1B254B] transition hover:bg-[#E8EFFB] hover:text-[#1652F0]"
              >
                Ver Todos los Servicios y Paquetes Disponibles
              </button>
            </div>
          </div>
        </div>

        {/* ---------------- COLUMNA LATERAL DERECHA (4 COLS - ESTILO PAYMENTS / NEW / SUPPORT) ---------------- */}
        <div className="flex flex-col justify-between space-y-6 xl:col-span-4 xl:border-l xl:border-white/80 xl:pl-6">
          {/* 1. Bloque de métricas gemelas estilo "PAYMENTS: 560 | $21K" */}
          <div>
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#8F9BBA]">
              TU ACTIVIDAD
            </span>

            <div className="mt-3 grid grid-cols-2 gap-3.5">
              <div
                onClick={onGoMisEventos}
                className="cursor-pointer rounded-2xl border border-white bg-white p-4 shadow-[0_10px_25px_rgba(140,156,194,0.10)] transition hover:-translate-y-0.5"
              >
                <strong className="block text-2xl font-black tracking-tight text-[#1B254B]">
                  {totalEventos}
                </strong>
                <span className="mt-0.5 block text-[11px] font-medium text-[#8F9BBA]">
                  Mis Eventos
                </span>
              </div>

              <div
                onClick={onGoMisEventos}
                className="cursor-pointer rounded-2xl border border-white bg-white p-4 shadow-[0_10px_25px_rgba(140,156,194,0.10)] transition hover:-translate-y-0.5"
              >
                <strong className="block text-2xl font-black tracking-tight text-[#1B254B]">
                  {totalInvitadosConfirmados}
                </strong>
                <span className="mt-0.5 block text-[11px] font-medium text-[#8F9BBA]">
                  Pases Confirmados
                </span>
              </div>
            </div>

            {/* 3 Barras delgadas en azul rey estilo "Balance / Orders / Order Value" */}
            <div className="mt-5 space-y-3.5">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#6E7891]">
                    Eventos Organizados
                  </span>
                  <strong className="font-extrabold text-[#1B254B]">
                    {totalEventos} activos
                  </strong>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4F4]">
                  <div
                    className="h-full rounded-full bg-[#2457C5]"
                    style={{ width: `${progressEventosPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#6E7891]">
                    Asistencia Confirmada
                  </span>
                  <strong className="font-extrabold text-[#1B254B]">
                    {totalInvitadosConfirmados} pases
                  </strong>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4F4]">
                  <div
                    className="h-full rounded-full bg-[#2457C5]"
                    style={{ width: `${progressConfirmadosPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#6E7891]">
                    Catálogo Verificado
                  </span>
                  <strong className="font-extrabold text-[#1B254B]">
                    {totalPaquetesCatalogo > 0
                      ? `${totalPaquetesCatalogo} paquetes`
                      : "Cobertura Local"}
                  </strong>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4F4]">
                  <div
                    className="h-full rounded-full bg-[#2457C5]"
                    style={{ width: `${progressCatalogoPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Bloque intermedio estilo "NEW" con íconos circulares */}
          <div>
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#8F9BBA]">
              DESTACADOS EN RECUERDALO
            </span>

            <div className="mt-3 space-y-3">
              {CATEGORIAS_SIDEBAR.map((item) => {
                const SideIcon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={onGoCatalogo}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-1.5 text-left transition hover:bg-white/60"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${item.badgeBg} shadow-2xs`}
                    >
                      <SideIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#1B254B]">
                        {item.name}
                      </p>
                      <p className="truncate text-[11px] font-medium text-[#8F9BBA]">
                        {item.note}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Bloque inferior estilo "SUPPORT" (píldoras blancas + tarjeta CTA azul rey "Upgrade") */}
          <div>
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#8F9BBA]">
              ACCESOS RÁPIDOS
            </span>

            <div className="mt-3 space-y-2.5">
              <button
                type="button"
                onClick={onGoMisEventos}
                className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-white bg-white px-3.5 py-3 text-left shadow-[0_8px_20px_rgba(140,156,194,0.09)] transition hover:-translate-y-0.5 hover:border-[#2457C5]/30"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FF] text-[#1652F0]">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#1B254B]">
                      Mis Eventos
                    </p>
                    <p className="truncate text-[10px] font-medium text-[#8F9BBA]">
                      Gestionar invitaciones y listas
                    </p>
                  </div>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#EAEEF7] text-[#6E7891]">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={onGoCatalogo}
                className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-white bg-white px-3.5 py-3 text-left shadow-[0_8px_20px_rgba(140,156,194,0.09)] transition hover:-translate-y-0.5 hover:border-[#2457C5]/30"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FF] text-[#1652F0]">
                    <Gift className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#1B254B]">
                      Todo para tu Evento
                    </p>
                    <p className="truncate text-[10px] font-medium text-[#8F9BBA]">
                      Servicios y música en tu zona
                    </p>
                  </div>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#EAEEF7] text-[#6E7891]">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>

            {/* Tarjeta inferior con botón cápsula azul rey (#1652F0) idéntica al bloque "Upgrade" */}
            <div className="mt-4 rounded-[22px] border border-white bg-white/95 p-4 text-center shadow-[0_12px_28px_rgba(140,156,194,0.12)]">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#DBEAFE] to-[#EEF2FF] text-[#1652F0]">
                <BadgeCheck className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-xs font-extrabold text-[#1B254B]">
                ¿Planeando una nueva celebración?
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#8F9BBA]">
                Crea tu evento y conecta con proveedores de tu zona
              </p>
              <button
                type="button"
                onClick={onGoCrearEvento}
                className="mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#1652F0] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_20px_rgba(22,82,240,0.32)] transition hover:bg-[#1242C4]"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
                <span>Crear Nuevo Evento</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
