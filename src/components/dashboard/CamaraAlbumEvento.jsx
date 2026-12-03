import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Film,
  Flag,
  Hourglass,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  Lock,
  MapPin,
  Music,
  Palette,
  PartyPopper,
  Play,
  RefreshCw,
  Scissors,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import {
  getAlbumFotosEventoRequest,
  toggleCompartirAlbumEventoRequest,
  addFotoAlbumEventoRequest,
  updateFotoAlbumEventoRequest,
  deleteFotoAlbumEventoRequest,
  addReelAlbumEventoRequest,
  deleteReelAlbumEventoRequest,
  descargarAlbumZipEventoRequest,
  getAlbumPhotoUrl,
} from "../../api/eventos.js";
import {
  QUALITY_PRESETS,
  captureVideoFrameDual,
  optimizeImageFileDual,
  renderOverlayOnImageElementDual,
  generateOnTheFly2KBlob,
} from "../../utils/imageOptimizer.js";
import {
  OVERLAY_DESIGNS,
  drawPhotoOverlayOnCanvas,
} from "../../utils/photoOverlays.js";
import {
  REEL_DESIGNS,
  renderReelFrameOnCanvas,
  preloadImagesForReel,
  generateReelVideoBlobInMemory,
} from "../../utils/reelGenerator.js";

function formatShortDate(isoStr) {
  if (!isoStr) return "—";
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return String(isoStr).slice(0, 10);
    return d.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(isoStr).slice(0, 10);
  }
}

