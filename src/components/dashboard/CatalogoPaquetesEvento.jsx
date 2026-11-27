import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  Hourglass,
  Inbox,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import catalogosMexico from "../../utils/catalogosMexico.json";
import {
  obtenerCatalogoOrganizadoresRequest,
  registrarVistaPaqueteRequest,
  crearSolicitudPaqueteOrganizadorRequest,
} from "../../api/proveedores.js";

function formatMXN(amount) {
  const num = Number(amount) || 0;
  return num.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  });
}

export default function CatalogoPaquetesEvento({
  eventos = [],
  selectedEventoId = null,
}) {
  const [loading, setLoading] = useState(true);
  const [habilitado, setHabilitado] = useState(false);
  const [isAdminPreview, setIsAdminPreview] = useState(false);
  const [paquetes, setPaquetes] = useState([]);
  const [misSolicitudes, setMisSolicitudes] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [eventoActivoId, setEventoActivoId] = useState(() =>
    selectedEventoId
      ? String(selectedEventoId)
      : eventos[0]?.idevento
      ? String(eventos[0].idevento)
      : ""
  );
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todas");
  const [estadoFiltro, setEstadoFiltro] = useState("Todos");
  const [soloZonaEvento, setSoloZonaEvento] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [detallePaquete, setDetallePaquete] = useState(null);
  const [fotoActivaIdx, setFotoActivaIdx] = useState(0);

  const [solicitudPaquete, setSolicitudPaquete] = useState(null);
  const [enviandoSolicitud, setEnviandoSolicitud] = useState(false);
  const [resultadoSolicitud, setResultadoSolicitud] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [solicitudForm, setSolicitudForm] = useState({
    nombre_contacto: "",
    telefono_organizador: "",
    evento_nombre: "",
    tipo_evento: "",
    fecha_evento: "",
    invitados_estimados: "",
    estado_evento: "Ningúno",
    municipio_evento: "Ningúno",
    mensaje_organizador: "",
  });

  const showToast = (msg, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(""), 5000);
    } else {
      setNotice(msg);
      setTimeout(() => setNotice(""), 4500);
    }
  };

  const cargarCatalogo = async () => {
    try {
      setLoading(true);
      const { data } = await obtenerCatalogoOrganizadoresRequest();
      setHabilitado(Boolean(data?.habilitado));
      setIsAdminPreview(Boolean(data?.isAdminPreview));
      setPaquetes(Array.isArray(data?.paquetes) ? data.paquetes : []);
      setMisSolicitudes(
        Array.isArray(data?.misSolicitudes) ? data.misSolicitudes : []
      );
      if (Array.isArray(data?.categoriasDisponibles)) {
        setCategorias(data.categoriasDisponibles);
      }
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          "No se pudo cargar el catálogo de paquetes para eventos.",
        true
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCatalogo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!eventoActivoId && eventos.length > 0) {
      setEventoActivoId(
        selectedEventoId
          ? String(selectedEventoId)
          : String(eventos[0].idevento)
      );
    }
  }, [eventos, selectedEventoId, eventoActivoId]);

  const eventoSeleccionado = useMemo(() => {
    if (!eventoActivoId) return null;
    return (
      eventos.find((e) => String(e.idevento) === String(eventoActivoId)) || null
    );
  }, [eventos, eventoActivoId]);

  const estadosLista = useMemo(
    () => (Array.isArray(catalogosMexico?.estados) ? catalogosMexico.estados : []),
    []
  );

  // Filtrado y ordenamiento inteligente (priorizando el Estado/Municipio del evento activo)
  const paquetesFiltrados = useMemo(() => {
    const estEv = String(eventoSeleccionado?.estado_evento || "Ningúno").toUpperCase();
    const munEv = String(eventoSeleccionado?.municipio || "Ningúno").toUpperCase();

    return paquetes
      .filter((p) => {
        if (categoriaFiltro !== "Todas" && p.categoria !== categoriaFiltro) {
          return false;
        }
        if (estadoFiltro !== "Todos") {
          const pEst = String(p.estado_cobertura || "Ningúno");
          if (pEst !== "Ningúno" && pEst !== estadoFiltro) return false;
        }
        if (soloZonaEvento && estEv && estEv !== "NINGÚNO" && estEv !== "NINGUNO") {
          const pEst = String(p.estado_cobertura || "Ningúno").toUpperCase();
          if (pEst !== "NINGÚNO" && pEst !== estEv) return false;
        }

        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          String(p.titulo || "").toLowerCase().includes(q) ||
          String(p.categoria || "").toLowerCase().includes(q) ||
          String(p.incluye || "").toLowerCase().includes(q) ||
          String(p.descripcion || "").toLowerCase().includes(q) ||
          String(p.municipio_cobertura || "").toLowerCase().includes(q) ||
          String(p.estado_cobertura || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const score = (item) => {
          const iEst = String(item.estado_cobertura || "").toUpperCase();
          const iMun = String(item.municipio_cobertura || "").toUpperCase();
          if (estEv && estEv !== "NINGÚNO") {
            if (iEst === estEv && munEv !== "NINGÚNO" && iMun === munEv) return 3;
            if (iEst === estEv) return 2;
          }
          if (iEst === "NINGÚNO") return 1;
          return 0;
        };
        return score(b) - score(a);
      });
  }, [
    paquetes,
    categoriaFiltro,
    estadoFiltro,
    soloZonaEvento,
    searchQuery,
    eventoSeleccionado,
  ]);

  const abrirDetallePaquete = (paq) => {
    setDetallePaquete(paq);
    setFotoActivaIdx(0);
    registrarVistaPaqueteRequest(paq.idpaquete).catch(() => {});
  };

  const abrirModalSolicitud = (paq) => {
    setResultadoSolicitud(null);
    setSolicitudPaquete(paq);
    setSolicitudForm({
      nombre_contacto: "",
      telefono_organizador: "",
      evento_nombre: eventoSeleccionado?.nombre || "",
      tipo_evento: eventoSeleccionado?.tipo_evento || "Fiesta Privada",
      fecha_evento: eventoSeleccionado?.fecha_evento
        ? String(eventoSeleccionado.fecha_evento).slice(0, 10)
        : "",
      invitados_estimados: eventoSeleccionado?.capacidad
        ? String(eventoSeleccionado.capacidad)
        : "",
      estado_evento: eventoSeleccionado?.estado_evento || "Ningúno",
      municipio_evento: eventoSeleccionado?.municipio || "Ningúno",
      mensaje_organizador: "",
    });
  };

  const handleEnviarSolicitud = async (e) => {
    e.preventDefault();
    if (!solicitudPaquete) return;
    try {
      setEnviandoSolicitud(true);
      setErrorMsg("");
      const { data } = await crearSolicitudPaqueteOrganizadorRequest({
        idpaquete: solicitudPaquete.idpaquete,
        idevento: eventoSeleccionado?.idevento || null,
        ...solicitudForm,
        invitados_estimados: Number(solicitudForm.invitados_estimados) || 0,
      });
      setResultadoSolicitud(data);
      showToast(`✓ ${data?.message || "Solicitud enviada a Recuérdalo."}`);
      await cargarCatalogo();
    } catch (err) {
      showToast(
        err.response?.data?.message || "No se pudo registrar tu solicitud.",
        true
      );
    } finally {
      setEnviandoSolicitud(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#E6E9F4] bg-white p-8 text-center shadow-xs">
        <p className="inline-flex items-center justify-center gap-2 text-sm font-bold text-[#6C7EE1]">
          <Hourglass className="h-4 w-4 shrink-0 animate-pulse" />
          <span>Cargando catálogo verificado de paquetes y servicios...</span>
        </p>
      </div>
    );
  }

  if (!habilitado && !isAdminPreview) {
    return (
      <div className="rounded-3xl border border-[#E6E9F4] bg-white p-8 text-center shadow-xs">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#6C7EE1]" />
        <h3 className="mt-3 text-lg font-extrabold text-[#1E2235]">
          Catálogo de Paquetes Próximamente
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#6E748A]">
          Estamos verificando proveedores aliados en tu ciudad para ofrecerte los mejores paquetes para tu celebración.
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-5 sm:space-y-6">
      {notice && (
        <div className="fixed right-4 bottom-4 left-4 z-50 rounded-2xl border border-[#4CE0B3]/50 bg-[#2D3047] px-4 py-3 text-xs font-bold text-white shadow-xl sm:left-auto sm:max-w-md">
          {notice}
        </div>
      )}
      {errorMsg && (
        <div className="fixed right-4 bottom-4 left-4 z-50 rounded-2xl border border-rose-400/50 bg-rose-950 px-4 py-3 text-xs font-bold text-rose-100 shadow-xl sm:left-auto sm:max-w-md">
          ⚠️ {errorMsg}
        </div>
      )}

      {/* AVISO EXCLUSIVO CUANDO EL ADMIN LO VE EN MODO VISTA PREVIA */}
      {isAdminPreview && (
        <div className="flex flex-col justify-between gap-2 rounded-2xl border border-amber-400/70 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-amber-600" />
            <span>
              <strong>Modo Vista Previa SuperAdmin:</strong> Esta vitrina está{" "}
              <strong>oculta</strong> para los clientes normales hasta que la actives con el interruptor en{" "}
              <strong>Config. Global → Módulo 5</strong>.
            </span>
          </div>
        </div>
      )}

      {/* CABECERA INTELIGENTE VINCULADA AL EVENTO DEL ORGANIZADOR */}
      <div className="rounded-3xl border border-[#6C7EE1]/30 bg-gradient-to-r from-[#2D3047] via-[#252842] to-[#1E2135] p-4 text-white shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4CE0B3]/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#4CE0B3]">
              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
              <span>Todo para tu Celebración • Garantía Recuerdalo.com.mx</span>
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-white sm:text-2xl">
              Paquetes, Espacios y Servicios para tu Fiesta
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-[#A5ACC7]">
              Explora quintas con alberca, mesas de dulces, vasos y utilería,
              mobiliario o banquetes verificados. Solicita cualquier paquete con
              un clic y nuestro equipo gestiona todo directamente contigo.
            </p>
          </div>

          {eventos.length > 0 && (
            <div className="w-full rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-xs lg:w-80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[#9BA9FF]">
                Cotizando para mi evento:
              </label>
              <select
                value={eventoActivoId}
                onChange={(e) => setEventoActivoId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/20 bg-[#1E2135] px-3 py-2 text-xs font-bold text-white outline-none focus:border-[#4CE0B3]"
              >
                {eventos.map((ev) => (
                  <option key={ev.idevento} value={ev.idevento}>
                    {ev.nombre} ({String(ev.fecha_evento || "").slice(0, 10)})
                  </option>
                ))}
              </select>
              {eventoSeleccionado &&
                eventoSeleccionado.estado_evento &&
                eventoSeleccionado.estado_evento !== "Ningúno" && (
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-[#4CE0B3]">
                    <input
                      type="checkbox"
                      checked={soloZonaEvento}
                      onChange={(e) => setSoloZonaEvento(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#4CE0B3]"
                    />
                    <span className="truncate">
                      Solo en {eventoSeleccionado.estado_evento} / Nacional
                    </span>
                  </label>
                )}
            </div>
          )}
        </div>
      </div>

      {/* BARRA DE BÚSQUEDA Y FILTROS */}
      <div className="rounded-3xl border border-[#E6E9F4] bg-white p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E94A9]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar alberca, dulces, vasos, sillas, pastel..."
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] py-2.5 pr-3.5 pl-9 text-xs font-medium text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-xs font-semibold text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
            >
              <option value="Todos">Ubicación: Todos los Estados</option>
              {estadosLista.map((est) => (
                <option key={est.key} value={est.nombre}>
                  {est.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={cargarCatalogo}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3 py-2.5 text-xs font-bold text-[#2D3047] transition hover:bg-[#ECEFFA]"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        {/* Píldoras de Categorías */}
        <div className="mt-3.5 flex gap-2 overflow-x-auto pb-1">
          {["Todas", ...categorias].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoriaFiltro(cat)}
              className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                categoriaFiltro === cat
                  ? "bg-[#5C4EE5] text-white shadow-xs"
                  : "border border-[#E6E9F4] bg-[#F7F8FC] text-[#5B617A] hover:bg-[#ECEFFA]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* LISTADO DE PAQUETES VERIFICADOS */}
      {paquetesFiltrados.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#DCE0F0] bg-white p-8 text-center">
          <Package className="mx-auto h-9 w-9 text-[#8E94A9]" />
          <p className="mt-2 text-sm font-extrabold text-[#2D3047]">
            No se encontraron paquetes con los filtros seleccionados
          </p>
          <p className="mt-1 text-xs text-[#6E748A]">
            Prueba seleccionando «Todas» las categorías o «Todos los Estados».
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paquetesFiltrados.map((paq) => {
            const coverImg =
              Array.isArray(paq.fotos) && paq.fotos.length > 0
                ? paq.fotos[0]
                : "";
            const ubicacionTxt =
              paq.estado_cobertura && paq.estado_cobertura !== "Ningúno"
                ? `${
                    paq.municipio_cobertura &&
                    paq.municipio_cobertura !== "Ningúno"
                      ? `${paq.municipio_cobertura}, `
                      : ""
                  }${paq.estado_cobertura}`
                : "Cobertura Nacional / Envío";

            return (
              <div
                key={paq.idpaquete}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E6E9F4] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  {/* Imagen principal */}
                  <div
                    onClick={() => abrirDetallePaquete(paq)}
                    className="relative h-48 w-full cursor-pointer overflow-hidden bg-gradient-to-br from-[#2D3047] to-[#1E2135]"
                  >
                    {coverImg ? (
                      <img
                        src={coverImg}
                        alt={paq.titulo}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-white/60">
                        <ShoppingBag className="h-10 w-10" />
                        <span className="mt-1 text-[11px] font-bold">
                          Paquete Verificado
                        </span>
                      </div>
                    )}

                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-[#17162E]/85 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur-xs">
                        {paq.folio_paquete}
                      </span>
                      <span className="rounded-full bg-emerald-500/90 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur-xs">
                        ✓ Verificado
                      </span>
                    </div>

                    {Array.isArray(paq.fotos) && paq.fotos.length > 1 && (
                      <span className="absolute right-3 bottom-3 rounded-lg bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white">
                        {paq.fotos.length} fotos
                      </span>
                    )}
                  </div>

                  {/* Información del paquete */}
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate rounded-md bg-[#ECEFFA] px-2 py-0.5 text-[10px] font-extrabold text-[#5C4EE5]">
                        {paq.categoria}
                      </span>
                      <span className="shrink-0 text-[10px] font-semibold text-[#8E94A9]">
                        {paq.aliado_codigo}
                      </span>
                    </div>

                    <h3 className="mt-2 line-clamp-2 text-base font-extrabold text-[#1E2235]">
                      {paq.titulo}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#5B617A]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5C4EE5]" />
                        <span>{ubicacionTxt}</span>
                      </span>
                      {paq.capacidad_sugerida && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                          <span>{paq.capacidad_sugerida}</span>
                        </span>
                      )}
                    </div>

                    {paq.incluye && (
                      <p className="mt-2.5 line-clamp-2 text-xs text-[#6E748A]">
                        <strong className="text-[#2D3047]">Incluye:</strong>{" "}
                        {paq.incluye}
                      </p>
                    )}
                  </div>
                </div>

                {/* Pie con Precio Público Final y Botones */}
                <div className="border-t border-[#F0F2F8] bg-[#FAFBFD] p-4">
                  <div className="mb-3 flex items-baseline justify-between">
                    <span className="text-[11px] font-bold text-[#6E748A]">
                      Precio paquete
                    </span>
                    <span className="text-lg font-black text-[#1E2235]">
                      {formatMXN(paq.precio_publico_final)}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => abrirDetallePaquete(paq)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE0F0] bg-white px-3.5 py-2.5 text-xs font-bold text-[#2D3047] transition hover:bg-[#ECEFFA]"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0" />
                      <span>Detalle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => abrirModalSolicitud(paq)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#5C4EE5] px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-[#4B3DD6]"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>Solicitar Paquete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* HISTORIAL DE SOLICITUDES DEL ORGANIZADOR */}
      {misSolicitudes.length > 0 && (
        <div className="rounded-3xl border border-[#E6E9F4] bg-white p-4 shadow-xs sm:p-6">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#1E2235] sm:text-base">
            <Inbox className="h-4 w-4 shrink-0 text-[#5C4EE5]" />
            <span>Mis Solicitudes de Paquetes ({misSolicitudes.length})</span>
          </h3>
          <div className="mt-3 space-y-2.5">
            {misSolicitudes.map((sol) => (
              <div
                key={sol.idsolicitud}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-[#ECEFFA] bg-[#F7F8FC] p-3.5 text-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#2D3047] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      {sol.folio}
                    </span>
                    <strong className="text-[#1E2235]">
                      {sol.paquete_titulo || "Paquete solicitado"}
                    </strong>
                  </div>
                  <p className="mt-1 text-[11px] text-[#6E748A]">
                    {sol.evento_nombre ? `Evento: ${sol.evento_nombre} • ` : ""}
                    {sol.fecha_evento ? `Fecha: ${sol.fecha_evento} • ` : ""}
                    Cotizado: <strong>{formatMXN(sol.precio_publico_cotizado)}</strong>
                  </p>
                </div>

                <span
                  className={`self-start shrink-0 rounded-full px-3 py-1 text-[10px] font-extrabold sm:self-center ${
                    sol.estatus_solicitud === "Venta cerrada"
                      ? "bg-emerald-500/15 text-emerald-700"
                      : sol.estatus_solicitud === "En seguimiento"
                      ? "bg-indigo-500/15 text-indigo-700"
                      : sol.estatus_solicitud === "Descartada"
                      ? "bg-rose-500/15 text-rose-700"
                      : "bg-amber-500/20 text-amber-800"
                  }`}
                >
                  {sol.estatus_solicitud === "Venta cerrada"
                    ? "✓ Confirmado"
                    : sol.estatus_solicitud}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL DETALLE COMPLETO DEL PAQUETE */}
      {detallePaquete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D3047]/75 p-3 backdrop-blur-xs sm:p-4"
          onClick={() => setDetallePaquete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#DCE0F0] bg-white p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#F0F2F8] pb-4">
              <div>
                <span className="inline-block rounded-md bg-[#ECEFFA] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5C4EE5]">
                  {detallePaquete.folio_paquete} • {detallePaquete.categoria}
                </span>
                <h3 className="mt-1 text-lg font-extrabold text-[#1E2235] sm:text-xl">
                  {detallePaquete.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetallePaquete(null)}
                className="rounded-xl p-1.5 text-[#8E94A9] hover:bg-[#F0F2F8] hover:text-[#1E2235]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {Array.isArray(detallePaquete.fotos) &&
              detallePaquete.fotos.length > 0 && (
                <div className="mt-4">
                  <div className="relative h-60 w-full overflow-hidden rounded-2xl bg-[#1E2135] sm:h-72">
                    <img
                      src={detallePaquete.fotos[fotoActivaIdx] || detallePaquete.fotos[0]}
                      alt={detallePaquete.titulo}
                      className="h-full w-full object-cover"
                    />
                    {detallePaquete.fotos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setFotoActivaIdx((i) =>
                              i === 0 ? detallePaquete.fotos.length - 1 : i - 1
                            )
                          }
                          className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFotoActivaIdx(
                              (i) => (i + 1) % detallePaquete.fotos.length
                            )
                          }
                          className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {detallePaquete.fotos.length > 1 && (
                    <div className="mt-2.5 flex gap-2 overflow-x-auto">
                      {detallePaquete.fotos.map((f, idx) => (
                        <img
                          key={idx}
                          src={f}
                          alt=""
                          onClick={() => setFotoActivaIdx(idx)}
                          className={`h-14 w-20 shrink-0 cursor-pointer rounded-xl border-2 object-cover ${
                            idx === fotoActivaIdx
                              ? "border-[#5C4EE5]"
                              : "border-transparent opacity-70"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

            <div className="mt-4 space-y-3 text-xs text-[#2D3047]">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5F7FF] p-3.5">
                <div>
                  <span className="block text-[10px] font-bold uppercase text-[#6E748A]">
                    Precio Oficial en Recuérdalo
                  </span>
                  <strong className="text-xl font-black text-[#5C4EE5]">
                    {formatMXN(detallePaquete.precio_publico_final)}
                  </strong>
                </div>
                {detallePaquete.capacidad_sugerida && (
                  <span className="rounded-xl bg-white px-3 py-1.5 font-bold text-[#1E2235] shadow-2xs">
                    {detallePaquete.capacidad_sugerida}
                  </span>
                )}
              </div>

              {detallePaquete.incluye && (
                <div>
                  <h4 className="font-extrabold text-[#1E2235]">
                    ¿Qué incluye este paquete?
                  </h4>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-[#5B617A]">
                    {detallePaquete.incluye}
                  </p>
                </div>
              )}

              {detallePaquete.descripcion && (
                <div>
                  <h4 className="font-extrabold text-[#1E2235]">
                    Detalles y condiciones
                  </h4>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-[#5B617A]">
                    {detallePaquete.descripcion}
                  </p>
                </div>
              )}

              <p className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] font-semibold text-emerald-900">
                <BadgeCheck className="mr-1 inline h-4 w-4 text-[#059669]" />
                Atención directa por <strong>Recuerdalo.com.mx</strong>: nuestro equipo confirma la disponibilidad de la fecha para tu evento y coordina toda la entrega contigo.
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDetallePaquete(null)}
                className="w-full cursor-pointer rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-4 py-2.5 text-xs font-bold text-[#2D3047] sm:w-auto"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  const paq = detallePaquete;
                  setDetallePaquete(null);
                  abrirModalSolicitud(paq);
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5C4EE5] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#4B3DD6] sm:w-auto"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Solicitar este Paquete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SOLICITAR / APARTAR PAQUETE CON RECUÉRDALO */}
      {solicitudPaquete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D3047]/75 p-3 backdrop-blur-xs sm:p-4"
          onClick={() => !enviandoSolicitud && setSolicitudPaquete(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#DCE0F0] bg-white p-5 shadow-2xl sm:p-7"
          >
            {resultadoSolicitud ? (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-[#059669]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <span className="mt-3 inline-block rounded-full bg-[#ECEFFA] px-3 py-1 font-mono text-xs font-extrabold text-[#5C4EE5]">
                  Folio: {resultadoSolicitud.folio}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-[#1E2235]">
                  ¡Solicitud Recibida por Recuerdalo.com.mx!
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5B617A]">
                  Registramos tu interés en <strong>{solicitudPaquete.titulo}</strong>.
                  Nuestro equipo validará disponibilidad para tu fecha y se
                  comunicará contigo a la brevedad.
                </p>

                <div className="mt-5 flex flex-col gap-2.5">
                  {resultadoSolicitud.whatsappUrl && (
                    <a
                      href={resultadoSolicitud.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#047857]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span>Agilizar Atención por WhatsApp Oficial</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setSolicitudPaquete(null)}
                    className="w-full cursor-pointer rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] py-2.5 text-xs font-bold text-[#2D3047]"
                  >
                    Listo, volver al catálogo
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEnviarSolicitud}>
                <div className="flex items-start justify-between gap-3 border-b border-[#F0F2F8] pb-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C4EE5]">
                      SOLICITUD DE PAQUETE • {solicitudPaquete.folio_paquete}
                    </span>
                    <h3 className="text-base font-extrabold text-[#1E2235] sm:text-lg">
                      {solicitudPaquete.titulo}
                    </h3>
                    <p className="text-xs font-bold text-[#059669]">
                      Precio: {formatMXN(solicitudPaquete.precio_publico_final)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSolicitudPaquete(null)}
                    className="rounded-xl p-1.5 text-[#8E94A9] hover:bg-[#F0F2F8]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-4 space-y-3.5 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#2D3047]">
                        Tu Nombre *
                      </label>
                      <input
                        type="text"
                        required
                        value={solicitudForm.nombre_contacto}
                        onChange={(e) =>
                          setSolicitudForm((p) => ({
                            ...p,
                            nombre_contacto: e.target.value,
                          }))
                        }
                        placeholder="Ej. Ana Martínez"
                        className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#2D3047]">
                        Tu WhatsApp de Contacto *
                      </label>
                      <input
                        type="tel"
                        required
                        value={solicitudForm.telefono_organizador}
                        onChange={(e) =>
                          setSolicitudForm((p) => ({
                            ...p,
                            telefono_organizador: e.target.value,
                          }))
                        }
                        placeholder="Ej. 999 123 4567"
                        className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-bold text-[#2D3047]">
                        Fecha del Evento *
                      </label>
                      <input
                        type="date"
                        required
                        value={solicitudForm.fecha_evento}
                        onChange={(e) =>
                          setSolicitudForm((p) => ({
                            ...p,
                            fecha_evento: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold text-[#2D3047]">
                        Invitados Estimados
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={solicitudForm.invitados_estimados}
                        onChange={(e) =>
                          setSolicitudForm((p) => ({
                            ...p,
                            invitados_estimados: e.target.value,
                          }))
                        }
                        placeholder="Ej. 80"
                        className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#2D3047]">
                      Nombre o Tipo de tu Evento
                    </label>
                    <input
                      type="text"
                      value={solicitudForm.evento_nombre}
                      onChange={(e) =>
                        setSolicitudForm((p) => ({
                          ...p,
                          evento_nombre: e.target.value,
                        }))
                      }
                      placeholder="Ej. Cumpleaños de Mateo / Boda Civil"
                      className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-3.5 py-2.5 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-[#2D3047]">
                      Detalles o dudas sobre lo que necesitas (Opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={solicitudForm.mensaje_organizador}
                      onChange={(e) =>
                        setSolicitudForm((p) => ({
                          ...p,
                          mensaje_organizador: e.target.value,
                        }))
                      }
                      placeholder="Ej. Horario aproximado, colores de temática o si requieres entrega en salón..."
                      className="w-full rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] p-3 text-[#1E2235] outline-none focus:border-[#5C4EE5] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={enviandoSolicitud}
                    onClick={() => setSolicitudPaquete(null)}
                    className="w-full cursor-pointer rounded-xl border border-[#DCE0F0] bg-[#F7F8FC] px-4 py-2.5 text-xs font-bold text-[#2D3047] sm:w-auto"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoSolicitud}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5C4EE5] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#4B3DD6] disabled:opacity-60 sm:w-auto"
                  >
                    <Send className="h-4 w-4 shrink-0" />
                    <span>
                      {enviandoSolicitud
                        ? "Enviando solicitud..."
                        : "Enviar Solicitud a Recuérdalo"}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