function formatDateTime(isoStr) {
  if (!isoStr) return "";
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("es-MX", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatAudioMinSec(totalSec) {
  const safe = Math.max(0, Number(totalSec) || 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function CamaraAlbumEvento({
  evento,
  onShowNotice,
  modoInvitado = false,
  onCloseModoInvitado,
  shortcutAction = null,
  onConsumeShortcut,
}) {
  const [loading, setLoading] = useState(true);
  const [fotos, setFotos] = useState([]);
  const [reels, setReels] = useState([]);
  const [compartirConInvitados, setCompartirConInvitados] = useState(
    Boolean(evento?.compartir_album_invitados)
  );
  const [togglingCompartir, setTogglingCompartir] = useState(false);
  const [guestActiveReel, setGuestActiveReel] = useState(null);
  const [photoQuality, setPhotoQuality] = useState("hd");
  const [totalMb, setTotalMb] = useState(0);
  const [retention, setRetention] = useState({
    retentionDays: 30,
    expiresAt: "",
    daysRemaining: 30,
    isExpired: false,
  });

  // Configuración del Overlay Automático por Evento (5 diseños + texto libre tomado del nombre del evento)
  const defaultMainText = String(evento?.nombre || "Mi Evento").trim();
  const defaultSubText = useMemo(() => {
    const datePart = evento?.fecha_evento
      ? formatShortDate(evento.fecha_evento)
      : "";
    const placePart = String(evento?.lugar || "").trim();
    if (datePart && placePart) return `${datePart} • ${placePart}`;
    return datePart || placePart || "Recuerdalo.com.mx";
  }, [evento?.fecha_evento, evento?.lugar]);

  const [overlayDesignId, setOverlayDesignId] = useState("none");
  const [overlayMainText, setOverlayMainText] = useState(defaultMainText);
  const [overlaySubText, setOverlaySubText] = useState(defaultSubText);
  const [overlayThirdText, setOverlayThirdText] = useState("");

  // Sincronizar texto por defecto cuando el usuario cambia de evento seleccionado
  useEffect(() => {
    if (!evento?.idevento) return;
    const storageKey = `recuerdalo_overlay_ev_${evento.idevento}`;
    try {
      const savedRaw = localStorage.getItem(storageKey);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        setOverlayDesignId(parsed.designId || "none");
        setOverlayMainText(
          parsed.mainText !== undefined ? parsed.mainText : defaultMainText
        );
        setOverlaySubText(
          parsed.subText !== undefined ? parsed.subText : defaultSubText
        );
        setOverlayThirdText(
          parsed.thirdText !== undefined ? parsed.thirdText : ""
        );
        return;
      }
    } catch {
      // Ignorar errores de localStorage
    }
    setOverlayDesignId("none");
    setOverlayMainText(defaultMainText);
    setOverlaySubText(defaultSubText);
    setOverlayThirdText("");
  }, [evento?.idevento, defaultMainText, defaultSubText]);

  // Guardar cambios de overlay en la sesión del evento actual
  useEffect(() => {
    if (!evento?.idevento) return;
    const storageKey = `recuerdalo_overlay_ev_${evento.idevento}`;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          designId: overlayDesignId,
          mainText: overlayMainText,
          subText: overlaySubText,
          thirdText: overlayThirdText,
        })
      );
    } catch {
      // Ignorar
    }
  }, [
    evento?.idevento,
    overlayDesignId,
    overlayMainText,
    overlaySubText,
    overlayThirdText,
  ]);

  const activeOverlayConfig = useMemo(
    () => ({
      designId: overlayDesignId,
      mainText: overlayMainText,
      subText: overlaySubText,
      thirdText: overlayThirdText,
      badgeText: evento?.tipo_evento || "RECUERDO OFICIAL",
      eventDate: evento?.fecha_evento || "",
      eventPlace: evento?.lugar || "",
    }),
    [
      overlayDesignId,
      overlayMainText,
      overlaySubText,
      overlayThirdText,
      evento?.tipo_evento,
      evento?.fecha_evento,
      evento?.lugar,
    ]
  );

  // Cámara en vivo (WebRTC)
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState("environment"); // "environment" | "user"
  const [cameraError, setCameraError] = useState("");
  const [captionText, setCaptionText] = useState("");
  const [capturing, setCapturing] = useState(false);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [cameraSavedNotice, setCameraSavedNotice] = useState("");
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [deletingPhotoId, setDeletingPhotoId] = useState(null);
  const [downloading2KId, setDownloading2KId] = useState(null);

  // Visor HD en pantalla completa (Lightbox de fotos del álbum)
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [visorOverlayId, setVisorOverlayId] = useState("none");
  const [visorLiveCanvasReady, setVisorLiveCanvasReady] = useState(false);
  const [applyingOverlayInVisor, setApplyingOverlayInVisor] = useState(false);

  // Creador flotante de Reels para Instagram / Redes Sociales (guardados en álbum con vigencia de 30 días)
  const [reelModalOpen, setReelModalOpen] = useState(false);
  const [reelDesignId, setReelDesignId] = useState(
    REEL_DESIGNS[0]?.id || "glam-pulse"
  );
  const [reelSelectedIds, setReelSelectedIds] = useState([]);
  const [reelDurationSec, setReelDurationSec] = useState(15); // 10s, 15s, 20s
  const [reelAudioFile, setReelAudioFile] = useState(null);
  const [reelAudioUrl, setReelAudioUrl] = useState("");
  const [reelAudioDurationSec, setReelAudioDurationSec] = useState(0);
  const [reelAudioStartSec, setReelAudioStartSec] = useState(0);
  const [reelAudioPlayheadSec, setReelAudioPlayheadSec] = useState(0);
  const [reelAudioPreviewPlaying, setReelAudioPreviewPlaying] = useState(false);
  const [liveReelPlaying, setLiveReelPlaying] = useState(false);
  const [activePreviewReel, setActivePreviewReel] = useState(null);
  const [reelGenerating, setReelGenerating] = useState(false);
  const [reelProgress, setReelProgress] = useState(0);
  const [deletingReelId, setDeletingReelId] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraSectionRef = useRef(null);
  const gallerySectionRef = useRef(null);
  const fileInputRef = useRef(null);
  const nativeCameraInputRef = useRef(null);
  const reelAudioInputRef = useRef(null);
  const reelAudioPlayerRef = useRef(null);
  const lightboxCanvasRef = useRef(null);
  const lightboxBaseImgRef = useRef(null);
  const reelPreviewCanvasRef = useRef(null);
  const reelPreviewSectionRef = useRef(null);
  const reelLoadedImagesRef = useRef([]);
  const liveReelStartRef = useRef(0);

  const handleSelectPreviewReel = (reel) => {
    setActivePreviewReel(reel);
    if (reel && typeof window !== "undefined" && window.innerWidth < 1024) {
      setTimeout(() => {
        reelPreviewSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }, 80);
    }
  };

  // Mostrar el scrollbar estilizado únicamente mientras el usuario está haciendo scroll
  const handleSmartScroll = (e) => {
    const el = e.currentTarget;
    if (!el) return;
    el.classList.add("is-scrolling");
    if (el._scrollHideTimer) {
      clearTimeout(el._scrollHideTimer);
    }
    el._scrollHideTimer = setTimeout(() => {
      el.classList.remove("is-scrolling");
    }, 850);
  };

  const notify = (msg) => {
    if (typeof onShowNotice === "function") {
      onShowNotice(msg);
    }
  };

  const activeLightboxPhoto =
    lightboxIndex !== null && fotos[lightboxIndex] ? fotos[lightboxIndex] : null;

  // Bloquear el scroll vertical del Dashboard mientras el Visor de Fotografías, el Creador de Reels o la Cámara en Pantalla Completa estén activos
  const isModalOverlayOpen =
    Boolean(activeLightboxPhoto) || reelModalOpen || cameraOpen;
  useEffect(() => {
    if (!isModalOverlayOpen || typeof document === "undefined") return undefined;

    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const mainEls = Array.from(document.querySelectorAll("main"));

    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyOverflow = bodyEl.style.overflow;
    const prevMainOverflows = mainEls.map((el) => el.style.overflow);

    htmlEl.style.overflow = "hidden";
    bodyEl.style.overflow = "hidden";
    mainEls.forEach((el) => {
      el.style.overflow = "hidden";
    });

    return () => {
      htmlEl.style.overflow = prevHtmlOverflow;
      bodyEl.style.overflow = prevBodyOverflow;
      mainEls.forEach((el, idx) => {
        el.style.overflow = prevMainOverflows[idx] || "";
      });
    };
  }, [isModalOverlayOpen]);

  const drawActivePhotoOnLightboxCanvas = (targetOverlayId) => {
    const canvas = lightboxCanvasRef.current;
    const baseImg = lightboxBaseImgRef.current;
    if (!canvas || !baseImg) return;

    const iw = Number(baseImg.naturalWidth || baseImg.width) || 1280;
    const ih = Number(baseImg.naturalHeight || baseImg.height) || 960;
    const maxPreviewSide = 1600;
    const scale =
      Math.max(iw, ih) > maxPreviewSide ? maxPreviewSide / Math.max(iw, ih) : 1;
    const cw = Math.max(1, Math.round(iw * scale));
    const ch = Math.max(1, Math.round(ih * scale));

    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (targetOverlayId === "club-party") {
      ctx.filter = "contrast(1.22) brightness(0.92) saturate(1.15)";
    } else if (targetOverlayId === "kinetic") {
      ctx.filter = "contrast(1.18) brightness(0.95) saturate(1.14)";
    } else if (targetOverlayId === "vortex") {
      ctx.filter = "contrast(1.26) brightness(0.92) saturate(0.42)";
    } else if (targetOverlayId === "color-veil") {
      ctx.filter = "contrast(1.16) brightness(0.95) saturate(1.12)";
    } else if (targetOverlayId === "haze") {
      ctx.filter = "contrast(1.08) brightness(0.95) saturate(0.88) sepia(0.14)";
    } else if (targetOverlayId === "prisma") {
      ctx.filter = "contrast(1.22) brightness(0.94) saturate(1.20)";
    } else if (targetOverlayId === "solstice") {
      ctx.filter = "contrast(1.16) brightness(0.96) saturate(1.14)";
    } else if (targetOverlayId === "shadows") {
      ctx.filter = "grayscale(100%) contrast(1.42) brightness(0.86)";
    } else if (targetOverlayId === "polar") {
      ctx.filter = "grayscale(100%) contrast(1.22) brightness(0.96)";
    } else if (targetOverlayId === "metro") {
      ctx.filter = "contrast(1.20) brightness(0.93) saturate(1.12)";
    }
    ctx.drawImage(baseImg, 0, 0, cw, ch);
    ctx.filter = "none";

    if (targetOverlayId && targetOverlayId !== "none") {
      drawPhotoOverlayOnCanvas(ctx, cw, ch, {
        ...activeOverlayConfig,
        designId: targetOverlayId,
      });
    }
  };

  // Cargar imagen base (origUrl) cuando se abre una foto en el Visor HD
  useEffect(() => {
    if (!activeLightboxPhoto) {
      lightboxBaseImgRef.current = null;
      setVisorLiveCanvasReady(false);
      return;
    }

    const initialOv =
      activeLightboxPhoto.overlayId && activeLightboxPhoto.overlayId !== "none"
        ? activeLightboxPhoto.overlayId
        : overlayDesignId;
    setVisorOverlayId(activeLightboxPhoto.overlayId || "none");
    setVisorLiveCanvasReady(false);

    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      lightboxBaseImgRef.current = img;
    };
    img.onerror = () => {
      // Respaldo a hdUrl si origUrl no estuviera disponible
      const fallbackImg = new window.Image();
      fallbackImg.crossOrigin = "anonymous";
      fallbackImg.onload = () => {
        lightboxBaseImgRef.current = fallbackImg;
      };
      fallbackImg.src = getAlbumPhotoUrl(activeLightboxPhoto.hdUrl);
    };
    img.src = getAlbumPhotoUrl(
      activeLightboxPhoto.origUrl || activeLightboxPhoto.hdUrl
    );
    void initialOv;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLightboxPhoto?.idFoto]);

  // Redibujar en tiempo real el lienzo del visor cuando cambia el texto o el overlay seleccionado en el visor
  useEffect(() => {
    if (!activeLightboxPhoto || !visorLiveCanvasReady) return;
    drawActivePhotoOnLightboxCanvas(visorOverlayId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    visorOverlayId,
    visorLiveCanvasReady,
    overlayMainText,
    overlaySubText,
    overlayThirdText,
    activeLightboxPhoto?.idFoto,
  ]);

  const handleSelectAndApplyOverlayInVisor = async (nextDesignId) => {
    if (!activeLightboxPhoto || !evento?.idevento) return;

    setVisorOverlayId(nextDesignId);
    setOverlayDesignId(nextDesignId);

    // Asegurar que la imagen base esté cargada para renderizar y guardar al instante
    let baseImg = lightboxBaseImgRef.current;
    if (!baseImg) {
      baseImg = await new Promise((resolve) => {
        const tempImg = new window.Image();
        tempImg.crossOrigin = "anonymous";
        tempImg.onload = () => resolve(tempImg);
        tempImg.onerror = () => resolve(null);
        tempImg.src = getAlbumPhotoUrl(
          activeLightboxPhoto.origUrl || activeLightboxPhoto.hdUrl
        );
      });
      if (baseImg) {
        lightboxBaseImgRef.current = baseImg;
      }
    }

    if (!baseImg) {
      notify("No se pudo cargar la imagen base para aplicar el overlay.");
      return;
    }

    // 1. Mostrar inmediatamente el overlay sobre la imagen activa en el visor
    setVisorLiveCanvasReady(true);
    setTimeout(() => {
      drawActivePhotoOnLightboxCanvas(nextDesignId);
    }, 0);

    // 2. Al mismo tiempo codificar y aplicar el overlay en la fotografía activa del álbum
    setApplyingOverlayInVisor(true);
    try {
      const targetConfig = {
        ...activeOverlayConfig,
        designId: nextDesignId,
      };
      const optimized = renderOverlayOnImageElementDual(
        baseImg,
        photoQuality,
        targetConfig
      );

      const { data } = await updateFotoAlbumEventoRequest(
        evento.idevento,
        activeLightboxPhoto.idFoto,
        {
          titulo: activeLightboxPhoto.titulo,
          hdDataUrl: optimized.hdDataUrl,
          thumbDataUrl: optimized.thumbDataUrl,
          overlayId: nextDesignId,
          width: optimized.width,
          height: optimized.height,
        }
      );

      if (data?.foto) {
        setFotos((prev) => {
          const next = prev.map((f) =>
            f.idFoto === data.foto.idFoto ? data.foto : f
          );
          const kbSum = next.reduce((acc, f) => acc + (f.sizeKb || 0), 0);
          setTotalMb(Number((kbSum / 1024).toFixed(2)));
          return next;
        });
      }

      const designObj = OVERLAY_DESIGNS.find((d) => d.id === nextDesignId);
      notify(
        nextDesignId === "none"
          ? "✓ Se restauró la fotografía original sin overlay."
          : `✨ Overlay «${designObj?.shortName || nextDesignId}» aplicado a la fotografía activa.`
      );
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo guardar el overlay en la fotografía activa."
      );
    } finally {
      setApplyingOverlayInVisor(false);
    }
  };

  const fetchAlbum = async () => {
    if (!evento?.idevento) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await getAlbumFotosEventoRequest(evento.idevento);
      setFotos(Array.isArray(data.fotos) ? data.fotos : []);
      setReels(Array.isArray(data.reels) ? data.reels : []);
      if (data.compartir_album_invitados !== undefined) {
        setCompartirConInvitados(Boolean(data.compartir_album_invitados));
      }
      setPhotoQuality(data.photoQuality || "hd");
      setTotalMb(Number(data.totalMb || 0));
      if (data.retention) {
        setRetention(data.retention);
      }
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo cargar el álbum de recuerdos de este evento."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleCompartirConInvitados = async () => {
    if (!evento?.idevento || togglingCompartir || modoInvitado) return;
    setTogglingCompartir(true);
    try {
      const nextVal = !compartirConInvitados;
      const { data } = await toggleCompartirAlbumEventoRequest(
        evento.idevento,
        nextVal
      );
      setCompartirConInvitados(Boolean(data.compartir_album_invitados));
      notify(
        data.message ||
          (data.compartir_album_invitados
            ? "✓ Fotos y Reels compartidos con los invitados que confirmaron asistencia."
            : "🔒 Se revocó el permiso de ver Fotos y Reels a los invitados.")
      );
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo actualizar el permiso para compartir fotos y reels."
      );
    } finally {
      setTogglingCompartir(false);
    }
  };

  useEffect(() => {
    setCompartirConInvitados(Boolean(evento?.compartir_album_invitados));
    fetchAlbum();
    return () => {
      stopCameraStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evento?.idevento]);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startCameraStream = async (desiredFacing = facingMode) => {
    setCameraError("");
    stopCameraStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Tu navegador requiere usar el botón de Cámara Nativa del dispositivo."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: desiredFacing },
          width: { ideal: 2560 },
          height: { ideal: 1920 },
        },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        "No se pudo acceder a la cámara en vivo. Verifica el permiso de cámara en tu navegador o usa el botón 'Cámara del Celular / Subir Foto'."
      );
    }
  };

  const handleToggleCameraOpen = async () => {
    if (cameraOpen) {
      stopCameraStream();
      setCameraOpen(false);
      return;
    }
    await startCameraStream(facingMode);
  };

  // Ejecutar acción directa desde los iconos de acceso rápido (Cámara en Vivo o Creador de Reel)
  useEffect(() => {
    if (!shortcutAction?.type || !evento?.idevento) return;

    if (shortcutAction.type === "camera") {
      setReelModalOpen(false);
      setLightboxIndex(null);
      if (!cameraOpen) {
        startCameraStream(facingMode);
      }
      setTimeout(() => {
        cameraSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 150);
      if (typeof onConsumeShortcut === "function") {
        onConsumeShortcut();
      }
      return;
    }

    if (shortcutAction.type === "reel" && !loading) {
      setLightboxIndex(null);
      if (cameraOpen) {
        stopCameraStream();
        setCameraOpen(false);
      }
      setReelSelectedIds((prev) =>
        prev.length > 0 ? prev : fotos.length > 0 ? [fotos[0].idFoto] : []
      );
      setActivePreviewReel(null);
      setReelModalOpen(true);
      if (typeof onConsumeShortcut === "function") {
        onConsumeShortcut();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shortcutAction?.ts, loading, evento?.idevento]);

  const handleSwitchCameraFacing = async () => {
    const nextFacing = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextFacing);
    if (cameraOpen) {
      await startCameraStream(nextFacing);
    }
  };

  const handleGoToGalleryFromCamera = () => {
    stopCameraStream();
    setCameraOpen(false);
    setTimeout(() => {
      gallerySectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  const handleCaptureFromLiveVideo = async () => {
    if (!videoRef.current || !evento?.idevento) return;
    setCapturing(true);
    setCameraFlash(true);
    setTimeout(() => setCameraFlash(false), 180);
    try {
      // Siempre capturar la fotografía en vivo limpia (sin overlay); los overlays los aplica el usuario después cuando lo desee
      const cleanCaptureConfig = {
        ...activeOverlayConfig,
        designId: "none",
      };
      const optimized = captureVideoFrameDual(
        videoRef.current,
        photoQuality,
        cleanCaptureConfig
      );
      const { data } = await addFotoAlbumEventoRequest(evento.idevento, {
        titulo:
          captionText.trim() ||
          overlayMainText.trim() ||
          `Recuerdo · ${evento.nombre}`,
        autor: "Anfitrión",
        hdDataUrl: optimized.hdDataUrl,
        thumbDataUrl: optimized.thumbDataUrl,
        origDataUrl: optimized.origDataUrl,
        overlayId: "none",
        width: optimized.width,
        height: optimized.height,
      });

      if (data?.foto) {
        setFotos((prev) => {
          const next = [data.foto, ...prev];
          const kbSum = next.reduce((acc, f) => acc + (f.sizeKb || 0), 0);
          setTotalMb(Number((kbSum / 1024).toFixed(2)));
          return next;
        });
      }
      if (data?.retention) {
        setRetention(data.retention);
      }
      setCaptionText("");
      setCameraSavedNotice("✓ ¡Foto guardada en la Galería!");
      setTimeout(() => setCameraSavedNotice(""), 2400);
      notify("📸 ¡Fotografía capturada en Alta Definición! Puedes aplicarle un overlay cuando gustes al abrirla en la galería.");
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "Error al capturar y guardar la fotografía."
      );
    } finally {
      setCapturing(false);
    }
  };

  const handleFilesSelected = async (e) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = "";
    if (fileList.length === 0 || !evento?.idevento) return;

    setUploadingFiles(true);
    let uploadedCount = 0;

    try {
      const cleanUploadConfig = {
        ...activeOverlayConfig,
        designId: "none",
      };
      for (const file of fileList) {
        const optimized = await optimizeImageFileDual(
          file,
          photoQuality,
          cleanUploadConfig
        );
        const cleanFileName = String(file.name || "")
          .replace(/\.[^/.]+$/, "")
          .replace(/[_-]+/g, " ")
          .trim();

        const { data } = await addFotoAlbumEventoRequest(evento.idevento, {
          titulo:
            captionText.trim() ||
            cleanFileName ||
            overlayMainText.trim() ||
            `Recuerdo · ${evento.nombre}`,
          autor: "Anfitrión",
          hdDataUrl: optimized.hdDataUrl,
          thumbDataUrl: optimized.thumbDataUrl,
          origDataUrl: optimized.origDataUrl,
          overlayId: "none",
          width: optimized.width,
          height: optimized.height,
        });

        if (data?.foto) {
          uploadedCount++;
          setFotos((prev) => {
            const next = [data.foto, ...prev];
            const kbSum = next.reduce((acc, f) => acc + (f.sizeKb || 0), 0);
            setTotalMb(Number((kbSum / 1024).toFixed(2)));
            return next;
          });
          setReelSelectedIds((prev) =>
            prev.includes(data.foto.idFoto) ? prev : [...prev, data.foto.idFoto]
          );
        }
        if (data?.retention) {
          setRetention(data.retention);
        }
      }
      setCaptionText("");
      notify(
        uploadedCount === 1
          ? "✓ Fotografía optimizada en HD con tu diseño y agregada al álbum."
          : `✓ ${uploadedCount} fotografías optimizadas en HD y agregadas al álbum.`
      );
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "Ocurrió un error al procesar o subir las fotografías."
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleDeletePhoto = async (foto) => {
    if (!evento?.idevento || !foto?.idFoto) return;
    setDeletingPhotoId(foto.idFoto);
    try {
      await deleteFotoAlbumEventoRequest(evento.idevento, foto.idFoto);
      setFotos((prev) => {
        const next = prev.filter((f) => f.idFoto !== foto.idFoto);
        const kbSum = next.reduce((acc, f) => acc + (f.sizeKb || 0), 0);
        setTotalMb(Number((kbSum / 1024).toFixed(2)));
        return next;
      });
      if (lightboxIndex !== null) {
        setLightboxIndex(null);
      }
      notify("🗑️ Fotografía eliminada del álbum del evento.");
    } catch (err) {
      notify(
        err.response?.data?.message || "No se pudo eliminar la fotografía."
      );
    } finally {
      setDeletingPhotoId(null);
    }
  };

  const handleDownloadSinglePhoto = async (foto, idx = 0) => {
    try {
      const fullUrl = getAlbumPhotoUrl(foto.hdUrl);
      const response = await fetch(fullUrl);
      const blob = await response.blob();
      const ext = blob.type.includes("webp")
        ? "webp"
        : blob.type.includes("png")
        ? "png"
        : "jpg";
      const safeName = String(foto.titulo || `Recuerdo_${idx + 1}`)
        .replace(/[^a-zA-Z0-9_-]+/g, "_")
        .slice(0, 40);
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `${safeName}_HD.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(getAlbumPhotoUrl(foto.hdUrl), "_blank", "noopener,noreferrer");
    }
  };

  // Conversión y descarga instantánea en 2K (2560px) en memoria RAM del navegador (sin guardar en BD ni servidor)
  const handleDownloadPhoto2K = async (
    foto,
    idx = 0,
    overrideOverlayId = null
  ) => {
    if (!foto?.idFoto) return;
    setDownloading2KId(foto.idFoto);
    try {
      const effectiveOverlayId =
        overrideOverlayId !== null
          ? overrideOverlayId
          : foto.overlayId || "none";

      // Si tiene un overlay activo, usamos origUrl (base limpia) para redibujar el overlay vectorial en 2K nativo (2560px)
      const useCleanBase =
        Boolean(foto.origUrl) && effectiveOverlayId !== "none";
      const sourceUrl = getAlbumPhotoUrl(
        useCleanBase ? foto.origUrl : foto.hdUrl
      );
      const overlayFor2K = useCleanBase
        ? { ...activeOverlayConfig, designId: effectiveOverlayId }
        : { designId: "none" };

      const res = await generateOnTheFly2KBlob(sourceUrl, overlayFor2K);
      const safeName = String(foto.titulo || `Recuerdo_${idx + 1}`)
        .replace(/[^a-zA-Z0-9_-]+/g, "_")
        .slice(0, 40);

      const blobUrl = URL.createObjectURL(res.blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `${safeName}_2K_${res.width}x${res.height}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Liberar inmediatamente la memoria temporal del navegador
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);

      notify(
        `✨ Foto convertida al vuelo a 2K (${res.width}×${res.height}px) y descargada sin ocupar espacio en servidor.`
      );
    } catch {
      notify("No se pudo convertir la fotografía a 2K en este momento.");
    } finally {
      setDownloading2KId(null);
    }
  };

  const handleDownloadZip = async () => {
    if (!evento?.idevento || fotos.length === 0) return;
    setDownloadingZip(true);
    try {
      const response = await descargarAlbumZipEventoRequest(evento.idevento);
      const blob = new Blob([response.data], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const safeEventName = String(evento.nombre || `Evento_${evento.idevento}`)
        .replace(/[^a-zA-Z0-9_-]+/g, "_")
        .slice(0, 40);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Album_Recuerdos_${safeEventName}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify(
        "⬇️ Descarga del álbum completo (.ZIP) en Alta Definición iniciada."
      );
    } catch (err) {
      notify(
        err.response?.data?.message ||
          "No se pudo generar el archivo .ZIP del álbum."
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  // ===========================================================================
  // CREADOR DE REELS 9:16 PARA INSTAGRAM (GUARDADOS EN EL ÁLBUM CON VIGENCIA DE 30 DÍAS)
  // ===========================================================================
  const handleOpenReelCreator = () => {
    // Al entrar al creador de Reels, seleccionar únicamente la primera fotografía por defecto si existe
    setReelSelectedIds(fotos.length > 0 ? [fotos[0].idFoto] : []);
    setActivePreviewReel(null);
    setReelModalOpen(true);
  };

  const handleRemoveReelAudio = (silent = false) => {
    if (reelAudioPlayerRef.current) {
      try {
        reelAudioPlayerRef.current.pause();
      } catch {
        // Ignorar
      }
    }
    if (reelAudioUrl) {
      URL.revokeObjectURL(reelAudioUrl);
    }
    setReelAudioFile(null);
    setReelAudioUrl("");
    setReelAudioDurationSec(0);
    setReelAudioStartSec(0);
    setReelAudioPlayheadSec(0);
    setReelAudioPreviewPlaying(false);
    if (reelAudioInputRef.current) {
      reelAudioInputRef.current.value = "";
    }
    if (!silent) {
      notify("🔇 Se quitó el archivo de audio del Reel.");
    }
  };

  const maxReelAudioStartSec = useMemo(() => {
    const songDur = Number(reelAudioDurationSec) || 0;
    const reelDur = Number(reelDurationSec) || 15;
    if (songDur <= 0) return 0;
    if (songDur > reelDur) {
      return Math.max(0, Math.floor((songDur - reelDur) * 10) / 10);
    }
    return Math.max(0, Math.floor((songDur - 0.5) * 10) / 10);
  }, [reelAudioDurationSec, reelDurationSec]);

  const handleSelectReelAudioStart = (nextVal, seekPlayer = true) => {
    const numeric = Math.max(0, Number(nextVal) || 0);
    const clamped =
      maxReelAudioStartSec > 0
        ? Math.min(numeric, maxReelAudioStartSec)
        : numeric;
    const rounded = Math.round(clamped * 2) / 2;
    setReelAudioStartSec(rounded);
    setReelAudioPlayheadSec(rounded);
    if (seekPlayer && reelAudioPlayerRef.current) {
      try {
        reelAudioPlayerRef.current.currentTime = rounded;
      } catch {
        // Ignorar
      }
    }
  };

  const handleTogglePreviewAudioSegment = () => {
    const player = reelAudioPlayerRef.current;
    if (!player) return;
    if (reelAudioPreviewPlaying) {
      player.pause();
      try {
        player.currentTime = reelAudioStartSec;
      } catch {
        // Ignorar
      }
      setReelAudioPreviewPlaying(false);
      setLiveReelPlaying(false);
      setReelAudioPlayheadSec(reelAudioStartSec);
      return;
    }
    try {
      player.currentTime = reelAudioStartSec;
      setReelAudioPlayheadSec(reelAudioStartSec);
      liveReelStartRef.current = performance.now();
      player
        .play()
        .then(() => setReelAudioPreviewPlaying(true))
        .catch(() => {
          setReelAudioPreviewPlaying(false);
          setReelAudioPlayheadSec(reelAudioStartSec);
        });
    } catch {
      setReelAudioPreviewPlaying(false);
      setReelAudioPlayheadSec(reelAudioStartSec);
    }
  };

  const handleToggleLiveReelPreview = () => {
    setActivePreviewReel(null);
    const player = reelAudioPlayerRef.current;

    if (liveReelPlaying) {
      setLiveReelPlaying(false);
      if (player) {
        player.pause();
        try {
          player.currentTime = reelAudioStartSec;
        } catch {
          // Ignorar
        }
      }
      setReelAudioPreviewPlaying(false);
      setReelAudioPlayheadSec(reelAudioStartSec);
      return;
    }

    liveReelStartRef.current = performance.now();
    setLiveReelPlaying(true);

    if (player && reelAudioUrl) {
      try {
        player.currentTime = reelAudioStartSec;
        setReelAudioPlayheadSec(reelAudioStartSec);
        player
          .play()
          .then(() => setReelAudioPreviewPlaying(true))
          .catch(() => setReelAudioPreviewPlaying(false));
      } catch {
        setReelAudioPreviewPlaying(false);
      }
    }
  };

  // Avance automático fluido de la marca de tiempo y contador al escuchar el tramo, regresando al inicio elegido al detenerse
  useEffect(() => {
    if (!reelAudioPreviewPlaying && !liveReelPlaying) return undefined;
    let rafId = null;

    const syncPlayhead = () => {
      const player = reelAudioPlayerRef.current;
      const reelDurSec = Number(reelDurationSec) || 15;

      if (player && !player.paused && reelAudioPreviewPlaying) {
        const cur = Number(player.currentTime) || 0;
        const endLimit = reelAudioStartSec + reelDurSec;
        const totalDur = Number(player.duration) || 9999;

        if (cur >= endLimit || cur >= totalDur - 0.05) {
          player.pause();
          try {
            player.currentTime = reelAudioStartSec;
          } catch {
            // Ignorar
          }
          setReelAudioPreviewPlaying(false);
          setLiveReelPlaying(false);
          setReelAudioPlayheadSec(reelAudioStartSec);
          return;
        }
        setReelAudioPlayheadSec(cur);
      } else if (liveReelPlaying && !reelAudioPreviewPlaying) {
        const elapsedSec =
          (performance.now() - (liveReelStartRef.current || performance.now())) /
          1000;
        if (elapsedSec >= reelDurSec) {
          setLiveReelPlaying(false);
          return;
        }
      }
      rafId = window.requestAnimationFrame(syncPlayhead);
    };

    rafId = window.requestAnimationFrame(syncPlayhead);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reelAudioPreviewPlaying, liveReelPlaying, reelAudioStartSec, reelDurationSec]);

  const handleToggleReelPhoto = (idFoto) => {
    setActivePreviewReel(null);
    setReelSelectedIds((prev) => {
      const next = prev.includes(idFoto)
        ? prev.filter((id) => id !== idFoto)
        : [...prev, idFoto];
      if (next.length === 0 && reelAudioFile) {
        handleRemoveReelAudio(true);
      }
      return next;
    });
  };

  const handleClickSelectReelAudio = () => {
    if (reelSelectedIds.length === 0) {
      notify(
        "⚠️ Primero debes seleccionar al menos una fotografía en el Paso 2 para poder subir audio al Reel."
      );
      return;
    }
    reelAudioInputRef.current?.click();
  };

  const handleReelAudioFileChange = (e) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = "";
    if (!file) return;

    // Validación estricta: no permitir subir audio si no hay fotografías seleccionadas
    if (reelSelectedIds.length === 0) {
      notify(
        "⚠️ Primero debes seleccionar al menos una fotografía en el Paso 2 para poder subir audio al Reel."
      );
      return;
    }

    if (
      !String(file.type || "").startsWith("audio/") &&
      !/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(file.name || "")
    ) {
      notify(
        "⚠️ Selecciona un archivo de audio válido (.mp3, .m4a, .wav u .ogg)."
      );
      return;
    }

    if (reelAudioUrl) {
      URL.revokeObjectURL(reelAudioUrl);
    }
    const nextUrl = URL.createObjectURL(file);
    setReelAudioFile(file);
    setReelAudioUrl(nextUrl);
    setReelAudioDurationSec(0);
    setReelAudioStartSec(0);
    setReelAudioPlayheadSec(0);
    setReelAudioPreviewPlaying(false);
    setActivePreviewReel(null);
    notify(`🎵 Audio «${file.name}» listo para integrarse en tu Reel.`);
  };

  const computedSlideDurationMs = useMemo(() => {
    const count = Math.max(1, reelSelectedIds.length);
    return Math.max(500, ((Number(reelDurationSec) || 15) * 1000) / count);
  }, [reelDurationSec, reelSelectedIds.length]);

  const activeReelAudioTitle = useMemo(() => {
    if (!reelAudioFile?.name) return "";
    return String(reelAudioFile.name).replace(/\.[^.]+$/, "");
  }, [reelAudioFile]);

  // Precargar imágenes seleccionadas y animar la vista previa 9:16 en tiempo real cuando el modal esté abierto
  useEffect(() => {
    if (!reelModalOpen || activePreviewReel) return;

    let cancelled = false;
    let rafId = null;

    const selectedPhotos = reelSelectedIds
      .map((id) => fotos.find((f) => f.idFoto === id))
      .filter(Boolean);

    const urls = selectedPhotos.map((f) =>
      getAlbumPhotoUrl(f.hdUrl || f.thumbUrl)
    );

    preloadImagesForReel(urls).then((imgs) => {
      if (cancelled) return;
      reelLoadedImagesRef.current = imgs;

      const start = performance.now();
      liveReelStartRef.current = start;
      const loop = (now) => {
        if (cancelled) return;
        const canvas = reelPreviewCanvasRef.current;
        if (canvas) {
          const pw = 360;
          const ph = 640;
          if (canvas.width !== pw) canvas.width = pw;
          if (canvas.height !== ph) canvas.height = ph;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const baseStart = liveReelStartRef.current || start;
            renderReelFrameOnCanvas(ctx, pw, ph, {
              images: reelLoadedImagesRef.current,
              elapsedMs: Math.max(0, now - baseStart),
              slideDurationMs: computedSlideDurationMs,
              designId: reelDesignId,
              mainText: overlayMainText || defaultMainText,
              subText: overlaySubText || defaultSubText,
              tagText:
                overlayThirdText || evento?.tipo_evento || "RECUERDO OFICIAL",
              audioTitle: activeReelAudioTitle,
            });
          }
        }
        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    reelModalOpen,
    activePreviewReel,
    reelSelectedIds,
    reelDesignId,
    computedSlideDurationMs,
    overlayMainText,
    overlaySubText,
    overlayThirdText,
    defaultMainText,
    defaultSubText,
    evento?.tipo_evento,
    activeReelAudioTitle,
    fotos,
  ]);

  const handleGenerateAndSaveReel = async () => {
    if (reelSelectedIds.length === 0) {
      notify("Selecciona al menos una fotografía en miniatura para crear tu Reel.");
      return;
    }

    if (reelAudioPlayerRef.current) {
      try {
        reelAudioPlayerRef.current.pause();
      } catch {
        // Ignorar
      }
    }
    setReelAudioPreviewPlaying(false);
    setLiveReelPlaying(false);
    setReelGenerating(true);
    setReelProgress(0);

    let generatedLocalVideoUrl = "";
    let generatedThumbDataUrl = "";
    let generatedReelTitle = "";
    let generatedSizeKb = 0;
    let generatedExt = "webm";
    let generatedPhotosCount = 0;

    try {
      const selectedPhotos = reelSelectedIds
        .map((id) => fotos.find((f) => f.idFoto === id))
        .filter(Boolean);

      const hdUrls = selectedPhotos.map((f) =>
        getAlbumPhotoUrl(f.hdUrl || f.thumbUrl)
      );
      const imgs = await preloadImagesForReel(hdUrls);
      if (!imgs.length) {
        throw new Error(
          "No se pudieron cargar las fotografías seleccionadas para el Reel."
        );
      }

      generatedPhotosCount = imgs.length;
      const designObj = REEL_DESIGNS.find((d) => d.id === reelDesignId);
      const { blob, ext, videoDataUrl, thumbDataUrl } =
        await generateReelVideoBlobInMemory({
          images: imgs,
          designId: reelDesignId,
          totalDurationSec: reelDurationSec,
          mainText: overlayMainText || defaultMainText,
          subText: overlaySubText || defaultSubText,
          tagText: overlayThirdText || evento?.tipo_evento || "RECUERDO OFICIAL",
          audioFile: reelAudioFile,
          audioStartSec: reelAudioStartSec,
          audioTitle: activeReelAudioTitle,
          width: 720,
          height: 1280,
          fps: 30,
          onProgress: (pct) => setReelProgress(pct),
        });

      generatedLocalVideoUrl = blob ? URL.createObjectURL(blob) : "";
      generatedThumbDataUrl = thumbDataUrl || "";
      generatedSizeKb = Math.max(1, Math.round((blob?.size || 0) / 1024));
      generatedExt = ext || "webm";
      generatedReelTitle = `${designObj?.shortName || "Reel"} · ${reelDurationSec}s (${imgs.length} fotos)${
        reelAudioFile ? " 🎵" : ""
      }`;

      const { data } = await addReelAlbumEventoRequest(evento.idevento, {
        titulo: generatedReelTitle,
        videoDataUrl,
        thumbDataUrl,
        designId: reelDesignId,
        durationSec: reelDurationSec,
        photosCount: imgs.length,
        width: 720,
        height: 1280,
      });

      const savedReel = data?.reel
        ? {
            ...data.reel,
            localVideoUrl: generatedLocalVideoUrl,
            localThumbUrl: generatedThumbDataUrl,
          }
        : {
            idReel: `local_${Date.now()}`,
            idevento: evento.idevento,
            titulo: generatedReelTitle,
            designId: reelDesignId,
            durationSec: reelDurationSec,
            photosCount: generatedPhotosCount,
            sizeKb: generatedSizeKb,
            ext: generatedExt,
            localVideoUrl: generatedLocalVideoUrl,
            localThumbUrl: generatedThumbDataUrl,
            videoUrl: "",
            thumbUrl: "",
          };

      setReels((prev) => {
        const next = [savedReel, ...prev];
        const kbFotos = fotos.reduce((acc, f) => acc + (f.sizeKb || 0), 0);
        const kbReels = next.reduce((acc, r) => acc + (r.sizeKb || 0), 0);
        setTotalMb(Number(((kbFotos + kbReels) / 1024).toFixed(2)));
        return next;
      });
      setActivePreviewReel(savedReel);

      if (data?.retention) {
        setRetention(data.retention);
      }

      notify(
        `🎬 ¡Reel de ${reelDurationSec}s (${imgs.length} fotos) creado, guardado en "Reels Creados" y listo para reproducirse en la vista previa!`
      );
    } catch (err) {
      if (generatedLocalVideoUrl) {
        const fallbackReel = {
          idReel: `local_${Date.now()}`,
          idevento: evento.idevento,
          titulo: generatedReelTitle || `Reel · ${reelDurationSec}s`,
          designId: reelDesignId,
          durationSec: reelDurationSec,
          photosCount: generatedPhotosCount || reelSelectedIds.length,
          sizeKb: generatedSizeKb,
          ext: generatedExt,
          localVideoUrl: generatedLocalVideoUrl,
          localThumbUrl: generatedThumbDataUrl,
          videoUrl: "",
          thumbUrl: "",
        };
        setReels((prev) => [fallbackReel, ...prev]);
        setActivePreviewReel(fallbackReel);
        notify(
          `🎬 ¡Reel creado y agregado a "Reels Creados"! Puedes reproducirlo en la vista previa o descargarlo.`
        );
      } else {
        notify(
          err.response?.data?.message ||
            err?.message ||
            "No se pudo generar o guardar el Reel en este momento."
        );
      }
    } finally {
      setReelGenerating(false);
      setReelProgress(0);
    }
  };

  const handleDownloadSavedReel = async (reel, idx = 0) => {
    const safeEventName = String(evento?.nombre || "Evento")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .slice(0, 32);
    const ext =
      reel.ext ||
      (String(reel.filename || "").endsWith(".mp4") ? "mp4" : "webm");
    const downloadName = `Reel_${safeEventName}_${idx + 1}_${reel.durationSec || 15}s.${ext}`;

    if (reel.localVideoUrl) {
      const a = document.createElement("a");
      a.href = reel.localVideoUrl;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      notify(`⬇️ Descargando Reel (${reel.durationSec || 15}s)...`);
      return;
    }

    try {
      const url = `${getAlbumPhotoUrl(reel.videoUrl)}?download=1`;
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      notify(`⬇️ Descargando Reel (${reel.durationSec || 15}s)...`);
    } catch {
      const a = document.createElement("a");
      a.href = `${getAlbumPhotoUrl(reel.videoUrl)}?download=1`;
      a.download = reel.filename || downloadName;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  const handleDeleteSavedReel = async (reel) => {
    if (!evento?.idevento || !reel?.idReel) return;
    setDeletingReelId(reel.idReel);
    try {
      if (!String(reel.idReel).startsWith("local_")) {
        await deleteReelAlbumEventoRequest(evento.idevento, reel.idReel);
      }
      if (reel.localVideoUrl) {
        URL.revokeObjectURL(reel.localVideoUrl);
      }
      if (activePreviewReel?.idReel === reel.idReel) {
        setActivePreviewReel(null);
      }
      setReels((prev) => {
        const next = prev.filter((r) => r.idReel !== reel.idReel);
        const kbFotos = fotos.reduce((acc, f) => acc + (f.sizeKb || 0), 0);
        const kbReels = next.reduce((acc, r) => acc + (r.sizeKb || 0), 0);
        setTotalMb(Number(((kbFotos + kbReels) / 1024).toFixed(2)));
        return next;
      });
      notify("🗑️ Reel eliminado del álbum del evento.");
    } catch (err) {
      notify(
        err.response?.data?.message || "No se pudo eliminar el Reel."
      );
    } finally {
      setDeletingReelId(null);
    }
  };

  if (!evento?.idevento) {
    return (
      <div className="rounded-[24px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-6 text-center text-[#1B254B] shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_16px_40px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-10">
        <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-white/85 bg-white/85 text-[#6D28D9] shadow-sm">
          <Camera className="h-8 w-8 shrink-0" />
        </span>
        <h3 className="mt-3 text-lg font-extrabold text-[#1B254B]">
          Guarda primero tu evento para activar su Álbum de Fotografías HD
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#4E5A78]">
          Cada evento cuenta con su propio álbum de recuerdos independiente con
          toma de fotos ilimitada en Alta Definición.
        </p>
      </div>
    );
  }

  const activePreset =
    QUALITY_PRESETS[photoQuality] || QUALITY_PRESETS.hd;

  return (
    <div className="space-y-5 text-[#1B254B] sm:space-y-6">
      {/* Input oculto para subir una o múltiples fotos de galería */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />
      {/* Input oculto de respaldo para cámara nativa en móviles */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* =====================================================================
          1. CABECERA DEL ÁLBUM DEL EVENTO + ACCIONES DE CÁMARA Y DESCARGA
         ===================================================================== */}
      <div className="rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-6">
        <div className="flex flex-col gap-4">
          {/* Fila 1 y 2: Insignias superiores, Título y Descripción a ancho completo */}
          <div className="min-w-0 w-full">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {modoInvitado && typeof onCloseModoInvitado === "function" && (
                <button
                  type="button"
                  onClick={onCloseModoInvitado}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-3.5 py-1.5 text-[10px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.38)] active:translate-y-0 active:scale-[0.98] sm:text-[11px]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  <span>Volver a Mis Invitaciones</span>
                </button>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-extrabold text-[#059669] sm:px-3 sm:text-[11px]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                {modoInvitado ? (
                  <span className="inline-flex items-center gap-1">
                    <PartyPopper className="h-3.5 w-3.5 shrink-0" />
                    <span>Compartido por el Anfitrión</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <InfinityIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>Fotos Ilimitadas</span>
                  </span>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-[#F3E8FF] px-2.5 py-1 text-[10px] font-extrabold text-[#6D28D9] sm:px-3 sm:text-[11px]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{activePreset.label.split("(")[0].trim()}</span>
              </span>
              <span className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#4E5A78] sm:px-3 sm:text-[11px]">
                <Camera className="h-3.5 w-3.5 shrink-0 text-[#1652F0]" />
                <span>
                  {fotos.length} {fotos.length === 1 ? "foto" : "fotos"}
                </span>
                <span>·</span>
                <Film className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                <span>
                  {reels.length} {reels.length === 1 ? "reel" : "reels"} ({totalMb}{" "}
                  MB)
                </span>
              </span>
            </div>

            <h2 className="mt-2.5 flex items-center gap-2 break-words text-lg font-extrabold tracking-tight text-[#1B254B] sm:text-xl lg:text-2xl">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/85 bg-white/85 text-[#6D28D9] shadow-2xs">
                <Camera className="h-5 w-5 shrink-0" />
              </span>
              <span className="min-w-0 break-words">
                {modoInvitado
                  ? `Fotos y Reels del Evento — ${evento.nombre}`
                  : `Cámara y Álbum de Recuerdos — ${evento.nombre}`}
              </span>
            </h2>
            {modoInvitado && (
              <p className="mt-1 text-xs leading-relaxed text-[#4E5A78]">
                El anfitrión de este evento te otorgó permiso para ver y descargar en Alta Definición las fotografías y reels oficiales por haber confirmado tu invitación.
              </p>
            )}
          </div>

          {/* Fila Inferior: Botones de Acción Rectangulares con Hover (#6D28D9 -> #4338CA) */}
          <div className="grid grid-cols-1 gap-2.5 border-t border-white/75 pt-3.5 min-[420px]:grid-cols-2 sm:flex sm:flex-row sm:flex-wrap sm:items-center">
            {!modoInvitado && (
              <>
                <label
                  className={`inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-none border px-4 py-2.5 text-xs font-semibold transition-all duration-200 select-none min-[420px]:col-span-2 sm:col-span-1 sm:w-auto ${
                    compartirConInvitados
                      ? "border-[#6D28D9] bg-[#F5F3FF]/90 text-[#6D28D9] shadow-2xs hover:bg-white"
                      : "border-white/85 bg-white/80 text-[#1B254B] hover:-translate-y-0.5 hover:border-[#6D28D9] hover:bg-white hover:text-[#6D28D9]"
                  } ${togglingCompartir ? "cursor-wait opacity-70" : ""}`}
                  title="Otorga o revoca el permiso para que los invitados con asistencia confirmada vean las fotos y reels en su sección Mis Invitaciones"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(compartirConInvitados)}
                    disabled={togglingCompartir}
                    onChange={handleToggleCompartirConInvitados}
                    className="h-4 w-4 shrink-0 cursor-pointer rounded border-white/80 accent-[#6D28D9] disabled:cursor-wait"
                  />
                  <span>Compartir Fotos y Reels a invitados</span>
                </label>

                <button
                  type="button"
                  onClick={handleToggleCameraOpen}
                  className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] sm:w-auto ${
                    cameraOpen
                      ? "bg-rose-600 hover:bg-rose-700 hover:shadow-[0_10px_22px_rgba(225,29,72,0.35)]"
                      : "bg-[#6D28D9] hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)]"
                  }`}
                >
                  {cameraOpen ? (
                    <>
                      <X className="h-4 w-4 shrink-0" />
                      <span>Cerrar Cámara</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4 shrink-0" />
                      <span>Abrir Cámara en Vivo</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  disabled={uploadingFiles}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:hidden"
                >
                  <Smartphone className="h-4 w-4 shrink-0" />
                  <span>Cámara del Celular</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFiles}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-auto"
                >
                  {uploadingFiles ? (
                    <>
                      <Hourglass className="h-4 w-4 shrink-0" />
                      <span>Procesando HD...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 shrink-0" />
                      <span>Subir Foto(s)</span>
                    </>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={downloadingZip || fotos.length === 0}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 sm:w-auto"
            >
              {downloadingZip ? (
                <>
                  <Hourglass className="h-4 w-4 shrink-0" />
                  <span>Empaquetando .ZIP...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Descargar Álbum (.ZIP)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mensaje de error de cámara si el navegador bloqueó el permiso */}
        {cameraError && (
          <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs text-rose-700 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2 font-medium">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{cameraError}</span>
            </span>
            <button
              type="button"
              onClick={() => nativeCameraInputRef.current?.click()}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA]"
            >
              <Smartphone className="h-3.5 w-3.5 shrink-0" />
              <span>Abrir Cámara Nativa / Elegir Foto</span>
            </button>
          </div>
        )}

        {/* =====================================================================
            3. CÁMARA EN VIVO EN PANTALLA COMPLETA (TOMA LIMPIA EN HD CON TOMAR FOTO, IR A GALERÍA Y CERRAR)
           ===================================================================== */}
        {cameraOpen && (
          createPortal(
<div
            ref={cameraSectionRef}
            className="fixed inset-0 z-[70] flex h-[100dvh] w-screen flex-col justify-between overflow-hidden bg-black text-white overscroll-none select-none"
          >
            {/* Video en vivo ocupando toda la pantalla en móvil y tablet (object-cover) y centrado en escritorio */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 h-full w-full object-cover lg:object-contain"
            />

            {/* Destello blanco de obturador al tomar la fotografía */}
            {cameraFlash && (
              <div className="pointer-events-none absolute inset-0 z-30 bg-white/80 transition-opacity duration-150" />
            )}

            {/* Barra Superior Flotante (Indicador HD, Girar Cámara y Cerrar) */}
            <div className="relative z-20 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-3.5 pt-[max(0.9rem,env(safe-area-inset-top))] pb-5 sm:px-6 sm:pt-5">
              <div className="flex min-w-0 items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur-md">
                <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#38CB89]" />
                <span className="truncate text-[11px] font-extrabold uppercase tracking-wider text-white sm:text-xs">
                  Cámara HD · {evento.nombre}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleSwitchCameraFacing}
                  className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-2 text-xs font-extrabold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95 sm:px-4"
                  title="Cambiar entre cámara trasera y frontal"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {facingMode === "environment" ? "Frontal" : "Trasera"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleCameraOpen}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-[#F25767] active:scale-95 sm:h-10 sm:w-10"
                  title="Cerrar cámara"
                  aria-label="Cerrar cámara"
                >
                  <X className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Aviso flotante central cuando se guarda una foto */}
            {cameraSavedNotice && (
              <div className="pointer-events-none relative z-20 mx-auto rounded-full border border-[#38CB89]/50 bg-black/75 px-4 py-2 text-xs font-extrabold text-[#3CE7B6] shadow-lg backdrop-blur-md sm:text-sm">
                {cameraSavedNotice}
              </div>
            )}

            {/* Barra Inferior de Opciones Básicas: Ir a Galería | Tomar Foto | Cerrar */}
            <div className="relative z-20 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-5 pt-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-10 sm:pt-8 sm:pb-10">
              <div className="mx-auto flex w-full max-w-md items-center justify-between gap-4 sm:max-w-lg">
                {/* Opción 1: Ir a Galería */}
                <button
                  type="button"
                  onClick={handleGoToGalleryFromCamera}
                  className="group flex min-w-[72px] cursor-pointer flex-col items-center gap-1.5 text-white transition active:scale-95 sm:min-w-[84px]"
                  title="Cerrar cámara e ir a la Galería de Fotos"
                >
                  <div className="relative">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/80 bg-black/60 shadow-lg backdrop-blur-md transition group-hover:border-[#3CE7B6] sm:h-14 sm:w-14">
                      {fotos.length > 0 ? (
                        <img
                          src={getAlbumPhotoUrl(fotos[0].thumbUrl)}
                          alt="Última foto"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-white/90 sm:h-6 sm:w-6" />
                      )}
                    </div>
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-black/40 bg-[#2B7FFF] px-1 text-[10px] font-extrabold text-white shadow-md">
                      {fotos.length}
                    </span>
                  </div>
                  <span className="text-[11px] font-extrabold tracking-tight text-white/95 drop-shadow sm:text-xs">
                    Ir a Galería
                  </span>
                </button>

                {/* Opción 2: Botón Central de Obturador para Tomar Foto */}
                <button
                  type="button"
                  onClick={handleCaptureFromLiveVideo}
                  disabled={capturing}
                  className="group flex cursor-pointer flex-col items-center gap-1.5 disabled:opacity-50"
                  title="Tomar Foto en Alta Definición"
                >
                  <span className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-white bg-white/20 p-1.5 shadow-[0_0_28px_rgba(255,255,255,0.35)] backdrop-blur-xs transition duration-150 group-hover:scale-105 group-active:scale-90 sm:h-22 sm:w-22">
                    <span className="flex h-full w-full items-center justify-center rounded-full bg-white text-2xl text-[#141526] shadow-inner transition group-active:bg-[#3CE7B6] sm:text-3xl">
                      {capturing ? (
                        <Hourglass className="h-6 w-6 sm:h-7 sm:w-7" />
                      ) : (
                        <Camera className="h-6 w-6 sm:h-7 sm:w-7" />
                      )}
                    </span>
                  </span>
                  <span className="text-xs font-extrabold tracking-wide text-white drop-shadow sm:text-sm">
                    {capturing ? "Guardando..." : "Tomar Foto"}
                  </span>
                </button>

                {/* Opción 3: Cerrar Cámara */}
                <button
                  type="button"
                  onClick={handleToggleCameraOpen}
                  className="group flex min-w-[72px] cursor-pointer flex-col items-center gap-1.5 text-white transition active:scale-95 sm:min-w-[84px]"
                  title="Cerrar Cámara en Vivo"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-white/35 bg-black/60 text-lg font-extrabold text-white shadow-lg backdrop-blur-md transition group-hover:border-[#F25767] group-hover:bg-[#F25767] sm:h-14 sm:w-14 sm:text-xl">
                    <X className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <span className="text-[11px] font-extrabold tracking-tight text-white/95 drop-shadow sm:text-xs">
                    Cerrar
                  </span>
                </button>
              </div>
            </div>
          </div>,
 document.body)
        )}
      </div>

      {/* =====================================================================
          5. CUADRÍCULA DE GALERÍA DEL EVENTO (ACRÍLICO CLARO + BOTONES RECTOS CON HOVER)
         ===================================================================== */}
      <div
        ref={gallerySectionRef}
        className="rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-6"
      >
        <div className="mb-4 flex flex-col gap-3 border-b border-white/75 pb-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/85 bg-white/85 text-xs text-[#6D28D9] shadow-2xs">
                <ImageIcon className="h-4 w-4 shrink-0" />
              </span>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1B254B]">
                Galería Fotográfica del Evento ({fotos.length})
              </h3>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              {!modoInvitado && (
                <button
                  type="button"
                  onClick={handleOpenReelCreator}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-center text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] sm:w-auto"
                  title="Abrir el creador flotante de Reels 9:16 para Instagram"
                >
                  <Film className="h-4 w-4 shrink-0" />
                  <span>
                    Crear Reel para Instagram
                    {reels.length > 0 ? ` (${reels.length})` : ""}
                  </span>
                </button>
              )}
              {fotos.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={downloadingZip}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-4 py-2.5 text-center text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-auto"
                >
                  {downloadingZip ? (
                    <>
                      <Hourglass className="h-3.5 w-3.5 shrink-0" />
                      <span>Generando archivo .ZIP...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span>Descargar las {fotos.length} fotos en .ZIP</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Tarjeta de aviso de vigencia de 30 días con transparencia acrílica */}
          <div className="rounded-2xl border border-amber-200/85 bg-gradient-to-r from-amber-50/85 via-white/75 to-[#F3E8FF]/75 p-3.5 backdrop-blur-md sm:p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-100/85 text-base leading-none text-amber-700">
                  <Hourglass className="h-4 w-4 shrink-0" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#1B254B]">
                    Importante: Tienes un periodo de {retention.retentionDays} días para descargar tus fotografías a tu dispositivo
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#4E5A78]">
                    Puedes tomar y subir fotografías{" "}
                    <strong className="text-[#1B254B]">de forma ilimitada</strong> en este evento. Pasando los{" "}
                    <strong className="text-[#6D28D9]">{retention.retentionDays} días</strong> (fecha programada
                    de autolimpieza:{" "}
                    <strong className="text-[#1B254B]">{formatShortDate(retention.expiresAt)}</strong>), el álbum
                    de este evento se eliminará automáticamente del servidor para
                    liberar espacio.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-white/85 bg-white/85 px-3.5 py-1.5 text-xs font-extrabold text-[#1B254B] shadow-2xs md:self-center">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                <span>Restan:</span>
                <span className="text-sm text-[#6D28D9]">
                  {retention.daysRemaining} días
                </span>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-center text-xs font-semibold text-[#4E5A78]">
            <Hourglass className="h-4 w-4 shrink-0 text-[#6D28D9]" />
            <span>Cargando álbum fotográfico del evento...</span>
          </div>
        ) : fotos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/85 bg-white/55 px-4 py-10 text-center backdrop-blur-md sm:py-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/90 bg-white/85 text-2xl text-[#6D28D9] shadow-2xs">
              <Camera className="h-7 w-7 shrink-0" />
            </div>
            <h4 className="mt-3 text-sm font-extrabold text-[#1B254B]">
              Aún no hay fotografías en el álbum de "{evento.nombre}"
            </h4>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#4E5A78]">
              {modoInvitado ? (
                "El anfitrión aún no ha subido fotografías a este evento."
              ) : (
                <>
                  Presiona{" "}
                  <strong className="text-[#6D28D9]">
                    "Abrir Cámara en Vivo"
                  </strong>{" "}
                  o{" "}
                  <strong className="text-[#1652F0]">"Subir Foto(s)"</strong>{" "}
                  para capturar tus primeros recuerdos en Alta Definición y
                  personalízalos con los overlays al abrir cada foto.
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {fotos.map((foto, idx) => (
              <div
                key={foto.idFoto}
                className="group flex flex-col overflow-hidden rounded-[20px] border-[7px] border-transparent bg-white/65 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_10px_26px_rgba(98,118,182,0.14)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/80 hover:shadow-[0_14px_32px_rgba(98,118,182,0.20)]"
              >
                <div
                  onClick={() => setLightboxIndex(idx)}
                  className="relative aspect-4/3 w-full cursor-pointer overflow-hidden bg-[#1B254B]/10"
                >
                  <img
                    src={getAlbumPhotoUrl(foto.thumbUrl)}
                    alt={foto.titulo}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#1B254B]/85 via-[#1B254B]/40 to-transparent px-3 py-2 text-[10px] font-bold text-white">
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-extrabold text-[#6D28D9]">
                      {foto.width && foto.height
                        ? `${foto.width}×${foto.height}px`
                        : "HD"}
                    </span>
                    <span className="text-white/95">{foto.sizeKb ? `${foto.sizeKb} KB` : ""}</span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <p
                      className="truncate text-xs font-extrabold text-[#1B254B]"
                      title={foto.titulo}
                    >
                      {foto.titulo}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#4E5A78]">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span className="truncate">{formatDateTime(foto.capturadaEn)}</span>
                    </p>
                  </div>

                  <div
                    className={`mt-3 grid gap-1.5 border-t border-white/75 pt-2.5 ${
                      modoInvitado ? "grid-cols-3" : "grid-cols-2 2xl:grid-cols-4"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-none bg-[#6D28D9] px-1 py-1.5 text-[10px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA]"
                      title="Abrir en el Visor HD"
                    >
                      <Eye className="h-3 w-3 shrink-0" />
                      <span>Ver</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSinglePhoto(foto, idx)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-none bg-[#6D28D9] px-1 py-1.5 text-[10px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA]"
                      title="Descargar en resolución guardada (HD)"
                    >
                      <Download className="h-3 w-3 shrink-0" />
                      <span>HD</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPhoto2K(foto, idx)}
                      disabled={downloading2KId === foto.idFoto}
                      className="inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-none bg-[#6D28D9] px-1 py-1.5 text-[10px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] disabled:opacity-45"
                      title="Convertir al momento a 2K (2560px) en memoria y descargar sin guardar en servidor"
                    >
                      {downloading2KId === foto.idFoto ? (
                        <Hourglass className="h-3 w-3 shrink-0" />
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3 shrink-0" />
                          <span>2K</span>
                        </>
                      )}
                    </button>
                    {!modoInvitado && (
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(foto)}
                        disabled={deletingPhotoId === foto.idFoto}
                        className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-none border border-rose-200 bg-white/85 px-1 py-1.5 text-[10px] font-semibold text-rose-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-500 hover:bg-rose-600 hover:text-white disabled:opacity-45"
                        title="Eliminar fotografía"
                      >
                        {deletingPhotoId === foto.idFoto ? (
                          "..."
                        ) : (
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =====================================================================
          5.B SECCIÓN DE REELS DEL EVENTO (VISIBLE PARA INVITADOS CONFIRMADOS Y ANFITRIÓN)
         ===================================================================== */}
      {(modoInvitado || reels.length > 0) && (
        <div className="rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:p-6">
          <div className="mb-4 flex flex-col gap-2.5 border-b border-white/75 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/85 bg-white/85 text-xs text-[#6D28D9] shadow-2xs">
                <Film className="h-4 w-4 shrink-0" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#1B254B]">
                  Reels del Evento ({reels.length})
                </h3>
                <p className="text-[11px] text-[#4E5A78]">
                  Reels verticales (9:16) creados con los mejores momentos y música del evento. Toca cualquier Reel para reproducirlo o descargarlo.
                </p>
              </div>
            </div>
          </div>

          {reels.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/85 bg-white/55 px-4 py-8 text-center backdrop-blur-md">
              <p className="text-xs font-extrabold text-[#1B254B]">
                Aún no hay Reels publicados en este evento
              </p>
              <p className="mt-1 text-[11px] text-[#4E5A78]">
                Cuando el anfitrión genere Reels del evento aparecerán aquí para que puedas reproducirlos y descargarlos.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {reels.map((reel, idx) => {
                const thumbSrc =
                  reel.localThumbUrl ||
                  (reel.thumbUrl ? getAlbumPhotoUrl(reel.thumbUrl) : "");
                const videoSrc =
                  reel.localVideoUrl ||
                  (reel.videoUrl ? getAlbumPhotoUrl(reel.videoUrl) : "");
                const isPlayingInline = guestActiveReel?.idReel === reel.idReel;

                return (
                  <div
                    key={reel.idReel}
                    className="flex flex-col overflow-hidden rounded-[20px] border-[7px] border-transparent bg-white/65 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_10px_26px_rgba(98,118,182,0.14)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/80"
                  >
                    <div className="relative aspect-9/16 w-full overflow-hidden bg-[#1B254B]/90">
                      {isPlayingInline && videoSrc ? (
                        <video
                          src={videoSrc}
                          poster={thumbSrc || undefined}
                          controls
                          autoPlay
                          playsInline
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div
                          onClick={() => setGuestActiveReel(reel)}
                          className="group relative h-full w-full cursor-pointer"
                        >
                          {thumbSrc ? (
                            <img
                              src={thumbSrc}
                              alt={reel.titulo}
                              loading="lazy"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-3xl text-white/75">
                              <Film className="h-8 w-8 shrink-0" />
                            </div>
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/15">
                            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-base text-[#6D28D9] shadow-lg transition group-hover:scale-110">
                              <Play className="h-5 w-5 shrink-0 fill-current" />
                            </span>
                          </div>
                          <span className="absolute right-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-[#6D28D9] shadow-xs">
                            {reel.durationSec || 15}s
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <p
                          className="truncate text-xs font-extrabold text-[#1B254B]"
                          title={reel.titulo}
                        >
                          {reel.titulo}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#4E5A78]">
                          <Film className="h-3 w-3 shrink-0" />
                          <span>
                            {reel.photosCount || 1} fotos ·{" "}
                            {reel.sizeKb ? `${reel.sizeKb} KB` : "HD 9:16"}
                          </span>
                        </p>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 border-t border-white/75 pt-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setGuestActiveReel(isPlayingInline ? null : reel)
                          }
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-none bg-[#6D28D9] px-2 py-1.5 text-center text-[10px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA]"
                        >
                          {isPlayingInline ? (
                            <>
                              <Square className="h-3 w-3 shrink-0 fill-current" />
                              <span>Detener</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3 shrink-0 fill-current" />
                              <span>Ver Reel</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSavedReel(reel, idx)}
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-none bg-[#6D28D9] px-2 py-1.5 text-center text-[10px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA]"
                        >
                          <Download className="h-3 w-3 shrink-0" />
                          <span>Descargar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          6. MODAL VISOR EN PANTALLA COMPLETA (LIGHTBOX ALTA DEFINICIÓN + SELECTOR DE OVERLAY EN VIVO)
         ===================================================================== */}
      {activeLightboxPhoto && (
        createPortal(
<div
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain p-1.5 backdrop-blur-xl sm:p-4 lg:p-6"
          style={{
            background:
              "radial-gradient(circle at 18% 22%, rgba(96, 165, 250, 0.38) 0%, rgba(168, 85, 247, 0.30) 45%, rgba(27, 37, 75, 0.62) 100%)",
          }}
          onClick={() => setLightboxIndex(null)}
        >
          {/* Panel principal del visor con Efecto de transparencia acrílica clara */}
          <div
            className="relative flex max-h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 text-[#1B254B] shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_32px_80px_rgba(27,37,75,0.38)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:max-h-[95vh] sm:rounded-[30px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Esferas ambientales azul/lavanda que se reflejan en la transparencia acrílica */}
            <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[#60A5FA]/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-[#A855F7]/26 blur-3xl" />

            {/* Barra superior del visor (Compacta y responsiva en móvil, tablet y desktop) */}
            <div className="relative z-10 shrink-0 flex flex-col gap-2.5 border-b border-white/70 bg-white/45 px-3 py-2.5 backdrop-blur-md sm:gap-3 sm:px-6 sm:py-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl border border-white/85 bg-white/85 text-xs text-[#6D28D9] shadow-2xs sm:h-7 sm:w-7">
                    <Camera className="h-3.5 w-3.5 shrink-0" />
                  </span>
                  <h3 className="max-w-[180px] truncate text-xs font-extrabold tracking-tight text-[#1B254B] min-[400px]:max-w-[240px] sm:max-w-md sm:text-lg">
                    {activeLightboxPhoto.titulo}
                  </h3>
                  {applyingOverlayInVisor ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#F3E8FF] px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9] sm:px-2.5 sm:text-[11px]">
                      <Hourglass className="h-3 w-3 shrink-0" />
                      <span>Aplicando overlay...</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-[#4E5A78] sm:px-2.5 sm:text-[11px]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" />
                      <span>Overlay:</span>
                      <strong className="inline-flex items-center gap-1 font-extrabold text-[#1B254B]">
                        {visorOverlayId === "none" ? (
                          <>
                            <Ban className="h-3 w-3 shrink-0 text-[#5E6B8A]" />
                            <span>Sin Overlay</span>
                          </>
                        ) : (
                          OVERLAY_DESIGNS.find((d) => d.id === visorOverlayId)
                            ?.shortName
                        )}
                      </strong>
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-[#4E5A78] sm:text-[11px]">
                  <span className="text-[#6D28D9]">●</span>
                  <span className="truncate">
                    Fotografía {lightboxIndex + 1} de {fotos.length} · HD (
                    {activeLightboxPhoto.width}×{activeLightboxPhoto.height}px ·{" "}
                    {activeLightboxPhoto.sizeKb} KB)
                  </span>
                </div>
              </div>

              {/* Botonera superior del visor: 2x2 en móvil, fila flexible en tablet/desktop */}
              <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2 lg:shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadSinglePhoto(activeLightboxPhoto, lightboxIndex)
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-3 py-1.5 text-center text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] sm:px-4 sm:text-xs"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Descargar HD</span>
                </button>
                <button
                  type="button"
                  disabled={downloading2KId === activeLightboxPhoto.idFoto}
                  onClick={() =>
                    handleDownloadPhoto2K(
                      activeLightboxPhoto,
                      lightboxIndex,
                      visorOverlayId
                    )
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-3 py-1.5 text-center text-[11px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] disabled:opacity-50 sm:px-4 sm:text-xs"
                  title="Convierte la imagen y el overlay activo a 2K (2560px) en memoria RAM y la descarga al instante sin guardarla en BD local"
                >
                  {downloading2KId === activeLightboxPhoto.idFoto ? (
                    <>
                      <Hourglass className="h-3.5 w-3.5 shrink-0" />
                      <span>Generando 2K...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>Descargar 2K</span>
                    </>
                  )}
                </button>
                {!modoInvitado && (
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(activeLightboxPhoto)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none border border-rose-200 bg-white/85 px-3 py-1.5 text-center text-[11px] font-semibold text-rose-600 transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-600 hover:bg-rose-600 hover:text-white sm:px-3.5 sm:text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Eliminar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-none border border-white/85 bg-white/80 px-3 py-1.5 text-center text-[11px] font-semibold text-[#4E5A78] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#6D28D9] hover:bg-white hover:text-[#6D28D9] sm:px-4 sm:text-xs"
                >
                  <X className="h-3.5 w-3.5 shrink-0" />
                  <span>Cerrar</span>
                </button>
              </div>
            </div>

            {/* Cuerpo unificado scrollable para garantizar visibilidad total en móvil (incluso con teclado virtual), tablet y desktop */}
            <div
              onScroll={handleSmartScroll}
              className="smart-glass-scroll relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-contain"
            >
              {/* Escenario central de la Imagen en Alta Definición (shrink-0 + aire superior e inferior garantizado) */}
              <div className="relative flex shrink-0 items-center justify-center bg-[#1B254B]/[0.06] px-3 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
                <div className="relative flex max-w-[calc(100%-4.5rem)] items-center justify-center rounded-[18px] bg-gradient-to-tr from-[#60A5FA]/70 via-[#818CF8]/60 to-[#C084FC]/70 p-[3px] shadow-[0_20px_50px_rgba(27,37,75,0.30)] sm:max-w-[calc(100%-6.5rem)] sm:rounded-[20px] lg:max-w-[calc(100%-7.5rem)]">
                  <canvas
                    ref={lightboxCanvasRef}
                    className={`max-h-[35dvh] w-auto max-w-full rounded-[16px] bg-white/70 object-contain sm:max-h-[38dvh] sm:rounded-[18px] lg:max-h-[40vh] ${
                      visorLiveCanvasReady ? "block" : "hidden"
                    }`}
                  />
                  {!visorLiveCanvasReady && (
                    <img
                      src={getAlbumPhotoUrl(activeLightboxPhoto.hdUrl)}
                      alt={activeLightboxPhoto.titulo}
                      className="block max-h-[35dvh] w-auto max-w-full rounded-[16px] bg-white/70 object-contain sm:max-h-[38dvh] sm:rounded-[18px] lg:max-h-[40vh]"
                    />
                  )}
                </div>

                {fotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex(
                          (lightboxIndex - 1 + fotos.length) % fotos.length
                        )
                      }
                      className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white/85 text-xs font-semibold text-[#6D28D9] shadow-[0_8px_20px_rgba(27,37,75,0.22)] backdrop-blur-md transition-all duration-200 hover:border-[#6D28D9] hover:bg-[#6D28D9] hover:text-white sm:left-4 sm:h-11 sm:w-11 sm:text-sm"
                      title="Fotografía anterior"
                    >
                      <ChevronLeft className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((lightboxIndex + 1) % fotos.length)
                      }
                      className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/90 bg-white/85 text-xs font-semibold text-[#6D28D9] shadow-[0_8px_20px_rgba(27,37,75,0.22)] backdrop-blur-md transition-all duration-200 hover:border-[#6D28D9] hover:bg-[#6D28D9] hover:text-white sm:right-4 sm:h-11 sm:w-11 sm:text-sm"
                      title="Siguiente fotografía"
                    >
                      <ChevronRight className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Panel Inferior del Visor estilo tarjetas "Lighting Master / Living Room / Smart Lock" (Solo Anfitrión) */}
              {!modoInvitado && (
              <div className="shrink-0 space-y-2.5 border-t border-white/70 bg-white/35 px-3 py-3 backdrop-blur-md sm:space-y-3.5 sm:px-6 sm:py-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl border border-white/85 bg-white/85 text-xs text-[#6D28D9] shadow-2xs">
                      <Palette className="h-3.5 w-3.5 shrink-0" />
                    </span>
                    <span className="text-xs font-extrabold tracking-tight text-[#1B254B] sm:text-sm">
                      Selecciona un Overlay para aplicarlo al instante a esta fotografía
                    </span>
                  </div>
                  {visorOverlayId !== "none" && (
                    <button
                      type="button"
                      disabled={applyingOverlayInVisor}
                      onClick={() =>
                        handleSelectAndApplyOverlayInVisor(visorOverlayId)
                      }
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-1.5 text-center text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] disabled:opacity-50 sm:w-auto"
                    >
                      {applyingOverlayInVisor ? (
                        <>
                          <Hourglass className="h-3.5 w-3.5 shrink-0" />
                          <span>Guardando en foto...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 shrink-0" />
                          <span>Actualizar Texto en Foto</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Botones de Overlays: tira deslizable en móvil, envuelta en tablet/desktop */}
                <div
                  onScroll={handleSmartScroll}
                  className="smart-glass-scroll flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
                >
                  {OVERLAY_DESIGNS.map((design) => {
                    const isSelected = visorOverlayId === design.id;
                    return (
                      <button
                        key={design.id}
                        type="button"
                        disabled={applyingOverlayInVisor}
                        onClick={() =>
                          handleSelectAndApplyOverlayInVisor(design.id)
                        }
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-none border px-3 py-1.5 text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60 sm:px-3.5 sm:py-2 ${
                          isSelected
                            ? "border-[#6D28D9] bg-[#6D28D9] text-white shadow-[0_6px_16px_rgba(109,40,217,0.28)] hover:bg-[#4338CA]"
                            : "border-white/85 bg-white/75 text-[#4E5A78] hover:border-[#6D28D9] hover:bg-white hover:text-[#6D28D9]"
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/80"
                          style={{ backgroundColor: design.accentHex }}
                        />
                        <span className="whitespace-nowrap">{design.shortName}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Campos para personalizar el Título Principal y los 2 Subtítulos (1 col en móvil, 2 en tablet, 3 en desktop) */}
                <div className="grid grid-cols-1 gap-2 pt-0.5 sm:grid-cols-2 sm:gap-2.5 lg:grid-cols-3 lg:gap-3">
                  <div className="rounded-[18px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_10px_24px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                    <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#4E5A78]">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#38BDF8] " />
                      <span className="truncate">Título Principal</span>
                    </label>
                    <input
                      type="text"
                      value={overlayMainText}
                      onChange={(e) => {
                        setOverlayMainText(e.target.value);
                        if (visorOverlayId !== "none") {
                          setVisorLiveCanvasReady(true);
                        }
                      }}
                      placeholder={defaultMainText}
                      maxLength={80}
                      className="w-full rounded-xl border border-white/85 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1B254B] placeholder-[#5E6B8A] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white"
                    />
                  </div>
                  <div className="rounded-[18px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_10px_24px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85]">
                    <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#4E5A78]">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#34D399] " />
                      <span className="truncate">Subtítulo 1 / Ej. Fecha-Lugar</span>
                    </label>
                    <input
                      type="text"
                      value={overlaySubText}
                      onChange={(e) => {
                        setOverlaySubText(e.target.value);
                        if (visorOverlayId !== "none") {
                          setVisorLiveCanvasReady(true);
                        }
                      }}
                      placeholder="Ej. 26 Oct 2026 • Recuerdo Especial"
                      maxLength={80}
                      className="w-full rounded-xl border border-white/85 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1B254B] placeholder-[#5E6B8A] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white"
                    />
                  </div>
                  <div className="rounded-[18px] border-[7px] border-transparent bg-gradient-to-br from-white/62 via-white/48 to-white/38 p-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_10px_24px_rgba(98,118,182,0.14)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:col-span-2 lg:col-span-1">
                    <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#4E5A78]">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#F472B6] " />
                      <span className="truncate">Subtítulo 2 (Opcional)</span>
                    </label>
                    <input
                      type="text"
                      value={overlayThirdText}
                      onChange={(e) => {
                        setOverlayThirdText(e.target.value);
                        if (visorOverlayId !== "none") {
                          setVisorLiveCanvasReady(true);
                        }
                      }}
                      placeholder="Ej. MUSIC & CHAMPAGNE / #MiEvento"
                      maxLength={80}
                      className="w-full rounded-xl border border-white/85 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1B254B] placeholder-[#5E6B8A] outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white"
                    />
                  </div>
                </div>
              </div>
              )}
            </div>
          </div>
        </div>,
 document.body)
      )}

      {/* =====================================================================
          7. MODAL FLOTANTE CREADOR DE REELS PARA INSTAGRAM / REDES SOCIALES (9:16)
         ===================================================================== */}
      {reelModalOpen && (
        createPortal(
<div
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain p-1.5 backdrop-blur-xl sm:p-4 lg:p-6"
          style={{
            background:
              "radial-gradient(circle at 18% 22%, rgba(96, 165, 250, 0.28) 0%, rgba(168, 85, 247, 0.20) 42%, rgba(214, 228, 255, 0.90) 100%)",
          }}
          onClick={() => !reelGenerating && setReelModalOpen(false)}
        >
          <div
            className="relative flex max-h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[22px] border border-white/95 bg-gradient-to-br from-[#D6E4FF] via-[#DCE3FA] to-[#E5D2F8] text-[#1B254B] shadow-[0_32px_90px_rgba(98,118,182,0.38),inset_0_1px_0_rgba(255,255,255,0.6)] sm:max-h-[94vh] sm:rounded-[30px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ondas y esferas de color azul/lavanda detrás del panel para reflejarse en la transparencia acrílica */}
            <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[#60A5FA]/42 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-[#A855F7]/34 blur-3xl" />
            <div className="pointer-events-none absolute top-1/3 left-1/3 h-64 w-72 -translate-y-1/2 rounded-full bg-[#818CF8]/38 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 left-16 h-56 w-72 rounded-full bg-[#38BDF8]/36 blur-3xl" />

            {/* Barra superior del Creador de Reels (Responsiva en móvil, tablet y desktop) */}
            <div className="relative z-10 shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/60 bg-white/50 px-3.5 py-3 backdrop-blur-2xl sm:gap-3 sm:px-6 sm:py-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-extrabold tracking-tight text-[#1B254B] sm:text-xl">
                    Creador de Reels para Instagram
                  </h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1652F0]/25 bg-[#EEF3FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1652F0] sm:text-[11px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]" />
                    {reelSelectedIds.length}{" "}
                    {reelSelectedIds.length === 1
                      ? "foto seleccionada"
                      : "fotos seleccionadas"}{" "}
                    · {reelDurationSec}s
                  </span>
                </div>
                <p className="mt-0.5 hidden truncate text-xs font-medium text-[#8F9BBA] sm:block">
                  Formato vertical 9:16 · Elige diseño, duración, fotografías y música personalizada
                </p>
              </div>

              {/* Selector segmentado central estilo "Devices | Automations" + Botón cerrar matte */}
              <div className="flex items-center gap-2 sm:gap-2.5">
                <div className="hidden items-center gap-1.5 md:inline-flex">
                  {[10, 15, 20].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setActivePreviewReel(null);
                        setReelDurationSec(sec);
                        if (
                          reelAudioDurationSec > sec &&
                          reelAudioStartSec + sec > reelAudioDurationSec
                        ) {
                          const clampedStart = Math.max(
                            0,
                            Math.floor((reelAudioDurationSec - sec) * 2) / 2
                          );
                          setReelAudioStartSec(clampedStart);
                          setReelAudioPlayheadSec(clampedStart);
                        }
                      }}
                      className={`cursor-pointer rounded-none px-3.5 py-1 text-xs font-bold text-white transition-all duration-200 ${
                        reelDurationSec === sec
                          ? "bg-[#4338CA] shadow-[0_4px_12px_rgba(67,56,202,0.35)] ring-1 ring-white/40"
                          : "bg-[#6D28D9] hover:bg-[#5B21B6]"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={reelGenerating}
                  onClick={() => setReelModalOpen(false)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-3 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_8px_18px_rgba(67,56,202,0.35)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:h-9 sm:px-3.5"
                >
                  <X className="h-3.5 w-3.5 shrink-0" />
                  <span>Cerrar</span>
                </button>
              </div>
            </div>

            {/* Cuerpo scrollable del formulario flotante */}
            <div
              onScroll={handleSmartScroll}
              className="smart-glass-scroll relative z-10 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5"
            >
              {/* Aviso de vigencia de 30 días estilo tarjeta "Security · Armed Away" */}
              <div className="mb-3.5 rounded-[18px] border border-white/70 bg-gradient-to-r from-white/62 via-white/48 to-[#F3E8FF]/60 p-3 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_12px_30px_rgba(104,124,184,0.14)] backdrop-blur-2xl backdrop-saturate-[1.8] sm:mb-4 sm:rounded-[20px] sm:p-3.5">
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#6D28D9]/25 bg-[#EEF3FF] text-xs text-[#6D28D9] shadow-2xs sm:h-8 sm:w-8 sm:text-sm">
                    <Hourglass className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  </span>
                  <div className="min-w-0 text-[11px] leading-relaxed text-[#4E5A78] sm:text-xs">
                    <strong className="font-extrabold text-[#1B254B]">
                      Reels guardados en el álbum (Vigencia de {retention.retentionDays || 30} días):
                    </strong>{" "}
                    Cada Reel que crees se guardará aquí abajo con su miniatura para que puedas{" "}
                    <strong className="font-bold text-[#6D28D9]">
                      reproducirlo, descargarlo o eliminarlo
                    </strong>{" "}
                    cuando gustes. Al igual que las fotografías del evento, los Reels se eliminan automáticamente después de{" "}
                    <strong className="font-extrabold text-[#1B254B]">
                      {retention.retentionDays || 30} días
                    </strong>
                    .
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 items-start gap-3.5 sm:gap-4 lg:grid-cols-12 lg:gap-5">
                {/* Columna Izquierda Superior (7 cols en desktop): 1. Diseño y Duración + 2. Selección de Fotos + 3. Audio */}
                <div className="order-1 space-y-3.5 sm:space-y-4 lg:col-span-7">
                  {/* PASO 1: Escoger el Diseño y Duración del Reel (10s, 15s, 20s) */}
                  <div className="rounded-[20px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:rounded-[22px] sm:p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-extrabold tracking-tight text-[#1B254B] sm:text-sm">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-white/70 text-xs font-extrabold text-[#1652F0] shadow-2xs">
                          1
                        </span>
                        <span>Elige el Diseño y Duración</span>
                      </label>
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <span className="text-[11px] font-semibold text-[#5E6B8A]">
                          Duración:
                        </span>
                        <div className="inline-flex items-center gap-1">
                          {[10, 15, 20].map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => {
                                setActivePreviewReel(null);
                                setReelDurationSec(sec);
                                if (
                                  reelAudioDurationSec > sec &&
                                  reelAudioStartSec + sec > reelAudioDurationSec
                                ) {
                                  const clampedStart = Math.max(
                                    0,
                                    Math.floor((reelAudioDurationSec - sec) * 2) /
                                      2
                                  );
                                  setReelAudioStartSec(clampedStart);
                                  setReelAudioPlayheadSec(clampedStart);
                                }
                              }}
                              className={`cursor-pointer rounded-none px-2.5 py-1 text-[11px] font-bold text-white transition-all duration-200 sm:px-3 ${
                                reelDurationSec === sec
                                  ? "bg-[#4338CA] shadow-[0_4px_12px_rgba(67,56,202,0.35)] ring-1 ring-white/40"
                                  : "bg-[#6D28D9] hover:bg-[#5B21B6]"
                              }`}
                            >
                              {sec}s
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Tarjetas de diseño (muestra 4 diseños visibles a la vez con scroll vertical) */}
                    <div
                      onScroll={handleSmartScroll}
                      className="smart-glass-scroll grid max-h-[376px] grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-[216px] sm:grid-cols-2 sm:gap-2.5"
                    >
                      {REEL_DESIGNS.map((design) => {
                        const isSelected = reelDesignId === design.id;
                        return (
                          <button
                            key={design.id}
                            type="button"
                            onClick={() => {
                              setActivePreviewReel(null);
                              setReelDesignId(design.id);
                            }}
                            className={`flex cursor-pointer flex-col items-start rounded-[16px] border p-3 text-left transition-all sm:rounded-[18px] sm:p-3.5 ${
                              isSelected
                                ? "border-[#6D28D9]/45 bg-gradient-to-br from-white/78 via-white/62 to-[#EDE9FE]/75 text-[#1B254B] shadow-[0_10px_26px_rgba(109,40,217,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]"
                                : "border-white/60 bg-white/45 text-[#5E6B8A] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] hover:border-white/80 hover:bg-white/65 hover:text-[#1B254B]"
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-2">
                              <span className="truncate text-xs font-extrabold text-[#1B254B]">
                                {design.shortName}
                              </span>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  isSelected
                                    ? "border border-[#6D28D9]/35 bg-[#EDE9FE] text-[#6D28D9]"
                                    : "border border-white/70 bg-white/55 text-[#2457C5]"
                                }`}
                              >
                                {design.badge || "9:16"}
                              </span>
                            </div>
                            <span
                              className={`mt-1 text-[11px] leading-snug ${
                                isSelected ? "text-[#4E5A78]" : "text-[#8F9BBA]"
                              }`}
                            >
                              {design.subtitle}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Textos del Reel (sincronizados con los del evento y editables al vuelo) */}
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:mt-3.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[#5E6B8A]">
                          Título Principal en el Reel
                        </label>
                        <input
                          type="text"
                          value={overlayMainText}
                          onChange={(e) => setOverlayMainText(e.target.value)}
                          placeholder={defaultMainText}
                          maxLength={80}
                          className="w-full rounded-[14px] border border-white/85 bg-white/80 px-3 py-2 text-xs font-semibold text-[#1B254B] placeholder-[#5E6B8A] shadow-inner outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-[#5E6B8A]">
                          Subtítulo / Fecha-Lugar
                        </label>
                        <input
                          type="text"
                          value={overlaySubText}
                          onChange={(e) => setOverlaySubText(e.target.value)}
                          placeholder={defaultSubText}
                          maxLength={80}
                          className="w-full rounded-[14px] border border-white/85 bg-white/80 px-3 py-2 text-xs font-semibold text-[#1B254B] placeholder-[#5E6B8A] shadow-inner outline-none backdrop-blur-md transition focus:border-[#1652F0] focus:bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* PASO 2: Listado de Fotos en Miniatura para Seleccionar */}
                  <div className="rounded-[20px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:rounded-[22px] sm:p-4">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-extrabold tracking-tight text-[#1B254B] sm:text-sm">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-white/70 text-xs font-extrabold text-[#1652F0] shadow-2xs">
                          2
                        </span>
                        <span>
                          Selecciona las Fotos del Reel ({reelSelectedIds.length} de{" "}
                          {fotos.length})
                        </span>
                      </label>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePreviewReel(null);
                            setReelSelectedIds(fotos.map((f) => f.idFoto));
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-none bg-[#6D28D9] px-2.5 py-1 text-[10px] font-bold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 active:scale-[0.98] sm:px-3 sm:text-[11px]"
                        >
                          <Check className="h-3 w-3 shrink-0" />
                          <span>Seleccionar Todas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePreviewReel(null);
                            setReelSelectedIds([]);
                            if (reelAudioFile) {
                              handleRemoveReelAudio(true);
                            }
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-none bg-[#6D28D9] px-2.5 py-1 text-[10px] font-bold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 active:scale-[0.98] sm:px-3 sm:text-[11px]"
                        >
                          <X className="h-3 w-3 shrink-0" />
                          <span>Limpiar</span>
                        </button>
                      </div>
                    </div>

                    <p className="mb-2.5 text-[11px] font-medium text-[#5E6B8A] sm:mb-3 sm:text-xs">
                      Toca las miniaturas en el orden en que deseas que aparezcan en tu Reel de Instagram:
                    </p>

                    {fotos.length === 0 ? (
                      <div className="rounded-[16px] border border-dashed border-white/70 bg-white/40 p-4 text-center backdrop-blur-md">
                        <p className="text-xs font-extrabold text-[#1B254B]">
                          Aún no hay fotografías en el álbum de este evento
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-[#4E5A78]">
                          Sube fotografías desde tu dispositivo o toma una foto en vivo para armar tu Reel:
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploadingFiles}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] disabled:opacity-50"
                          >
                            {uploadingFiles ? (
                              <>
                                <Hourglass className="h-3.5 w-3.5 shrink-0" />
                                <span>Subiendo foto(s)...</span>
                              </>
                            ) : (
                              <>
                                <Upload className="h-3.5 w-3.5 shrink-0" />
                                <span>Subir Foto(s) Ahora</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReelModalOpen(false);
                              startCameraStream(facingMode);
                              setTimeout(() => {
                                cameraSectionRef.current?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "center",
                                });
                              }, 150);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98]"
                          >
                            <Camera className="h-3.5 w-3.5 shrink-0" />
                            <span>Ir a Cámara en Vivo</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onScroll={handleSmartScroll}
                        className="smart-glass-scroll grid max-h-[260px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:max-h-[290px] sm:grid-cols-4 sm:gap-2.5 md:grid-cols-5"
                      >
                        {fotos.map((foto) => {
                          const orderIdx = reelSelectedIds.indexOf(foto.idFoto);
                          const isSelected = orderIdx !== -1;
                          return (
                            <button
                              key={foto.idFoto}
                              type="button"
                              onClick={() => handleToggleReelPhoto(foto.idFoto)}
                              className={`group relative aspect-square cursor-pointer overflow-hidden rounded-[14px] border text-left transition-all sm:rounded-[16px] ${
                                isSelected
                                  ? "border-[#6D28D9] shadow-[0_8px_20px_rgba(109,40,217,0.24)] ring-2 ring-[#6D28D9]/30"
                                  : "border-white/70 opacity-85 hover:border-white hover:opacity-100"
                              }`}
                            >
                              <img
                                src={getAlbumPhotoUrl(foto.thumbUrl)}
                                alt={foto.titulo}
                                loading="lazy"
                                className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                              />
                              <div
                                className={`absolute inset-0 transition ${
                                  isSelected
                                    ? "bg-gradient-to-t from-[#1B254B]/75 via-transparent to-[#1B254B]/20"
                                    : "bg-[#1B254B]/25"
                                }`}
                              />
                              <span
                                className={`absolute right-1.5 top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold shadow-md ${
                                  isSelected
                                    ? "bg-[#6D28D9] text-white"
                                    : "border border-white/60 bg-white/85 text-[#1B254B]"
                                }`}
                              >
                                {isSelected ? `#${orderIdx + 1}` : "+"}
                              </span>
                              <span className="absolute inset-x-1.5 bottom-1.5 truncate text-[10px] font-semibold text-white drop-shadow">
                                {foto.titulo}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* PASO 3: Subir Audio / Música para el Reel (Bloqueado si no hay fotos seleccionadas) */}
                  <div className="rounded-[20px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:rounded-[22px] sm:p-4">
                    <input
                      ref={reelAudioInputRef}
                      type="file"
                      accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
                      onChange={handleReelAudioFileChange}
                      className="hidden"
                    />
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
                      <label className="flex items-center gap-2 text-xs font-extrabold tracking-tight text-[#1B254B] sm:text-sm">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-white/70 text-xs font-extrabold text-[#1652F0] shadow-2xs">
                          3
                        </span>
                        <span>Subir Audio para el Reel (Opcional)</span>
                      </label>
                      {reelAudioFile ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveReelAudio(false)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-none bg-[#6D28D9] px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 active:scale-[0.98]"
                        >
                          <X className="h-3 w-3 shrink-0" />
                          <span>Quitar Audio</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/55 px-2.5 py-0.5 text-[10px] font-bold text-[#2457C5]">
                          <Music className="h-3 w-3 shrink-0 text-[#6D28D9]" />
                          <span>.MP3 / .M4A / .WAV</span>
                        </span>
                      )}
                    </div>

                    {reelSelectedIds.length === 0 ? (
                      <div className="rounded-[16px] border border-white/70 bg-gradient-to-r from-[#FEF3C7]/60 via-white/50 to-white/40 px-3.5 py-3 backdrop-blur-md">
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                          <p className="flex items-start gap-1.5 text-xs font-semibold text-[#4E5A78]">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                            <span>Selecciona primero al menos 1 fotografía en el Paso 2 para poder subir audio al Reel.</span>
                          </p>
                          <button
                            type="button"
                            onClick={handleClickSelectReelAudio}
                            className="inline-flex w-full shrink-0 cursor-not-allowed items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-3.5 py-1.5 text-center text-[11px] font-bold text-white opacity-50 sm:w-auto"
                          >
                            <Lock className="h-3 w-3 shrink-0" />
                            <span>Subir Audio</span>
                          </button>
                        </div>
                      </div>
                    ) : !reelAudioFile ? (
                      <div className="flex flex-col gap-3 rounded-[18px] border border-white/70 bg-white/45 p-3.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#1B254B]">
                            Agrega música o audio de fondo a tu Reel de {reelDurationSec}s
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-[#5E6B8A]">
                            El audio se mezclará automáticamente con tus {reelSelectedIds.length} fotos seleccionadas.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={reelGenerating}
                          onClick={handleClickSelectReelAudio}
                          className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_10px_22px_rgba(67,56,202,0.40)] active:translate-y-0 active:scale-[0.98] disabled:opacity-50 sm:w-auto"
                        >
                          <Music className="h-3.5 w-3.5 shrink-0" />
                          <span>Subir Audio</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3 rounded-[18px] border border-white/70 bg-white/45 p-3 backdrop-blur-md sm:p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#10B981]/30 bg-[#DDF7EC] text-xs text-[#17875D]">
                              <Music className="h-4 w-4 shrink-0" />
                            </span>
                            <div className="min-w-0">
                              <p
                                className="truncate text-xs font-extrabold text-[#1B254B]"
                                title={reelAudioFile.name}
                              >
                                {reelAudioFile.name}
                              </p>
                              <p className="text-[11px] font-bold text-[#17875D]">
                                {(reelAudioFile.size / 1024).toFixed(0)} KB
                                {reelAudioDurationSec > 0
                                  ? ` · Duración pista: ${Math.round(reelAudioDurationSec)}s`
                                  : ""}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={reelGenerating}
                            onClick={handleClickSelectReelAudio}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-none bg-[#6D28D9] px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 active:scale-[0.98]"
                          >
                            <RefreshCw className="h-3 w-3 shrink-0" />
                            <span>Cambiar Audio</span>
                          </button>
                        </div>

                        <audio
                          ref={reelAudioPlayerRef}
                          src={reelAudioUrl}
                          onLoadedMetadata={(e) => {
                            const dur = Number(e.currentTarget.duration) || 0;
                            if (dur > 0 && Number.isFinite(dur)) {
                              setReelAudioDurationSec(dur);
                              if (
                                dur > reelDurationSec &&
                                reelAudioStartSec + reelDurationSec > dur
                              ) {
                                const clampedStart = Math.max(
                                  0,
                                  Math.floor((dur - reelDurationSec) * 2) / 2
                                );
                                setReelAudioStartSec(clampedStart);
                                setReelAudioPlayheadSec(clampedStart);
                              }
                            }
                          }}
                          onPlay={() => setReelAudioPreviewPlaying(true)}
                          onPause={() => {
                            setReelAudioPreviewPlaying(false);
                            setReelAudioPlayheadSec(reelAudioStartSec);
                          }}
                          onEnded={() => {
                            setReelAudioPreviewPlaying(false);
                            setReelAudioPlayheadSec(reelAudioStartSec);
                          }}
                          onTimeUpdate={(e) => {
                            const cur = Number(e.currentTarget.currentTime) || 0;
                            const endLimit =
                              reelAudioStartSec + (Number(reelDurationSec) || 15);
                            if (reelAudioPreviewPlaying) {
                              if (
                                cur >= endLimit &&
                                cur < (Number(e.currentTarget.duration) || 9999) - 0.05
                              ) {
                                e.currentTarget.pause();
                                e.currentTarget.currentTime = reelAudioStartSec;
                                setReelAudioPreviewPlaying(false);
                                setReelAudioPlayheadSec(reelAudioStartSec);
                              } else {
                                setReelAudioPlayheadSec(cur);
                              }
                            }
                          }}
                          className="hidden"
                        />

                        {/* Selector interactivo del punto de inicio y ventana de duración del audio (10s, 15s o 20s) */}
                        <div className="space-y-3 rounded-[16px] border border-white/70 bg-white/40 p-3 shadow-inner backdrop-blur-md sm:p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B254B]">
                              <Scissors className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                              <span>Elige desde qué punto empezará a sonar la canción:</span>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#1652F0]/25 bg-[#EEF3FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1652F0]">
                              <Clock className="h-3 w-3 shrink-0" />
                              <span>Se tomarán {reelDurationSec}s de audio</span>
                            </span>
                          </div>

                          {/* Resumen de Inicio, Fin y Duración Tomada (responsivo en móviles pequeños, tablets y desktop) */}
                          <div className="grid grid-cols-1 gap-2 text-center min-[420px]:grid-cols-3">
                            <div className="rounded-[14px] border border-[#6D28D9]/30 bg-gradient-to-br from-white/78 to-[#EDE9FE]/70 px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                              <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#5E6B8A]">
                                <MapPin className="h-3 w-3 shrink-0 text-[#6D28D9]" />
                                <span>Inicia en</span>
                              </span>
                              <span className="mt-0.5 block text-xs font-extrabold text-[#1B254B]">
                                {formatAudioMinSec(reelAudioStartSec)}{" "}
                                <span className="text-[10px] font-bold text-[#6D28D9]">
                                  ({reelAudioStartSec}s)
                                </span>
                              </span>
                            </div>
                            <div className="rounded-[14px] border border-white/70 bg-white/55 px-2.5 py-2">
                              <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#5E6B8A]">
                                <Flag className="h-3 w-3 shrink-0 text-[#10B981]" />
                                <span>Termina en</span>
                              </span>
                              <span className="mt-0.5 block text-xs font-extrabold text-[#1B254B]">
                                {formatAudioMinSec(
                                  reelAudioDurationSec > 0
                                    ? Math.min(
                                        reelAudioDurationSec,
                                        reelAudioStartSec + reelDurationSec
                                      )
                                    : reelAudioStartSec + reelDurationSec
                                )}{" "}
                                <span className="text-[10px] font-bold text-[#5E6B8A]">
                                  (
                                  {reelAudioDurationSec > 0
                                    ? Math.round(
                                        Math.min(
                                          reelAudioDurationSec,
                                          reelAudioStartSec + reelDurationSec
                                        ) * 10
                                      ) / 10
                                    : reelAudioStartSec + reelDurationSec}
                                  s)
                                </span>
                              </span>
                            </div>
                            <div className="rounded-[14px] border border-white/70 bg-white/55 px-2.5 py-2">
                              <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#5E6B8A]">
                                <Music className="h-3 w-3 shrink-0 text-[#6D28D9]" />
                                <span>Fragmento Reel</span>
                              </span>
                              <span className="mt-0.5 block text-xs font-extrabold text-[#6D28D9]">
                                {reelDurationSec} segundos
                              </span>
                            </div>
                          </div>

                          {/* Barra visual del tramo con el gradiente de acento del Menú de Servicios */}
                          {reelAudioDurationSec > 0 && (
                            <div className="space-y-1.5">
                              <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-white/70 bg-white/50">
                                <div
                                  className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-[#6D28D9] via-[#1652F0] to-[#38BDF8] shadow-[0_0_12px_rgba(109,40,217,0.45)] transition-all duration-100"
                                  style={{
                                    left: `${Math.min(
                                      100,
                                      (reelAudioStartSec / reelAudioDurationSec) *
                                        100
                                    )}%`,
                                    width: `${Math.min(
                                      100 -
                                        Math.min(
                                          100,
                                          (reelAudioStartSec /
                                            reelAudioDurationSec) *
                                            100
                                        ),
                                      (reelDurationSec / reelAudioDurationSec) *
                                        100
                                    )}%`,
                                  }}
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold text-[#5E6B8A]">
                                <span
                                  className={`tabular-nums transition-colors ${
                                    reelAudioPreviewPlaying
                                      ? "font-extrabold text-[#6D28D9]"
                                      : "text-[#4E5A78]"
                                  }`}
                                >
                                  {formatAudioMinSec(
                                    reelAudioPreviewPlaying
                                      ? reelAudioPlayheadSec
                                      : reelAudioStartSec
                                  )}
                                </span>
                                <span className="text-center">
                                  Ventana:{" "}
                                  <strong className="font-extrabold text-[#1B254B]">
                                    {formatAudioMinSec(reelAudioStartSec)} —{" "}
                                    {formatAudioMinSec(
                                      Math.min(
                                        reelAudioDurationSec,
                                        reelAudioStartSec + reelDurationSec
                                      )
                                    )}
                                  </strong>
                                </span>
                                <span className="tabular-nums">
                                  {formatAudioMinSec(reelAudioDurationSec)}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Control deslizable */}
                          <div>
                            <input
                              type="range"
                              min={0}
                              max={
                                reelAudioDurationSec > 0
                                  ? reelAudioDurationSec
                                  : maxReelAudioStartSec || 0
                              }
                              step={0.1}
                              disabled={maxReelAudioStartSec <= 0}
                              value={
                                reelAudioPreviewPlaying
                                  ? reelAudioPlayheadSec
                                  : reelAudioStartSec
                              }
                              onChange={(e) =>
                                handleSelectReelAudioStart(e.target.value, true)
                              }
                              className="w-full cursor-pointer accent-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          </div>

                          {/* Botones rápidos + botón de prueba */}
                          <div className="flex flex-col gap-2 pt-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                              {[-5, -1, 1, 5].map((delta) => (
                                <button
                                  key={delta}
                                  type="button"
                                  disabled={maxReelAudioStartSec <= 0}
                                  onClick={() =>
                                    handleSelectReelAudioStart(
                                      reelAudioStartSec + delta,
                                      true
                                    )
                                  }
                                  className="cursor-pointer rounded-none bg-[#6D28D9] px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40"
                                >
                                  {delta > 0 ? `+${delta}s` : `${delta}s`}
                                </button>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={handleTogglePreviewAudioSegment}
                              className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none px-3.5 py-2 text-center text-[11px] font-semibold text-white transition-all duration-200 sm:w-auto sm:py-1.5 ${
                                reelAudioPreviewPlaying
                                  ? "bg-[#4338CA] hover:bg-[#5B21B6]"
                                  : "bg-[#6D28D9] hover:bg-[#4338CA]"
                              }`}
                            >
                              {reelAudioPreviewPlaying ? (
                                <>
                                  <Square className="h-3 w-3 shrink-0 fill-current" />
                                  <span>Detener prueba</span>
                                </>
                              ) : (
                                <>
                                  <Play className="h-3 w-3 shrink-0 fill-current" />
                                  <span>Escuchar tramo ({reelDurationSec}s)</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Miniaturas de los Reels Creados: Al final (order-3) en móviles y tablets (< lg), y debajo del Paso 3 en columna izquierda en escritorio (lg:col-span-7) */}
                <div className="order-3 rounded-[20px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:rounded-[22px] sm:p-4 lg:col-span-7">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-extrabold tracking-tight text-[#1B254B] sm:text-sm">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-white/70 text-xs text-[#1652F0] shadow-2xs">
                          <Film className="h-3.5 w-3.5 shrink-0" />
                        </span>
                        <span>Reels Creados ({reels.length})</span>
                      </label>
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/55 px-2.5 py-0.5 text-[10px] font-bold text-[#2457C5]">
                        <Hourglass className="h-3 w-3 shrink-0 text-[#6D28D9]" />
                        <span>Se borran a los {retention.retentionDays || 30} días</span>
                      </span>
                    </div>

                    {reels.length === 0 ? (
                      <div className="rounded-[18px] border border-dashed border-white/70 bg-white/40 px-4 py-6 text-center backdrop-blur-md">
                        <p className="text-xs font-extrabold text-[#1B254B]">
                          Aún no has creado ningún Reel en este evento
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-[#4E5A78]">
                          Selecciona tus fotos arriba, elige la duración (10s, 15s o 20s) y presiona{" "}
                          <strong className="font-bold text-[#6D28D9]">
                            "Crear y Guardar Reel"
                          </strong>{" "}
                          para que aparezcan aquí sus miniaturas listas para reproducir, descargar o eliminar.
                        </p>
                      </div>
                    ) : (
                      <div
                        onScroll={handleSmartScroll}
                        className="smart-glass-scroll grid max-h-[340px] grid-cols-1 gap-3 overflow-y-auto overscroll-contain pr-1 min-[420px]:grid-cols-2 sm:max-h-[355px] sm:grid-cols-3"
                      >
                        {reels.map((reel, idx) => {
                          const isPlayingInPreview =
                            activePreviewReel?.idReel === reel.idReel;
                          const thumbSrc =
                            reel.localThumbUrl ||
                            (reel.thumbUrl
                              ? getAlbumPhotoUrl(reel.thumbUrl)
                              : "");
                          const videoSrc =
                            reel.localVideoUrl ||
                            (reel.videoUrl
                              ? getAlbumPhotoUrl(reel.videoUrl)
                              : "");

                          return (
                            <div
                              key={reel.idReel}
                              className={`group flex flex-col overflow-hidden rounded-[18px] border bg-white/45 shadow-[inset_0_1px_1px_rgba(255,255,255,0.85),0_12px_28px_rgba(98,118,182,0.16)] backdrop-blur-md transition-all ${
                                isPlayingInPreview
                                  ? "border-[#6D28D9] ring-2 ring-[#6D28D9]/30"
                                  : "border-white/70 hover:border-white"
                              }`}
                            >
                              <div
                                onClick={() => handleSelectPreviewReel(reel)}
                                className="relative aspect-9/16 w-full cursor-pointer overflow-hidden bg-[#0E1117]"
                                title="Haz clic para reproducir este Reel en la Vista Previa"
                              >
                                {thumbSrc ? (
                                  <img
                                    src={thumbSrc}
                                    alt={reel.titulo}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                ) : videoSrc ? (
                                  <video
                                    src={videoSrc}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="h-full w-full object-cover"
                                  />
                                ) : null}

                                {/* Botón central de Play sobre la miniatura */}
                                <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E14]/30 opacity-90 transition group-hover:bg-[#0B0E14]/45">
                                  <span
                                    className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm shadow-lg backdrop-blur-md transition group-hover:scale-110 ${
                                      isPlayingInPreview
                                        ? "border-white bg-[#6D28D9] text-white"
                                        : "border-white/50 bg-white/85 text-[#1B254B]"
                                    }`}
                                  >
                                    <Play className="h-4 w-4 shrink-0 fill-current" />
                                  </span>
                                </div>

                                <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-[#1B254B]/70 to-transparent p-2">
                                  <span className="inline-flex items-center gap-1 rounded-full border border-white/45 bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#1B254B] backdrop-blur-sm">
                                    <Clock className="h-2.5 w-2.5 shrink-0" />
                                    <span>{reel.durationSec || 15}s</span>
                                  </span>
                                  <span className="rounded-full border border-[#6D28D9]/30 bg-white/85 px-2 py-0.5 text-[9px] font-bold text-[#6D28D9]">
                                    {reel.photosCount || 0} fotos
                                  </span>
                                </div>
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B254B]/95 via-[#1B254B]/60 to-transparent p-2.5">
                                  <p
                                    className="truncate text-[10px] font-semibold text-white"
                                    title={reel.titulo}
                                  >
                                    {reel.titulo}
                                  </p>
                                  <p className="text-[9px] font-medium text-[#6EE7B7]">
                                    {reel.sizeKb
                                      ? reel.sizeKb >= 1024
                                        ? `${(reel.sizeKb / 1024).toFixed(1)} MB · Activo`
                                        : `${reel.sizeKb} KB · Activo`
                                      : "9:16 · Activo"}
                                  </p>
                                </div>
                              </div>

                              <div className="space-y-1.5 p-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleSelectPreviewReel(reel)}
                                  className={`inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-none px-2.5 py-1.5 text-[10px] font-semibold text-white transition-all duration-200 hover:bg-[#4338CA] ${
                                    isPlayingInPreview
                                      ? "bg-[#4338CA]"
                                      : "bg-[#6D28D9]"
                                  }`}
                                >
                                  {isPlayingInPreview ? (
                                    <>
                                      <Volume2 className="h-3 w-3 shrink-0" />
                                      <span className="truncate">Reproduciendo</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="h-3 w-3 shrink-0 fill-current" />
                                      <span className="truncate">Reproducir en Vista Previa</span>
                                    </>
                                  )}
                                </button>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadSavedReel(reel, idx)}
                                    className="inline-flex cursor-pointer items-center justify-center gap-1 truncate rounded-none bg-[#6D28D9] px-2 py-1.5 text-[10px] font-semibold text-white transition-all duration-200 hover:bg-[#4338CA]"
                                    title="Descargar este Reel"
                                  >
                                    <Download className="h-3 w-3 shrink-0" />
                                    <span className="truncate">Descargar</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingReelId === reel.idReel}
                                    onClick={() => handleDeleteSavedReel(reel)}
                                    className="inline-flex cursor-pointer items-center justify-center gap-1 truncate rounded-none bg-[#6D28D9] px-2 py-1.5 text-[10px] font-semibold text-white transition-all duration-200 hover:bg-[#4338CA] disabled:pointer-events-none disabled:opacity-45"
                                    title="Eliminar este Reel"
                                  >
                                    {deletingReelId === reel.idReel ? (
                                      "..."
                                    ) : (
                                      <>
                                        <Trash2 className="h-3 w-3 shrink-0" />
                                        <span className="truncate">Eliminar</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                </div>

                {/* Columna Derecha (5 cols en desktop, order-2 antes de Reels Creados en móvil/tablet): Vista Previa 9:16 estilo "Lighting Master / Climate Control" */}
                <div
                  ref={reelPreviewSectionRef}
                  className="order-2 lg:sticky lg:top-0 lg:col-span-5 lg:row-span-2"
                >
                  <div className="flex flex-col items-center rounded-[22px] border-[7px] border-transparent bg-gradient-to-br from-white/58 via-white/44 to-white/34 p-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.92),0_14px_34px_rgba(98,118,182,0.16)] ring-1 ring-inset ring-white/50 backdrop-blur-2xl backdrop-saturate-[1.85] sm:rounded-[24px] sm:p-5">
                    <div className="mb-3 flex w-full items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-extrabold tracking-tight text-[#1B254B]">
                        {activePreviewReel ? (
                          <>
                            <Film className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                            <span className="truncate">Reproductor de Reel · 9:16</span>
                          </>
                        ) : (
                          <>
                            <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />
                            <span className="truncate">Vista Previa en Vivo · 9:16</span>
                          </>
                        )}
                      </span>
                      <span className="shrink-0 rounded-full border border-white/70 bg-white/55 px-2.5 py-0.5 text-[10px] font-bold text-[#2457C5]">
                        Instagram Reel ·{" "}
                        {activePreviewReel
                          ? `${activePreviewReel.durationSec || 15}s`
                          : `${reelDurationSec}s`}
                      </span>
                    </div>

                    {/* Marco de teléfono vertical 9:16 adaptable en móvil, tablet y desktop */}
                    <div className="relative mx-auto w-full max-w-[205px] rounded-[26px] bg-gradient-to-tr from-[#6D28D9]/55 via-[#1652F0]/45 to-[#38BDF8]/55 p-[2px] shadow-[0_18px_45px_rgba(98,118,182,0.35)] sm:max-w-[230px] sm:rounded-[28px] lg:max-w-[242px]">
                      <div className="overflow-hidden rounded-[24px] bg-[#0B0E14] sm:rounded-[26px]">
                        {activePreviewReel ? (
                          <video
                            key={activePreviewReel.idReel}
                            src={
                              activePreviewReel.localVideoUrl ||
                              getAlbumPhotoUrl(activePreviewReel.videoUrl)
                            }
                            controls
                            autoPlay
                            playsInline
                            className="aspect-9/16 w-full bg-black object-cover"
                          />
                        ) : (
                          <canvas
                            ref={reelPreviewCanvasRef}
                            className="aspect-9/16 w-full object-cover"
                          />
                        )}
                      </div>
                    </div>

                    {/* Controles de reproducción de la Vista Previa 9:16 */}
                    <div className="mt-3.5 flex w-full flex-col gap-2">
                      {activePreviewReel ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-white/70 bg-white/50 px-3 py-2 backdrop-blur-md">
                          <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[11px] font-bold text-[#17875D]">
                            <Play className="h-3 w-3 shrink-0 fill-current" />
                            <span className="truncate">{activePreviewReel.titulo}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setActivePreviewReel(null)}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none bg-[#6D28D9] px-3 py-1 text-center text-[10px] font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 active:scale-[0.98] sm:w-auto"
                          >
                            <Palette className="h-3 w-3 shrink-0 text-[#6D28D9]" />
                            <span>Volver al editor en vivo</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={reelSelectedIds.length === 0 || reelGenerating}
                          onClick={handleToggleLiveReelPreview}
                          className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none px-4 py-2 text-xs font-semibold text-white transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45 ${
                            liveReelPlaying || reelAudioPreviewPlaying
                              ? "bg-[#4338CA] hover:bg-[#5B21B6]"
                              : "bg-[#6D28D9] hover:bg-[#4338CA]"
                          }`}
                        >
                          {liveReelPlaying || reelAudioPreviewPlaying ? (
                            <>
                              <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
                              <span>Detener reproducción en Vista Previa</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
                              <span>Reproducir Reel en Vista Previa ({reelDurationSec}s)</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Barra de progreso mientras se codifica y guarda el video */}
                    {reelGenerating && (
                      <div className="mt-3.5 w-full space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#6D28D9]">
                          <span className="inline-flex items-center gap-1.5">
                            <Hourglass className="h-3.5 w-3.5 shrink-0" />
                            <span>Renderizando y guardando Reel ({reelDurationSec}s)...</span>
                          </span>
                          <span>{reelProgress}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full border border-white/60 bg-white/50">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] via-[#1652F0] to-[#38BDF8] transition-all duration-150"
                            style={{ width: `${reelProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={reelGenerating || reelSelectedIds.length === 0}
                      onClick={handleGenerateAndSaveReel}
                      className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-none bg-[#6D28D9] px-5 py-3 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4338CA] hover:shadow-[0_12px_26px_rgba(67,56,202,0.42)] active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45"
                    >
                      {reelGenerating ? (
                        <>
                          <Hourglass className="h-4 w-4 shrink-0" />
                          <span>Creando y Guardando ({reelProgress}%)...</span>
                        </>
                      ) : (
                        <>
                          <Film className="h-4 w-4 shrink-0" />
                          <span>
                            Crear y Guardar Reel ({reelDurationSec}s · {reelSelectedIds.length} fotos)
                          </span>
                        </>
                      )}
                    </button>

                    <p className="mt-2.5 text-center text-[11px] leading-snug text-[#5E6B8A]">
                      Se guardará en la sección de Reels Creados con vigencia de {retention.retentionDays || 30} días.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>,
 document.body)
      )}
    </div>
  );
}
