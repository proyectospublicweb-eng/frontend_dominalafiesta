import { useEffect, useMemo, useRef, useState } from "react";
import { FileImage, Loader2, Maximize2, Printer, QrCode, X } from "lucide-react";
import Portal from "../Portal.jsx";

function formatFecha(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const iso = raw.slice(0, 10);
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return raw;
  const txt = d.toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

function limpiarZona(value) {
  const txt = String(value || "").trim();
  return /^ning[uú]no$/i.test(txt) ? "" : txt;
}

function unirUbicacion(lugar, municipio, estado) {
  return [lugar, municipio, estado]
    .map((v) => String(v || "").trim())
    .filter((v) => v && !/^ning[uú]no$/i.test(v))
    .join(", ");
}

function formatHora(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/hrs?\.?$/i.test(raw) || /horas$/i.test(raw) || /\bhs$/i.test(raw)) {
    return raw;
  }
  return `${raw}Hrs`;
}

function buildInitialFields(evento, invForm) {
  return {
    titulo: invForm?.nombre || evento?.nombre || "Mi Evento",
    tipo: evento?.tipo_evento || invForm?.tipo_evento || "",
    fecha: formatFecha(evento?.fecha_evento || invForm?.fecha_evento),
    hora: invForm?.hora_evento || evento?.hora_evento || "",
    lugar:
      limpiarZona(evento?.lugar) ||
      limpiarZona(invForm?.lugar) ||
      limpiarZona(evento?.direccion) ||
      "",
    municipio:
      limpiarZona(evento?.municipio) || limpiarZona(invForm?.municipio) || "",
    estado:
      limpiarZona(evento?.estado_evento) ||
      limpiarZona(invForm?.estado_evento) ||
      "",
    mensaje:
      invForm?.mensaje_invitacion ||
      "Acompáñanos a celebrar este momento tan especial.",
    anfitrion:
      evento?.anfitrion_nombre || evento?.nombre_anfitrion || "",
  };
}

const DESIGNS = [
  {
    id: "cumple",
    name: "Para Cumpleaños",
    layout: "poster",
    colors: {
      bg1: "#C98E74",
      bg2: "#B0765C",
      bg3: "#3A2019",
      glow: "#F6C6A8",
      text: "#FBF1E6",
      sub: "#F1D9C6",
      balloon: "#F3B7A4",
      balloon2: "#E9A08A",
      badgeBg: "#FFFFFF",
      badgeText: "#7A4A38",
      badgeTextSub: "#B07A63",
      cake1: "#F5DECD",
      cake2: "#E7C0AA",
      plate: "#EFE2D4",
      accent: "#D98E6A",
      sparkle: "#F6E7C6",
    },
  },
  {
    id: "general",
    name: "Evento General",
    layout: "general",
    colors: {
      bg1: "#1C1A18",
      bg2: "#2A231C",
      bg3: "#3A2A1A",
      accent: "#F09A34",
      text: "#F4F2EE",
      sub: "#CFC9C0",
      note: "#F5A94C",
    },
  },
  {
    id: "general2",
    name: "Evento General 2",
    layout: "general2",
    colors: {
      bg1: "#ECE9DE",
      bg2: "#E4E0D3",
      bg3: "#2E2B45",
      paper: "#ECE9DE",
      panel: "#2E2B45",
      panelDeep: "#262338",
      cream: "#EDE7D5",
      white: "#F5F1E6",
      accent: "#2E2B45",
    },
  },
  {
    id: "general3",
    name: "Evento General 3",
    layout: "general3",
    colors: {
      bg1: "#D8CDE8",
      bg2: "#C7B8DC",
      bg3: "#6A4C93",
      paper: "#D3C6E6",
      lavender: "#6A4C93",
      plum: "#3D2A5C",
      plumSoft: "#5B4A78",
      ink: "#3A2440",
      line: "#8E7BB0",
      white: "#FBFAFE",
      notebookCover: "#5E4380",
      accent: "#6A4C93",
    },
  },
  {
    id: "general4",
    name: "Evento General 4",
    layout: "general4",
    colors: {
      bg1: "#3A0F5E",
      bg2: "#2B0A46",
      bg3: "#24073C",
      bgTop: "#3D1163",
      bgMid: "#2C0B48",
      bgBottom: "#22063A",
      light: "#D9C4E6",
      lighter: "#EDE3F4",
      white: "#FFFFFF",
      pink: "#E3A6C6",
      pinkSoft: "#D896B8",
      accent: "#E3A6C6",
    },
  },
  {
    id: "fiestacumple",
    name: "Fiesta Cumpleaños",
    layout: "fiestacumple",
    colors: {
      bg1: "#3E6B54",
      bg2: "#1E3730",
      bg3: "#16292A",
      left1: "#5B8F6E",
      left2: "#2E4F3C",
      right1: "#2C4A44",
      right2: "#16292A",
      neon: "#B4F04A",
      neonSoft: "#8FD45A",
      outline: "rgba(235,255,242,0.9)",
      paper: "#EDEBE3",
      ink: "#232323",
      inkSoft: "#5A5A5A",
      orange: "#D98E3A",
      accent: "#B4F04A",
    },
  },
  {
    id: "fiesta",
    name: "Fiesta",
    layout: "fiesta",
    colors: {
      bg1: "#E8CDA9",
      bg2: "#141414",
      bg3: "#F2B441",
      border: "#E8CDA9",
      black: "#141414",
      cream: "#E8CDA9",
      pink: "#E05563",
      coral: "#E8743B",
      yellow: "#F2B441",
      yellowOrange: "#E9A23B",
      teal: "#2FA98C",
      accent: "#2FA98C",
    },
  },
  {
    id: "nino",
    name: "Cumpleaños Niño",
    layout: "kid",
    colors: {
      bg1: "#C9CDA8",
      bg2: "#C3C8A1",
      bg3: "#B6BC95",
      paper: "#C9CDA8",
      sage: "#3E4A33",
      sageSoft: "#5F6B4E",
      leaf1: "#8FA37C",
      leaf2: "#6E7F5C",
      leaf3: "#4E5D43",
      grass: "#7E9068",
      elephant: "#C9CBD0",
      elephantShade: "#B4B6BC",
      earInner: "#E7C9CE",
      giraffe: "#E8C87A",
      giraffeSpot: "#B98B4A",
      giraffeSnout: "#F3E2BE",
      lion: "#E9B67F",
      lionMane: "#C98A4B",
      lionFace: "#F6DFC4",
      pink: "#E9A9B0",
      accent: "#3E4A33",
    },
  },
  {
    id: "nina",
    name: "Cumpleaños Niña",
    layout: "nina",
    colors: {
      bg1: "#FFF7FB",
      bg2: "#FDE4F0",
      bg3: "#F4A9C7",
      bgTop: "#FFF9FC",
      bgBottom: "#FBD3E6",
      pink: "#F4A9C7",
      pinkDeep: "#E86AA6",
      pinkSoft: "#FBE3EF",
      blue: "#A9D4F5",
      blueDeep: "#6FB0E6",
      mustard: "#E9C46A",
      mint: "#BFE3D0",
      ink: "#C2417E",
      inkSoft: "#E86AA6",
      puppyMain: "#F3E0CB",
      puppySpot: "#C69A6C",
      earInner: "#F4C6D2",
      accent: "#E86AA6",
    },
  },
  {
    id: "infantil",
    name: "Cumpleaños Infantil",
    layout: "infantil",
    colors: {
      bg1: "#FFFBEF",
      bg2: "#FDF0E2",
      bg3: "#F7C6DE",
      bgCream: "#FFFCF3",
      blue: "#7FB8E8",
      blueDeep: "#5B9BD5",
      blueLight: "#A9D4F5",
      yellow: "#F7E07A",
      yellowDeep: "#EFC94C",
      pink: "#F6A9C6",
      pinkDeep: "#EE7FB0",
      teal: "#7FD3C8",
      purple: "#A98BD8",
      purpleDeep: "#8A6FC0",
      ink: "#5B6B8C",
      inkSoft: "#8A93A8",
      white: "#FFFFFF",
      accent: "#5B9BD5",
    },
  },
  {
    id: "infantil2",
    name: "Cumpleaños Infantil 2",
    layout: "infantil2",
    colors: {
      bg1: "#FFFFFF",
      bg2: "#EEF3FA",
      bg3: "#2E5AA8",
      bg: "#FFFFFF",
      blue: "#2E5AA8",
      blueDeep: "#234A8C",
      red: "#E0473E",
      orange: "#F26B4E",
      yellow: "#F5C542",
      ink: "#3A4A63",
      inkSoft: "#6B7A90",
      white: "#FFFFFF",
      accent: "#2E5AA8",
    },
  },
  {
    id: "gala",
    name: "Gala",
    layout: "gala",
    colors: {
      bg1: "#0E1834",
      bg2: "#152348",
      bg3: "#0B1229",
      navy: "#101C3A",
      navyDeep: "#0B1229",
      cream: "#EFE8D8",
      creamSoft: "#C9C2B2",
      accent: "#EFE8D8",
    },
  },
  {
    id: "gala2",
    name: "De Gala",
    layout: "gala2",
    colors: {
      bg1: "#0C2A22",
      bg2: "#08201A",
      bg3: "#061712",
      emerald: "#0B2620",
      emeraldDeep: "#061712",
      cream: "#EDE6CC",
      creamSoft: "#C8C0A4",
      gold: "#E4D3A0",
      accent: "#E4D3A0",
    },
  },
  {
    id: "navidad",
    name: "Invitación Navideña",
    layout: "navidad",
    colors: {
      bg1: "#0E3B2E",
      bg2: "#0A2B22",
      bg3: "#06190F",
      green: "#0E3B2E",
      greenDeep: "#06190F",
      orange: "#F0862A",
      orangeDeep: "#D96C1E",
      cream: "#F3EEDF",
      creamSoft: "#C9C2B2",
      white: "#FFFFFF",
      red: "#D9433A",
      gold: "#F2B94B",
      accent: "#F0862A",
    },
  },
  {
    id: "navidad2",
    name: "Invitación Navideña 2",
    layout: "navidad2",
    colors: {
      bg1: "#2B2622",
      bg2: "#23201D",
      bg3: "#1A1714",
      charcoal: "#2A2521",
      charcoalDeep: "#17140F",
      red: "#D9433A",
      redDeep: "#8E1B14",
      white: "#F4F1EA",
      cream: "#E9E4D8",
      gold: "#E0B45A",
      pine1: "#1E5B3A",
      pine2: "#2C7A4B",
      pine3: "#3E9A5E",
      accent: "#D9433A",
    },
  },
  {
    id: "conferencia",
    name: "Conferencia",
    layout: "conferencia",
    colors: {
      bg1: "#2A4E7A",
      bg2: "#1C3A5E",
      bg3: "#D6503A",
      blue: "#2C6FB0",
      blueDeep: "#163A5E",
      teal: "#1C7A6B",
      tealDeep: "#0E3B33",
      pink: "#B03A5B",
      pinkDeep: "#5E1630",
      red: "#D6503A",
      redDeep: "#B23E2C",
      ink: "#1E2A3A",
      inkSoft: "#6B7280",
      white: "#FFFFFF",
      accent: "#D6503A",
    },
  },
  {
    id: "conferencia2",
    name: "Conferencia 2",
    layout: "conferencia2",
    colors: {
      bg1: "#F3F3F3",
      bg2: "#E8E8E8",
      bg3: "#2F6FB2",
      bg: "#F1F1F1",
      bgEdge: "#E6E6E6",
      blue: "#2F6FB2",
      blueDeep: "#1F4E82",
      blueLight: "#8FB4DE",
      navy: "#17233A",
      ink: "#14171C",
      gray: "#6B7280",
      white: "#FFFFFF",
      accent: "#2F6FB2",
    },
  },
  {
    id: "elegante",
    name: "Elegante",
    layout: "classic",
    colors: {
      bg1: "#0B1F3A",
      bg2: "#1D4E89",
      bg3: "#081428",
      glow: "#C9A24B",
      sparkle: "#E9D8A6",
      accent: "#C9A24B",
      cardBg: "rgba(255,255,255,0.97)",
      cardText: "#12233F",
      cardSub: "#5A6B85",
    },
  },
  {
    id: "xv",
    name: "XV Años",
    layout: "xv",
    colors: {
      bg1: "#FFFFFF",
      bg2: "#DCE6F7",
      bg3: "#1B2A5B",
      paper: "#FCFDFF",
      navy: "#1B2A5B",
      navyDeep: "#12203F",
      navyLight: "#2C4A8A",
      navySoft: "#6B86B8",
      accent: "#1B2A5B",
    },
  },
  {
    id: "xv2",
    name: "XV Años 2",
    layout: "xv2",
    colors: {
      bg1: "#FFFFFF",
      bg2: "#F7EFEC",
      bg3: "#CE9E96",
      paper: "#FFFFFF",
      rose: "#CE9E96",
      roseDeep: "#C08E86",
      blush: "#F5E3DF",
      ink: "#2B2B2B",
      inkSoft: "#4A4A4A",
      botanical: "#D8BCA9",
      accent: "#CE9E96",
    },
  },
  {
    id: "xv3",
    name: "XV Años 3",
    layout: "xv3",
    colors: {
      bg1: "#EAD7F5",
      bg2: "#E2CBEF",
      bg3: "#B98FD0",
      paper: "#EAD7F5",
      title: "#B486CF",
      name: "#B98FD0",
      ink: "#4A2166",
      inkSoft: "#6B4A86",
      deep: "#5E2E82",
      petalMain: "#B98FD0",
      petalDeep: "#6A3E8E",
      leaf: "#8E5FB5",
      leafDeep: "#6A3E8E",
      butterfly: "#4E8BFF",
      butterflyDeep: "#1E3A8A",
      accent: "#B98FD0",
    },
  },
  {
    id: "boda",
    name: "Bodas",
    layout: "wedding",
    colors: {
      bg1: "#FBF7F0",
      bg2: "#E7C3BC",
      bg3: "#C9A24B",
      paper: "#FBF7F0",
      gold: "#C9A24B",
      goldSoft: "#D9BE86",
      ink: "#5F513C",
      inkSoft: "#8C7C63",
      blossom: "#E7C3BC",
      blush: "#F3D6D0",
      blushDeep: "#D9A8A1",
      leaf: "#9CAA93",
      leafSoft: "#B7C2A9",
      leafDeep: "#7F9074",
      accent: "#C9A24B",
    },
  },
  {
    id: "bodas2",
    name: "Bodas 2",
    layout: "bodas2",
    colors: {
      bg1: "#F3EBDD",
      bg2: "#4A1B5C",
      bg3: "#3A1145",
      cream: "#F3EBDD",
      creamSoft: "#EADFCB",
      purple: "#4A1B5C",
      purpleDeep: "#3A1145",
      purpleMid: "#5A2168",
      paper: "#F7F0E2",
      gold: "#C9A24B",
      goldSoft: "#D9BE86",
      ink: "#3A1145",
      inkSoft: "#6B4A78",
      petal: "#9B6BAE",
      accent: "#C9A24B",
    },
  },
  {
    id: "neon",
    name: "Neón",
    layout: "neon",
    colors: {
      bg1: "#050408",
      bg2: "#000000",
      bg3: "#0A0A12",
      bgTop: "#050408",
      bgBottom: "#000000",
      black: "#000000",
      pink: "#FF4FA8",
      pinkDeep: "#FF2D8A",
      teal: "#3FE0D0",
      tealSoft: "#8FF3EA",
      cream: "#EFE6C0",
      yellow: "#FFD24A",
      textSoft: "#C9C9C9",
      white: "#FFFFFF",
      accent: "#FF4FA8",
    },
  },
];

function hexToRgba(hex, alpha = 1) {
  let h = String(hex || "").replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const num = parseInt(h, 16);
  if (Number.isNaN(num) || h.length !== 6) {
    return `rgba(109,40,217,${alpha})`;
  }
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function pathRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function pathCircle(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
}

function pathEllipse(ctx, cx, cy, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
}

function drawSparkle(ctx, x, y, size, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.16, y - size * 0.16, x + size, y);
  ctx.quadraticCurveTo(x + size * 0.16, y + size * 0.16, x, y + size);
  ctx.quadraticCurveTo(x - size * 0.16, y + size * 0.16, x - size, y);
  ctx.quadraticCurveTo(x - size * 0.16, y - size * 0.16, x, y - size);
  ctx.fill();
  ctx.restore();
}

function drawBalloon(ctx, cx, cy, r, color) {
  const g = ctx.createRadialGradient(
    cx - r * 0.35,
    cy - r * 0.35,
    r * 0.1,
    cx,
    cy,
    r
  );
  g.addColorStop(0, "#FFE7D8");
  g.addColorStop(1, color);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
}

function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines.slice(0, maxLines);
}

function drawCake(ctx, cx, topY, w, c) {
  const h = w * 0.64;
  const left = cx - w / 2;
  const bodyTop = topY + 60;
  const plateY = topY + h + 34;

  ctx.fillStyle = "rgba(0,0,0,0.22)";
  pathEllipse(ctx, cx, plateY + 12, w * 0.62, 26);
  ctx.fill();

  ctx.fillStyle = c.plate || "#EFE2D4";
  pathEllipse(ctx, cx, plateY, w * 0.58, 30);
  ctx.fill();

  const bodyH = plateY - bodyTop;
  const g = ctx.createLinearGradient(0, bodyTop, 0, plateY);
  g.addColorStop(0, c.cake1);
  g.addColorStop(1, c.cake2);
  pathRoundRect(ctx, left + 26, bodyTop, w - 52, bodyH, 30);
  ctx.fillStyle = g;
  ctx.fill();

  const dots = [
    [-0.28, 0.35, "#8FB3A0"],
    [-0.1, 0.5, "#E7B84B"],
    [0.12, 0.38, "#C97B8E"],
    [0.3, 0.55, "#7FA9C9"],
    [0.02, 0.7, "#E7B84B"],
    [-0.34, 0.68, "#C97B8E"],
    [0.24, 0.72, "#8FB3A0"],
  ];
  dots.forEach(([fx, fy, col]) => {
    const dx = cx + fx * w;
    const dy = bodyTop + fy * bodyH;
    ctx.beginPath();
    ctx.arc(dx, dy, 11, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  const n = 9;
  const span = w - 52 - 60;
  const swirlR = span / (n * 1.55);
  for (let i = 0; i < n; i++) {
    const sx = left + 26 + 30 + i * (span / (n - 1));
    ctx.beginPath();
    ctx.arc(sx, bodyTop + 4, swirlR, 0, Math.PI * 2);
    ctx.fillStyle = c.cake1;
    ctx.fill();
  }

  const candleH = 58;
  const candleCount = 5;
  for (let i = 0; i < candleCount; i++) {
    const px = cx + (i - (candleCount - 1) / 2) * (w * 0.12);
    const baseY = bodyTop - 6;
    ctx.fillStyle = i % 2 === 0 ? "#F7E9D6" : "#E9B48E";
    pathRoundRect(ctx, px - 4, baseY - candleH, 8, candleH, 4);
    ctx.fill();
    const fy = baseY - candleH - 14;
    const fg = ctx.createRadialGradient(px, fy, 1, px, fy, 16);
    fg.addColorStop(0, "#FFF1B8");
    fg.addColorStop(0.6, "#FFC15E");
    fg.addColorStop(1, "rgba(255,150,60,0.15)");
    pathEllipse(ctx, px, fy, 7, 16);
    ctx.fillStyle = fg;
    ctx.fill();
  }
}

function drawPoster(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, c.bg1);
  bg.addColorStop(0.5, c.bg2);
  bg.addColorStop(1, c.bg3);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const rg = ctx.createRadialGradient(W / 2, 980, 80, W / 2, 980, 620);
  rg.addColorStop(0, hexToRgba(c.glow, 0.55));
  rg.addColorStop(1, hexToRgba(c.glow, 0));
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  drawBalloon(ctx, 30, 40, 150, c.balloon);
  drawBalloon(ctx, 150, 150, 46, c.balloon2);
  drawBalloon(ctx, 985, 470, 120, c.balloon);
  drawBalloon(ctx, 64, 720, 58, c.balloon2);

  ctx.strokeStyle = hexToRgba(c.text, 0.25);
  ctx.lineWidth = 2;
  pathRoundRect(ctx, 24, 24, W - 48, H - 48, 34);
  ctx.stroke();

  [
    [130, 110, 11],
    [300, 80, 7],
    [700, 95, 9],
    [865, 150, 12],
    [155, 400, 8],
    [905, 420, 10],
    [220, 650, 8],
    [820, 690, 10],
    [300, 1000, 8],
    [690, 1030, 10],
    [500, 120, 6],
    [820, 270, 7],
    [120, 520, 7],
  ].forEach(([x, y, s]) => drawSparkle(ctx, x, y, s, c.sparkle, 0.9));

  ctx.textAlign = "center";
  ctx.fillStyle = c.text;
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText("E S   M I", W / 2, 158);
  ctx.font = "italic 800 92px Georgia, 'Times New Roman', serif";
  ctx.fillText("Cumpleaños", W / 2, 258);
  ctx.fillStyle = c.sub;
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText("¡VEN CONMIGO A CELEBRAR!", W / 2, 312);

  const badgeW = 720;
  const badgeX = W / 2 - badgeW / 2;
  const by = 356;
  ctx.font = "800 42px Arial, sans-serif";
  const dateLines = wrapText(
    ctx,
    fields.fecha || "Fecha por confirmar",
    badgeW - 90,
    2
  );
  ctx.font = "700 24px Arial, sans-serif";
  const horaLines = fields.hora
    ? wrapText(ctx, `Hora: ${fields.hora}`, badgeW - 90, 2)
    : [];
  ctx.font = "600 22px Arial, sans-serif";
  const lugarLines = fields.lugar
    ? wrapText(ctx, fields.lugar, badgeW - 90, 2)
    : [];
  const lineH = 50;
  const badgeH =
    64 +
    dateLines.length * lineH +
    (horaLines.length ? 8 + horaLines.length * 28 : 0) +
    (lugarLines.length ? 14 + lugarLines.length * 30 : 0);

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.28)";
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  pathRoundRect(ctx, badgeX, by, badgeW, badgeH, 26);
  ctx.fillStyle = c.badgeBg;
  ctx.fill();
  ctx.restore();

  let ty = by + 58;
  ctx.fillStyle = c.badgeText;
  ctx.font = "800 42px Arial, sans-serif";
  dateLines.forEach((ln) => {
    ctx.fillText(ln, W / 2, ty);
    ty += lineH;
  });
  if (horaLines.length) {
    ctx.fillStyle = c.badgeTextSub || c.badgeText;
    ctx.font = "700 24px Arial, sans-serif";
    ty += 2;
    horaLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, ty);
      ty += 28;
    });
  }
  if (lugarLines.length) {
    ctx.fillStyle = c.badgeTextSub || c.badgeText;
    ctx.font = "600 22px Arial, sans-serif";
    ty += 2;
    lugarLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, ty);
      ty += 30;
    });
  }

  let my = by + badgeH + 44;
  if (fields.mensaje) {
    ctx.fillStyle = c.sub;
    ctx.font = "italic 24px Georgia, serif";
    const mLines = wrapText(ctx, fields.mensaje, 760, 2);
    mLines.forEach((ln) => {
      ctx.fillText(ln, W / 2, my);
      my += 32;
    });
  }

  drawCake(ctx, W / 2, 720, 360, c);

  const extras = [];
  if (fields.anfitrion) extras.push(`Anfitrión: ${fields.anfitrion}`);
  if (extras.length) {
    ctx.fillStyle = hexToRgba(c.text, 0.92);
    ctx.font = "600 22px Arial, sans-serif";
    ctx.fillText(extras.join("   ·   "), W / 2, 1050);
  }

  const fX = 70;
  const fY = 1108;
  const fW = W - 140;
  const fH = 214;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  pathRoundRect(ctx, fX, fY, fW, fH, 26);
  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.fill();
  ctx.restore();

  const qrSize = 150;
  const qrX = fX + fW - 40 - qrSize;
  const qrY = fY + (fH - qrSize) / 2;
  if (qrImage) {
    ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qrX, qrY, qrSize, qrSize);
  }
  ctx.strokeStyle = hexToRgba(c.accent, 0.35);
  ctx.lineWidth = 2;
  pathRoundRect(ctx, qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 14);
  ctx.stroke();

  ctx.textAlign = "left";
  const tx = fX + 44;
  ctx.fillStyle = c.badgeText;
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText("Escanea y confirma", tx, fY + 64);
  ctx.fillText("tu asistencia", tx, fY + 102);
  ctx.fillStyle = "#6B7280";
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText("Regístrate en Recuerdalo.com.mx", tx, fY + 140);
  ctx.fillStyle = c.accent;
  ctx.font = "800 24px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", tx, fY + 182);
  ctx.textAlign = "center";
}

function drawClassic(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, c.bg1);
  grad.addColorStop(0.55, c.bg2);
  grad.addColorStop(1, c.bg3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.globalAlpha = 0.14;
  ctx.fillStyle = "#FFFFFF";
  pathCircle(ctx, 130, 150, 190);
  ctx.fill();
  pathCircle(ctx, W - 90, 380, 150);
  ctx.fill();
  pathCircle(ctx, 90, H - 200, 230);
  ctx.fill();
  pathCircle(ctx, W - 130, H - 110, 170);
  ctx.fill();
  ctx.globalAlpha = 1;

  const cardX = 70;
  const cardY = 90;
  const cardW = W - 140;
  const cardH = H - 180;
  ctx.save();
  ctx.shadowColor = "rgba(10,6,30,0.35)";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 26;
  pathRoundRect(ctx, cardX, cardY, cardW, cardH, 46);
  ctx.fillStyle = c.cardBg || "rgba(255,255,255,0.97)";
  ctx.fill();
  ctx.restore();

  drawSparkle(ctx, cardX + 74, cardY + 74, 12, c.sparkle, 0.85);
  drawSparkle(ctx, cardX + cardW - 74, cardY + 66, 9, c.sparkle, 0.7);
  drawSparkle(ctx, cardX + cardW - 52, cardY + 150, 7, c.sparkle, 0.55);

  const cx = W / 2;
  const innerW = cardW - 130;
  let y = cardY + 78;

  ctx.textAlign = "center";
  ctx.fillStyle = c.accent;
  ctx.font = "700 22px Arial, sans-serif";
  ctx.fillText("INVITACIÓN DIGITAL", cx, y);
  y += 40;

  ctx.fillStyle = c.cardText;
  ctx.font = "800 58px Georgia, 'Times New Roman', serif";
  const titleLines = wrapText(ctx, fields.titulo, innerW, 2);
  titleLines.forEach((ln) => {
    ctx.fillText(ln, cx, y);
    y += 66;
  });
  y += 6;

  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 60, y);
  ctx.lineTo(cx + 60, y);
  ctx.stroke();
  y += 42;

  if (fields.tipo) {
    ctx.fillStyle = c.cardSub;
    ctx.font = "600 26px Arial, sans-serif";
    ctx.fillText(String(fields.tipo).toUpperCase(), cx, y);
    y += 40;
  }

  const fechaHora = [fields.fecha, fields.hora].filter(Boolean).join("  ·  ");
  if (fechaHora) {
    ctx.fillStyle = c.cardText;
    ctx.font = "700 30px Arial, sans-serif";
    const lines = wrapText(ctx, fechaHora, innerW, 2);
    lines.forEach((ln) => {
      ctx.fillText(ln, cx, y);
      y += 38;
    });
    y += 10;
  }

  if (fields.lugar) {
    ctx.fillStyle = c.cardSub;
    ctx.font = "500 26px Arial, sans-serif";
    const lines = wrapText(ctx, fields.lugar, innerW, 2);
    lines.forEach((ln) => {
      ctx.fillText(ln, cx, y);
      y += 34;
    });
    y += 14;
  }

  if (fields.mensaje) {
    ctx.fillStyle = "#4B5563";
    ctx.font = "italic 26px Georgia, 'Times New Roman', serif";
    const lines = wrapText(ctx, fields.mensaje, innerW, 3);
    lines.forEach((ln) => {
      ctx.fillText(ln, cx, y);
      y += 34;
    });
    y += 14;
  }

  if (fields.anfitrion) {
    ctx.fillStyle = c.cardSub;
    ctx.font = "600 24px Arial, sans-serif";
    ctx.fillText(`Anfitrión: ${fields.anfitrion}`, cx, y);
  }

  const qrSize = 250;
  const qrBoxTop = cardY + cardH - 428;
  const qrX = cx - qrSize / 2;
  const qrY = qrBoxTop + 24;

  pathRoundRect(ctx, qrX - 24, qrBoxTop, qrSize + 48, qrSize + 48, 28);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = hexToRgba(c.accent, 0.25);
  ctx.lineWidth = 2;
  ctx.stroke();

  if (qrImage) {
    ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qrX, qrY, qrSize, qrSize);
  }

  ctx.fillStyle = c.cardText;
  ctx.font = "800 28px Arial, sans-serif";
  ctx.fillText("Escanea y confirma tu asistencia", cx, qrBoxTop + qrSize + 88);
  ctx.fillStyle = c.cardSub;
  ctx.font = "500 21px Arial, sans-serif";
  ctx.fillText(
    "Regístrate en Recuerdalo.com.mx",
    cx,
    qrBoxTop + qrSize + 120
  );
  ctx.fillStyle = c.accent;
  ctx.font = "800 22px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", cx, cardY + cardH - 32);
}

const SCRIPT_FONT =
  '"Segoe Script","Brush Script MT","Lucida Handwriting",cursive';

function goldHLine(ctx, x1, y, x2, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

function goldVLine(ctx, x, y1, y2, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.stroke();
}

function drawHeart(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -6, -18, 4, 0, 16);
  ctx.bezierCurveTo(18, 4, 9, -6, 0, 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawOrnament(ctx, cx, y, w, color) {
  goldHLine(ctx, cx - w / 2, y, cx - 20, color);
  goldHLine(ctx, cx + 20, y, cx + w / 2, color);
  drawHeart(ctx, cx, y - 3, 10, color);
}

function drawLeaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wid, -len * 0.45, 0, -len);
  ctx.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -len * 0.9);
  ctx.stroke();
  ctx.restore();
}

function drawRose(ctx, x, y, r, pal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = pal.blush;
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      r * (0.8 - i * 0.14),
      Math.PI * 0.25 + i * 0.9,
      Math.PI * 1.15 + i * 0.9
    );
    ctx.strokeStyle = i % 2 ? pal.blushDeep : pal.blossom;
    ctx.lineWidth = r * 0.13;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = pal.blushDeep;
  ctx.fill();
  ctx.restore();
}

function drawFloralCluster(ctx, x, y, rotation, pal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  [
    [60, 120],
    [120, 20],
    [180, 90],
    [220, 180],
    [90, 170],
    [150, 230],
    [40, 240],
    [200, 60],
    [110, 60],
  ].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  drawLeaf(ctx, 40, 30, 140, 34, 0.7, pal.leaf);
  drawLeaf(ctx, 90, 20, 160, 38, 1.0, pal.leafSoft);
  drawLeaf(ctx, 20, 90, 130, 30, 1.6, pal.leafDeep);
  drawLeaf(ctx, 120, 70, 150, 34, 0.3, pal.leaf);
  drawLeaf(ctx, 60, 150, 120, 28, 2.1, pal.leafSoft);
  drawLeaf(ctx, 170, 120, 140, 32, -0.2, pal.leaf);

  drawRose(ctx, 70, 60, 42, pal);
  drawRose(ctx, 150, 70, 34, pal);
  drawRose(ctx, 30, 140, 30, pal);

  ctx.fillStyle = pal.blushDeep;
  [
    [110, 140],
    [180, 160],
    [70, 200],
  ].forEach(([dx, dy]) => {
    ctx.beginPath();
    ctx.arc(dx, dy, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawBracket(ctx, x, y, sx, sy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + sx * 26, y);
  ctx.lineTo(x + sx * 8, y);
  ctx.quadraticCurveTo(x, y, x, y + sy * 8);
  ctx.lineTo(x, y + sy * 26);
  ctx.stroke();
}

function drawFrame(ctx, W, H, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  pathRoundRect(ctx, 40, 40, W - 80, H - 80, 10);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  pathRoundRect(ctx, 52, 52, W - 104, H - 104, 6);
  ctx.stroke();
  drawBracket(ctx, 40, 40, 1, 1, color);
  drawBracket(ctx, W - 40, 40, -1, 1, color);
  drawBracket(ctx, 40, H - 40, 1, -1, color);
  drawBracket(ctx, W - 40, H - 40, -1, -1, color);
}

function drawScriptFit(ctx, text, cx, y, maxWidth, baseSize, color) {
  let size = baseSize;
  do {
    ctx.font = `italic 800 ${size}px ${SCRIPT_FONT}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 6;
  } while (size > 44);
  ctx.fillStyle = color;
  ctx.fillText(text, cx, y);
}

function splitWeddingNames(titulo) {
  const raw = String(titulo || "").trim();
  const parts = raw.split(/\s*&\s*|\s+y\s+/i);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return { a: parts[0].trim(), b: parts.slice(1).join(" ").trim() };
  }
  return { a: raw || "Novia & Novio", b: null };
}

function parseFechaParts(str) {
  const s = String(str || "").toLowerCase();
  const months = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ];
  const monthShort = [
    "ENE",
    "FEB",
    "MAR",
    "ABR",
    "MAY",
    "JUN",
    "JUL",
    "AGO",
    "SEP",
    "OCT",
    "NOV",
    "DIC",
  ];
  const weekdays = [
    "domingo",
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado",
  ];
  const wdShort = [
    "DOMINGO",
    "LUNES",
    "MARTES",
    "MIÉRCOLES",
    "JUEVES",
    "VIERNES",
    "SÁBADO",
  ];

  const numeric = s.match(/(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (numeric) {
    const day = parseInt(numeric[1], 10);
    const monthIdx = parseInt(numeric[2], 10) - 1;
    const year = numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3];
    return {
      weekday: "",
      day: String(day),
      month: monthShort[monthIdx] || "",
      year,
    };
  }

  const dayMatch = s.match(/(\d{1,2})/);
  const yearMatch = s.match(/(\d{4})/);
  const monthIdx = months.findIndex((m) => s.includes(m));
  const weekdayIdx = weekdays.findIndex((w) => s.includes(w));
  if (!dayMatch || monthIdx < 0) return null;
  return {
    weekday: weekdayIdx >= 0 ? wdShort[weekdayIdx] : "",
    day: String(parseInt(dayMatch[1], 10)),
    month: months[monthIdx].toUpperCase(),
    year: yearMatch ? yearMatch[1] : "",
  };
}

function drawDateBlock(ctx, cx, y, w, parts, rawFecha, c) {
  const x = cx - w / 2;
  goldHLine(ctx, x, y - 40, x + w, y - 40, c.gold);
  goldHLine(ctx, x, y + 44, x + w, y + 44, c.gold);
  goldVLine(ctx, x + w * 0.28, y - 40, y + 44, c.gold);
  goldVLine(ctx, x + w * 0.72, y - 40, y + 44, c.gold);

  ctx.textAlign = "center";
  if (!parts) {
    ctx.fillStyle = c.ink;
    ctx.font = "600 26px Georgia, serif";
    ctx.fillText(String(rawFecha || "Fecha por confirmar"), cx, y + 8);
    return;
  }
  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 18px Arial, sans-serif";
  ctx.fillText(parts.weekday || "", x + w * 0.14, y + 8);
  ctx.fillStyle = c.gold;
  ctx.font = "800 60px Georgia, serif";
  ctx.fillText(parts.day, cx, y + 18);
  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 16px Arial, sans-serif";
  ctx.fillText(
    `${parts.month}${parts.year ? " " + parts.year : ""}`,
    x + w * 0.86,
    y + 8
  );
}

function drawWeddingQr(ctx, cx, y, qrImage, c) {
  const w = 500;
  const h = 150;
  const x = cx - w / 2;
  pathRoundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = hexToRgba(c.gold, 0.55);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const qs = 108;
  const qx = x + 22;
  const qy = y + (h - qs) / 2;
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qx, qy, qs, qs);
  }

  ctx.textAlign = "left";
  const tx = qx + qs + 22;
  ctx.fillStyle = c.ink;
  ctx.font = "700 20px Georgia, serif";
  ctx.fillText("Confirma tu asistencia", tx, y + 58);
  ctx.fillStyle = c.inkSoft;
  ctx.font = "500 15px Arial, sans-serif";
  ctx.fillText("Escanea el QR y regístrate", tx, y + 84);
  ctx.fillStyle = c.gold;
  ctx.font = "700 17px Georgia, serif";
  ctx.fillText("Recuerdalo.com.mx", tx, y + 110);
  ctx.textAlign = "center";
}

function drawWedding(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, W, H);

  drawFrame(ctx, W, H, c.gold);
  drawFloralCluster(ctx, 44, 44, 0, c);
  drawFloralCluster(ctx, 956, 1370, Math.PI, c);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.ink;
  ctx.font = "600 22px Georgia, serif";
  ctx.fillText("CON LA BENDICIÓN DE DIOS", cx, 150);
  ctx.fillText("Y DE NUESTROS PADRES", cx, 180);

  drawOrnament(ctx, cx, 214, 300, c.gold);

  const names = splitWeddingNames(fields.titulo);
  if (names.b) {
    drawScriptFit(ctx, names.a, cx, 330, 760, 104, c.ink);
    ctx.fillStyle = c.gold;
    ctx.font = "italic 700 46px Georgia, serif";
    ctx.fillText("&", cx, 402);
    drawScriptFit(ctx, names.b, cx, 512, 760, 104, c.ink);
  } else {
    const lines = wrapText(ctx, names.a, 760, 2);
    let ny = 340;
    lines.forEach((ln) => {
      drawScriptFit(ctx, ln, cx, ny, 760, 96, c.ink);
      ny += 104;
    });
  }

  drawOrnament(ctx, cx, 566, 300, c.gold);

  const msg =
    fields.mensaje ||
    "NOS ENCANTARÍA QUE NOS ACOMPAÑES A CELEBRAR NUESTRA BODA";
  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 15px Arial, sans-serif";
  const msgLines = wrapText(ctx, msg.toUpperCase(), 560, 2);
  let my = 610;
  msgLines.forEach((ln) => {
    ctx.fillText(ln, cx, my);
    my += 24;
  });

  const parts = parseFechaParts(fields.fecha);
  drawDateBlock(ctx, cx, 706, 560, parts, fields.fecha, c);

  if (fields.hora) {
    ctx.fillStyle = c.ink;
    ctx.font = "italic 600 34px Georgia, serif";
    ctx.fillText(`a las ${fields.hora}`, cx, 804);
  }

  drawOrnament(ctx, cx, 842, 240, c.gold);

  let cy = 890;
  ctx.fillStyle = c.gold;
  ctx.font = "700 18px Arial, sans-serif";
  ctx.fillText("CEREMONIA", cx, cy);
  goldHLine(ctx, cx - 150, cy + 16, cx + 150, cy + 16, c.gold);
  if (fields.lugar) {
    ctx.fillStyle = c.inkSoft;
    ctx.font = "500 20px Georgia, serif";
    const ll = wrapText(ctx, fields.lugar, 520, 2);
    let ly = cy + 44;
    ll.forEach((ln) => {
      ctx.fillText(ln, cx, ly);
      ly += 24;
    });
  }

  cy = 1000;
  ctx.fillStyle = c.gold;
  ctx.font = "700 18px Arial, sans-serif";
  ctx.fillText("RECEPCIÓN", cx, cy);
  goldHLine(ctx, cx - 150, cy + 16, cx + 150, cy + 16, c.gold);
  ctx.fillStyle = c.inkSoft;
  ctx.font = "500 20px Georgia, serif";
  ctx.fillText("Misma sede", cx, cy + 44);

  drawHeart(ctx, cx, 1078, 22, c.gold);
  drawWeddingQr(ctx, cx, 1116, qrImage, c);
}

function drawCornerDots(ctx, corner, W, H, color) {
  ctx.save();
  ctx.beginPath();
  if (corner === "tl") {
    ctx.moveTo(0, 0);
    ctx.lineTo(400, 0);
    ctx.lineTo(0, 520);
    ctx.closePath();
  } else {
    ctx.moveTo(W, H);
    ctx.lineTo(W - 400, H);
    ctx.lineTo(W, H - 520);
    ctx.closePath();
  }
  ctx.clip();
  ctx.globalAlpha = 0.09;
  ctx.fillStyle = color;
  for (let y = 0; y < H; y += 22) {
    for (let x = 0; x < W; x += 22) {
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFitText(ctx, text, cx, y, maxWidth, baseSize, weight, family, color) {
  let size = baseSize;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 4;
  } while (size > 30);
  ctx.fillStyle = color;
  ctx.fillText(text, cx, y);
}

function drawCalIcon(ctx, cx, cy, color) {
  const w = 34;
  const h = 30;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  pathRoundRect(ctx, cx - w / 2, cy - h / 2, w, h, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h / 2 + 9);
  ctx.lineTo(cx + w / 2, cy - h / 2 + 9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.28, cy - h / 2 - 6);
  ctx.lineTo(cx - w * 0.28, cy - h / 2 + 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.28, cy - h / 2 - 6);
  ctx.lineTo(cx + w * 0.28, cy - h / 2 + 2);
  ctx.stroke();
  ctx.fillStyle = color;
  [
    [-0.22, 0.05],
    [0, 0.05],
    [0.22, 0.05],
    [-0.22, 0.28],
    [0, 0.28],
  ].forEach(([fx, fy]) => {
    ctx.beginPath();
    ctx.arc(cx + fx * w, cy + fy * h, 2.2, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawClockIcon(ctx, cx, cy, color) {
  const r = 15;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - r * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r * 0.55, cy + 3);
  ctx.stroke();
}

function drawPinIcon(ctx, cx, cy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 5, 12, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 8.5, cy + 4);
  ctx.lineTo(cx, cy + 16);
  ctx.lineTo(cx + 8.5, cy + 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - 5, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawIconRow(ctx, cx, topY, iconDraw, lines, c, fontPx = 26) {
  const lineH = fontPx + 10;
  ctx.font = `600 ${fontPx}px Arial, sans-serif`;
  const textW = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
  const iconW = 46;
  const gap = 16;
  const totalW = iconW + gap + textW;
  const startX = cx - totalW / 2;
  const blockH = lines.length * lineH;
  iconDraw(ctx, startX + iconW / 2, topY + blockH / 2 - 10, c.accent);
  ctx.textAlign = "left";
  ctx.fillStyle = c.text;
  ctx.font = `600 ${fontPx}px Arial, sans-serif`;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, startX + iconW + gap, topY + fontPx - 4 + i * lineH);
  });
  ctx.textAlign = "center";
  return blockH;
}

function drawEventQr(ctx, cx, y, qrImage, c) {
  const w = 520;
  const h = 150;
  const x = cx - w / 2;
  pathRoundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  const qs = 108;
  const qx = x + 22;
  const qy = y + (h - qs) / 2;
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.textAlign = "left";
  const tx = qx + qs + 22;
  ctx.fillStyle = "#1C1A18";
  ctx.font = "700 20px Arial, sans-serif";
  ctx.fillText("Confirma tu asistencia", tx, y + 58);
  ctx.fillStyle = "#6B6B6B";
  ctx.font = "500 15px Arial, sans-serif";
  ctx.fillText("Escanea el QR y regístrate", tx, y + 84);
  ctx.fillStyle = c.accent;
  ctx.font = "700 17px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", tx, y + 110);
  ctx.textAlign = "center";
}

function drawGeneral(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, c.bg1);
  g.addColorStop(0.5, c.bg2);
  g.addColorStop(1, c.bg3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  drawCornerDots(ctx, "tl", W, H, c.accent);
  drawCornerDots(ctx, "br", W, H, c.accent);

  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = "#FFFFFF";
  ctx.translate(120, 90);
  ctx.rotate(-0.55);
  ctx.fillRect(-160, -50, 320, 100);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.fillStyle = "#FFFFFF";
  ctx.translate(W - 120, H - 90);
  ctx.rotate(-0.55);
  ctx.fillRect(-220, -60, 440, 120);
  ctx.restore();

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.font = "900 84px Arial, sans-serif";
  const title = String(fields.titulo || "EVENTO").toUpperCase();
  const tLines = wrapText(ctx, title, 840, 2);
  let ty = 250;
  tLines.forEach((ln) => {
    drawFitText(ctx, ln, cx, ty, 840, 84, "900", "Arial, sans-serif", c.text);
    ty += 88;
  });

  const sub = String(fields.tipo || "Evento General").toUpperCase();
  const spaced = sub.split("").join(" ");
  drawFitText(ctx, spaced, cx, ty + 16, 780, 26, "700", "Arial, sans-serif", c.accent);
  ty += 66;

  drawFitText(ctx, "INVITACIÓN", cx, ty + 74, 820, 82, "900", "Arial, sans-serif", c.accent);
  ty += 128;

  const desc = fields.mensaje || "Acompáñanos a celebrar este evento.";
  ctx.fillStyle = c.sub;
  ctx.font = "500 26px Arial, sans-serif";
  const dLines = wrapText(ctx, desc, 760, 3);
  let dy = ty + 18;
  dLines.forEach((ln) => {
    ctx.fillText(ln, cx, dy);
    dy += 38;
  });
  ty = dy + 16;

  if (fields.fecha) {
    ctx.font = "600 26px Arial, sans-serif";
    const fl = wrapText(ctx, fields.fecha, 520, 2);
    ty += drawIconRow(ctx, cx, ty, drawCalIcon, fl, c, 26) + 18;
  }
  if (fields.hora) {
    ty += drawIconRow(ctx, cx, ty, drawClockIcon, [fields.hora], c, 26) + 18;
  }
  if (fields.lugar) {
    ctx.font = "600 26px Arial, sans-serif";
    const ll = wrapText(ctx, fields.lugar, 520, 2);
    ty += drawIconRow(ctx, cx, ty, drawPinIcon, ll, c, 26) + 10;
  }

  const noteParts = [];
  if (fields.anfitrion) noteParts.push(`Anfitrión: ${fields.anfitrion}`);
  if (noteParts.length) {
    ctx.fillStyle = c.note || c.accent;
    ctx.font = "500 22px Arial, sans-serif";
    const nl = wrapText(ctx, noteParts.join("   ·   "), 720, 2);
    let ny = ty + 34;
    nl.forEach((ln) => {
      ctx.fillText(ln, cx, ny);
      ny += 30;
    });
    ty = ny + 4;
  }

  ctx.strokeStyle = hexToRgba(c.accent, 0.5);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 350, ty + 30);
  ctx.lineTo(cx + 350, ty + 30);
  ctx.stroke();

  drawEventQr(ctx, cx, 1180, qrImage, c);
}

function drawWatercolorWash(ctx, side, W, H, color) {
  ctx.save();
  ctx.filter = "blur(18px)";
  const blobs =
    side === "left"
      ? [
          [50, 110, 120],
          [28, 280, 120],
          [90, 430, 95],
          [38, 560, 110],
          [70, 700, 95],
          [18, 180, 90],
        ]
      : [
          [950, 820, 120],
          [985, 1000, 130],
          [900, 1120, 105],
          [970, 1260, 120],
          [885, 1355, 90],
          [995, 900, 100],
        ];
  ctx.fillStyle = color;
  blobs.forEach(([x, y, r]) => {
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  ctx.save();
  ctx.fillStyle = color;
  const dots =
    side === "left"
      ? [
          [195, 90, 7],
          [228, 165, 4],
          [165, 360, 6],
          [250, 470, 5],
          [150, 620, 4],
          [268, 300, 3],
        ]
      : [
          [760, 780, 6],
          [822, 900, 5],
          [738, 1000, 7],
          [880, 1180, 4],
          [720, 1280, 5],
          [800, 1350, 4],
        ];
  dots.forEach(([x, y, r]) => {
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawLeafBranch(ctx, x, y, angle, scale, colorMain, colorLight) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = colorMain;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(26, 120, 14, 244);
  ctx.stroke();
  [
    [8, 44, -0.7, 74, 20],
    [12, 96, 0.7, 84, 22],
    [8, 150, -0.7, 76, 20],
    [12, 204, 0.7, 68, 18],
    [16, 244, -0.5, 56, 15],
  ].forEach(([lx, ly, la, len, wid], i) => {
    drawLeaf(ctx, lx, ly, len, wid, la, i % 2 ? colorLight : colorMain);
  });
  ctx.restore();
}

function drawXvRow(ctx, cx, topY, iconDraw, label, valueLines, c) {
  const fontLabel = 18;
  const fontVal = 26;
  const lineH = 32;
  const labelGap = 8;

  ctx.font = `700 ${fontLabel}px Arial, sans-serif`;
  const labelW = ctx.measureText(label).width;
  ctx.font = `500 ${fontVal}px Georgia, serif`;
  const valueW = Math.max(0, ...valueLines.map((l) => ctx.measureText(l).width));
  const blockW = Math.max(labelW, valueW);
  const iconW = 46;
  const gap = 16;
  const startX = cx - (iconW + gap + blockW) / 2;
  const valueH = valueLines.length * lineH;
  const totalH = fontLabel + labelGap + valueH;

  iconDraw(ctx, startX + iconW / 2, topY + totalH / 2 - 4, c.navy);

  ctx.textAlign = "left";
  ctx.fillStyle = c.navy;
  ctx.font = `700 ${fontLabel}px Arial, sans-serif`;
  ctx.fillText(label, startX + iconW + gap, topY + fontLabel);
  ctx.fillStyle = c.navyDeep;
  ctx.font = `500 ${fontVal}px Georgia, serif`;
  let vy = topY + fontLabel + labelGap + fontVal - 6;
  valueLines.forEach((ln) => {
    ctx.fillText(ln, startX + iconW + gap, vy);
    vy += lineH;
  });
  ctx.textAlign = "center";
  return totalH;
}

function drawXvQr(ctx, cx, y, qrImage, c) {
  const w = 480;
  const h = 140;
  const x = cx - w / 2;
  pathRoundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = hexToRgba(c.navy, 0.4);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const qs = 100;
  const qx = x + 20;
  const qy = y + (h - qs) / 2;
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qx, qy, qs, qs);
  }

  ctx.textAlign = "left";
  const tx = qx + qs + 20;
  ctx.fillStyle = c.navyDeep;
  ctx.font = "700 19px Georgia, serif";
  ctx.fillText("Confirma tu asistencia", tx, y + 54);
  ctx.fillStyle = c.navySoft;
  ctx.font = "500 14px Arial, sans-serif";
  ctx.fillText("Escanea el QR y regístrate", tx, y + 78);
  ctx.fillStyle = c.navy;
  ctx.font = "700 16px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", tx, y + 102);
  ctx.textAlign = "center";
}

function drawXV(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, W, H);

  drawWatercolorWash(ctx, "left", W, H, c.navy);
  drawWatercolorWash(ctx, "right", W, H, c.navy);

  ctx.strokeStyle = c.navy;
  ctx.lineWidth = 3;
  pathRoundRect(ctx, 34, 34, W - 68, H - 68, 8);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  pathRoundRect(ctx, 46, 46, W - 92, H - 92, 6);
  ctx.stroke();
  drawBracket(ctx, 34, 34, 1, 1, c.navy);
  drawBracket(ctx, W - 34, 34, -1, 1, c.navy);
  drawBracket(ctx, 34, H - 34, 1, -1, c.navy);
  drawBracket(ctx, W - 34, H - 34, -1, -1, c.navy);

  drawLeafBranch(ctx, 880, 30, 0.5, 1.05, c.navy, c.navyLight);
  drawLeafBranch(ctx, 958, 70, 1.05, 0.85, c.navyLight, c.navy);
  drawLeafBranch(ctx, 120, 1396, Math.PI, 1.05, c.navy, c.navyLight);
  drawLeafBranch(ctx, 56, 1358, Math.PI * 1.12, 0.9, c.navyLight, c.navy);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.navyDeep;
  ctx.font = "600 20px Georgia, serif";
  ctx.fillText("ESTÁS INVITADO A", cx, 152);
  ctx.fillText("CELEBRAR", cx, 182);
  drawOrnament(ctx, cx, 212, 240, c.navy);

  [
    [cx - 230, 300, 10],
    [cx + 240, 340, 12],
    [cx - 200, 470, 8],
    [cx + 210, 520, 10],
    [cx - 160, 620, 7],
    [cx + 180, 640, 8],
  ].forEach(([x, y, s]) => drawSparkle(ctx, x, y, s, c.navyLight, 0.8));

  const name = String(fields.titulo || "Mis XV Años").trim();
  drawScriptFit(ctx, name, cx, 320, 560, 94, c.navyDeep);

  ctx.fillStyle = "rgba(44,74,138,0.35)";
  ctx.font = "900 210px Georgia, serif";
  ctx.fillText("15", cx + 8, 512);
  ctx.fillStyle = c.navyDeep;
  ctx.fillText("15", cx, 504);

  ctx.fillStyle = c.navyLight;
  ctx.font = `italic 700 46px ${SCRIPT_FONT}`;
  ctx.fillText("años", cx + 150, 450);

  ctx.fillStyle = c.navyDeep;
  ctx.font = `italic 700 60px ${SCRIPT_FONT}`;
  ctx.fillText("¡Acompáñanos!", cx, 604);

  drawOrnament(ctx, cx, 644, 220, c.navy);

  ctx.fillStyle = c.navyDeep;
  ctx.font = "600 16px Georgia, serif";
  ctx.fillText("ÚNETE A UNA NOCHE DE", cx, 682);
  ctx.fillStyle = c.navyLight;
  ctx.font = "600 15px Arial, sans-serif";
  ctx.fillText("ALEGRÍA  •  RECUERDOS  •  CELEBRACIÓN", cx, 706);

  let y = 744;
  if (fields.fecha) {
    ctx.font = "500 26px Georgia, serif";
    const fechaLines = wrapText(ctx, fields.fecha, 430, 2);
    y += drawXvRow(ctx, cx, y, drawCalIcon, "FECHA", fechaLines, c) + 16;
  }
  if (fields.hora) {
    y += drawXvRow(ctx, cx, y, drawClockIcon, "HORA", [fields.hora], c) + 16;
  }
  if (fields.lugar) {
    ctx.font = "500 26px Georgia, serif";
    const lugarLines = wrapText(ctx, fields.lugar, 430, 3);
    y += drawXvRow(ctx, cx, y, drawPinIcon, "LUGAR", lugarLines, c) + 8;
  }

  drawOrnament(ctx, cx, Math.min(y + 30, 1112), 260, c.navy);
  drawXvQr(ctx, cx, 1150, qrImage, c);
}

function spacedText(t) {
  return String(t || "").split("").join(" ");
}

function fillCircle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function fillEllipse(ctx, x, y, rx, ry, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawButterfly(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-8, -6, 10, 14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(8, -6, 10, 14, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-6, 8, 7, 9, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6, 8, 7, 9, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5A4A33";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-5, -16);
  ctx.moveTo(0, -10);
  ctx.lineTo(5, -16);
  ctx.stroke();
  ctx.restore();
}

function drawElephant(ctx, x, y, s, c) {
  const G = c.elephant;
  const S = c.elephantShade;
  const E = c.earInner;
  fillEllipse(ctx, x - 40 * s, y - 14 * s, 26 * s, 18 * s, S);
  fillEllipse(ctx, x + 38 * s, y - 14 * s, 26 * s, 18 * s, S);
  fillEllipse(ctx, x, y - 74 * s, 92 * s, 72 * s, G);
  fillEllipse(ctx, x, y - 140 * s, 56 * s, 50 * s, G);
  fillEllipse(ctx, x - 56 * s, y - 142 * s, 28 * s, 38 * s, S);
  fillEllipse(ctx, x + 56 * s, y - 142 * s, 28 * s, 38 * s, S);
  fillEllipse(ctx, x - 56 * s, y - 142 * s, 17 * s, 26 * s, E);
  fillEllipse(ctx, x + 56 * s, y - 142 * s, 17 * s, 26 * s, E);
  ctx.strokeStyle = G;
  ctx.lineWidth = 22 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y - 120 * s);
  ctx.quadraticCurveTo(x - 40 * s, y - 92 * s, x - 30 * s, y - 36 * s);
  ctx.stroke();
  fillCircle(ctx, x - 20 * s, y - 152 * s, 5 * s, "#3B3B44");
  fillCircle(ctx, x + 20 * s, y - 152 * s, 5 * s, "#3B3B44");
  fillCircle(ctx, x - 21 * s, y - 153 * s, 1.8 * s, "#FFFFFF");
  fillCircle(ctx, x + 19 * s, y - 153 * s, 1.8 * s, "#FFFFFF");
  ctx.globalAlpha = 0.7;
  fillEllipse(ctx, x - 38 * s, y - 128 * s, 11 * s, 7 * s, c.pink);
  fillEllipse(ctx, x + 38 * s, y - 128 * s, 11 * s, 7 * s, c.pink);
  ctx.globalAlpha = 1;
}

function drawGiraffe(ctx, x, y, s, c) {
  const G = c.giraffe;
  const SP = c.giraffeSpot;
  const SN = c.giraffeSnout;
  fillEllipse(ctx, x - 28 * s, y - 14 * s, 18 * s, 14 * s, G);
  fillEllipse(ctx, x + 28 * s, y - 14 * s, 18 * s, 14 * s, G);
  fillEllipse(ctx, x, y - 62 * s, 62 * s, 54 * s, G);
  pathRoundRect(ctx, x - 18 * s, y - 214 * s, 36 * s, 150 * s, 18 * s);
  ctx.fillStyle = G;
  ctx.fill();
  fillEllipse(ctx, x, y - 232 * s, 40 * s, 32 * s, G);
  fillEllipse(ctx, x, y - 222 * s, 26 * s, 18 * s, SN);
  fillEllipse(ctx, x - 36 * s, y - 246 * s, 12 * s, 8 * s, SP);
  fillEllipse(ctx, x + 36 * s, y - 246 * s, 12 * s, 8 * s, SP);
  ctx.strokeStyle = SP;
  ctx.lineWidth = 6 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 14 * s, y - 256 * s);
  ctx.lineTo(x - 18 * s, y - 274 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 14 * s, y - 256 * s);
  ctx.lineTo(x + 18 * s, y - 274 * s);
  ctx.stroke();
  fillCircle(ctx, x - 18 * s, y - 276 * s, 6 * s, SP);
  fillCircle(ctx, x + 18 * s, y - 276 * s, 6 * s, SP);
  [
    [-20, -70],
    [15, -55],
    [-5, -95],
    [25, -85],
    [-30, -45],
  ].forEach(([dx, dy]) => fillEllipse(ctx, x + dx * s, y + dy * s, 9 * s, 11 * s, SP));
  [
    [0, -150],
    [-6, -175],
    [6, -195],
  ].forEach(([dx, dy]) => fillEllipse(ctx, x + dx * s, y + dy * s, 6 * s, 8 * s, SP));
  fillCircle(ctx, x - 14 * s, y - 236 * s, 4.5 * s, "#3B3324");
  fillCircle(ctx, x + 14 * s, y - 236 * s, 4.5 * s, "#3B3324");
  fillCircle(ctx, x - 7 * s, y - 218 * s, 2.5 * s, "#8A6A3A");
  fillCircle(ctx, x + 7 * s, y - 218 * s, 2.5 * s, "#8A6A3A");
  fillEllipse(ctx, x - 24 * s, y - 224 * s, 7 * s, 5 * s, c.pink);
  fillEllipse(ctx, x + 24 * s, y - 224 * s, 7 * s, 5 * s, c.pink);
}

function drawLion(ctx, x, y, s, c) {
  const B = c.lion;
  const M = c.lionMane;
  const F = c.lionFace;
  fillEllipse(ctx, x - 28 * s, y - 14 * s, 20 * s, 14 * s, B);
  fillEllipse(ctx, x + 28 * s, y - 14 * s, 20 * s, 14 * s, B);
  fillEllipse(ctx, x, y - 58 * s, 64 * s, 54 * s, B);
  const hx = x;
  const hy = y - 150 * s;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    fillCircle(
      ctx,
      hx + Math.cos(a) * 64 * s,
      hy + Math.sin(a) * 64 * s,
      32 * s,
      M
    );
  }
  fillEllipse(ctx, hx, hy, 54 * s, 52 * s, F);
  fillCircle(ctx, hx - 18 * s, hy - 6 * s, 5 * s, "#3B3324");
  fillCircle(ctx, hx + 18 * s, hy - 6 * s, 5 * s, "#3B3324");
  ctx.fillStyle = "#8A5A3A";
  ctx.beginPath();
  ctx.moveTo(hx - 8 * s, hy + 14 * s);
  ctx.lineTo(hx + 8 * s, hy + 14 * s);
  ctx.lineTo(hx, hy + 24 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#8A5A3A";
  ctx.lineWidth = 2 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hx, hy + 24 * s);
  ctx.lineTo(hx, hy + 30 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx, hy + 30 * s);
  ctx.quadraticCurveTo(hx - 8 * s, hy + 36 * s, hx - 16 * s, hy + 30 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx, hy + 30 * s);
  ctx.quadraticCurveTo(hx + 8 * s, hy + 36 * s, hx + 16 * s, hy + 30 * s);
  ctx.stroke();
  fillEllipse(ctx, hx - 30 * s, hy + 14 * s, 8 * s, 6 * s, c.pink);
  fillEllipse(ctx, hx + 30 * s, hy + 14 * s, 8 * s, 6 * s, c.pink);
}

function drawLeafFringe(ctx, edge, W, H, c) {
  const greens = [c.leaf1, c.leaf2, c.leaf3];
  const count = 11;
  for (let i = 0; i < count; i++) {
    const x = 44 + i * ((W - 88) / (count - 1));
    const len = 90 + (i % 3) * 40;
    const wid = 24 + (i % 2) * 10;
    if (edge === "top") {
      drawLeaf(ctx, x, 18, len, wid, Math.PI + (i % 2 ? 0.3 : -0.3), greens[i % 3]);
      drawLeaf(ctx, x + 28, 8, len * 0.7, wid * 0.8, Math.PI - 0.5, greens[(i + 1) % 3]);
    } else {
      drawLeaf(ctx, x, H - 18, len, wid, i % 2 ? 0.3 : -0.3, greens[i % 3]);
      drawLeaf(ctx, x + 28, H - 8, len * 0.7, wid * 0.8, 0.5, greens[(i + 1) % 3]);
    }
  }
  ctx.fillStyle = c.leaf2;
  for (let i = 0; i < count; i++) {
    const x = 44 + i * ((W - 88) / (count - 1));
    const y = edge === "top" ? 128 : H - 128;
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKidScene(ctx, cx, baseY, c) {
  drawLeaf(ctx, cx - 120, baseY - 40, 150, 40, -0.5, c.leaf1);
  drawLeaf(ctx, cx + 120, baseY - 40, 150, 40, 0.5, c.leaf2);
  drawLeaf(ctx, cx - 40, baseY - 30, 120, 34, -0.2, c.leaf3);
  drawLeaf(ctx, cx + 50, baseY - 30, 120, 34, 0.2, c.leaf1);

  fillEllipse(ctx, cx, baseY, 300, 58, c.grass);

  ctx.strokeStyle = c.leaf2;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let i = 0; i < 24; i++) {
    const gx = cx - 280 + i * 24;
    const gh = 16 + (i % 4) * 6;
    ctx.beginPath();
    ctx.moveTo(gx, baseY);
    ctx.quadraticCurveTo(gx + 6, baseY - gh, gx + 12, baseY - gh);
    ctx.stroke();
  }

  drawElephant(ctx, cx - 200, baseY - 6, 0.9, c);
  drawGiraffe(ctx, cx + 4, baseY - 6, 0.9, c);
  drawLion(ctx, cx + 200, baseY - 6, 0.9, c);

  drawButterfly(ctx, cx - 270, baseY - 300, 0.9, c.pink);
  drawButterfly(ctx, cx + 250, baseY - 330, 0.8, c.giraffe);
  drawButterfly(ctx, cx - 150, baseY - 250, 0.7, c.pink);
}

function drawKidFooter(ctx, cx, topY, fields, c) {
  const parts = parseFechaParts(fields.fecha);
  const dateCx = cx - 200;
  const sepX1 = cx - 92;
  const timeCx = cx + 18;
  const sepX2 = cx + 118;
  const placeX = cx + 140;

  ctx.textAlign = "center";
  if (parts) {
    ctx.fillStyle = c.sage;
    ctx.font = "700 60px Georgia, serif";
    ctx.fillText(parts.day, dateCx, topY + 54);
    ctx.fillStyle = c.sageSoft;
    ctx.font = "600 16px Arial, sans-serif";
    ctx.fillText(spacedText(parts.month), dateCx, topY + 84);
  } else {
    ctx.fillStyle = c.sage;
    ctx.font = "600 22px Georgia, serif";
    const dl = wrapText(ctx, fields.fecha || "", 150, 2);
    let dy = topY + 30;
    dl.forEach((ln) => {
      ctx.fillText(ln, dateCx, dy);
      dy += 28;
    });
  }

  ctx.strokeStyle = c.sageSoft;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sepX1, topY - 4);
  ctx.lineTo(sepX1, topY + 88);
  ctx.stroke();

  if (fields.hora) {
    ctx.fillStyle = c.sage;
    let hs = 40;
    ctx.font = `700 ${hs}px Georgia, serif`;
    while (ctx.measureText(fields.hora).width > 190 && hs > 24) {
      hs -= 2;
      ctx.font = `700 ${hs}px Georgia, serif`;
    }
    ctx.fillText(fields.hora, timeCx, topY + 52);
  }

  ctx.beginPath();
  ctx.moveTo(sepX2, topY - 4);
  ctx.lineTo(sepX2, topY + 88);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = c.sageSoft;
  ctx.font = "600 18px Arial, sans-serif";
  const pl = wrapText(ctx, fields.lugar || "", 210, 3);
  let py = topY + 28;
  pl.forEach((ln) => {
    ctx.fillText(ln, placeX, py);
    py += 26;
  });
  ctx.textAlign = "center";
}

function drawKidQr(ctx, cx, y, qrImage, c) {
  const w = 470;
  const h = 136;
  const x = cx - w / 2;
  pathRoundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = "rgba(255,255,255,0.96)";
  ctx.fill();
  ctx.strokeStyle = hexToRgba(c.sage, 0.35);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  const qs = 100;
  const qx = x + 18;
  const qy = y + (h - qs) / 2;
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qx, qy, qs, qs);
  }

  ctx.textAlign = "left";
  const tx = qx + qs + 18;
  ctx.fillStyle = c.sage;
  ctx.font = "700 18px Georgia, serif";
  ctx.fillText("Confirma tu asistencia", tx, y + 50);
  ctx.fillStyle = c.sageSoft;
  ctx.font = "500 14px Arial, sans-serif";
  ctx.fillText("Escanea el QR y regístrate", tx, y + 74);
  ctx.fillStyle = c.leaf3;
  ctx.font = "700 15px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", tx, y + 98);
  ctx.textAlign = "center";
}

function drawKid(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(W / 2, H * 0.45, 80, W / 2, H * 0.45, 720);
  rg.addColorStop(0, "#D3D6B4");
  rg.addColorStop(1, c.paper);
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  drawLeafFringe(ctx, "top", W, H, c);
  drawLeafFringe(ctx, "bottom", W, H, c);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.sage;
  ctx.font = "700 30px Georgia, serif";
  ctx.fillText(spacedText("FELIZ"), cx, 210);
  ctx.fillText(spacedText("CUMPLEAÑOS"), cx, 250);

  const name = String(fields.titulo || "Mi Cumpleaños").trim();
  drawScriptFit(ctx, name, cx, 360, 560, 88, c.sage);

  drawKidScene(ctx, cx, 880, c);
  drawKidFooter(ctx, cx, 975, fields, c);
  drawKidQr(ctx, cx, 1150, qrImage, c);
}

function drawStar5(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawBow(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-18, 0, 20, 14, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(18, 0, 20, 14, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 6);
  ctx.lineTo(-16, 34);
  ctx.lineTo(-2, 30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 6);
  ctx.lineTo(16, 34);
  ctx.lineTo(2, 30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = hexToRgba("#C2417E", 0.9);
  ctx.fill();
  ctx.restore();
}

function drawConfetti(ctx, W, c) {
  const shapes = [
    [90, 230, "dot", c.blue],
    [180, 140, "star", c.mustard],
    [70, 470, "rect", c.pink],
    [220, 600, "dot", c.mustard],
    [150, 740, "star", c.blue],
    [880, 220, "rect", c.mustard],
    [930, 360, "dot", c.pink],
    [815, 520, "star", c.blue],
    [905, 660, "dot", c.mustard],
    [770, 150, "star", c.pink],
    [520, 110, "dot", c.blue],
    [420, 600, "dot", c.mustard],
    [300, 520, "star", c.pink],
    [700, 610, "rect", c.blue],
    [865, 770, "dot", c.mint],
    [120, 920, "dot", c.pink],
    [905, 1000, "star", c.mustard],
  ];
  shapes.forEach(([x, y, type, color]) => {
    if (type === "dot") {
      fillCircle(ctx, x, y, 5, color);
    } else if (type === "star") {
      drawStar5(ctx, x, y, 9, color);
    } else {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.6);
      ctx.fillStyle = color;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
  });
}

function drawStringedBalloon(ctx, x, y, r, color) {
  drawBalloon(ctx, x, y, r, color);
  ctx.strokeStyle = "rgba(150,120,140,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.quadraticCurveTo(x + 14, y + r + 40, x - 6, y + r + 90);
  ctx.stroke();
}

function drawBunting(ctx, c) {
  const colors = [c.pink, c.blue, c.mustard];
  const letters = ["M", "I", "", "C", "U", "M", "P", "L", "E"];
  const x0 = 130;
  const y0 = 170;
  const cxp = 500;
  const cyp = 330;
  const x1 = 870;
  const y1 = 170;

  ctx.strokeStyle = hexToRgba(c.pinkDeep, 0.5);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cxp, cyp, x1, y1);
  ctx.stroke();

  const n = letters.length;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cxp + t * t * x1;
    const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cyp + t * t * y1;
    ctx.beginPath();
    ctx.moveTo(px - 32, py);
    ctx.lineTo(px + 32, py);
    ctx.lineTo(px, py + 84);
    ctx.closePath();
    ctx.fillStyle = colors[i % 3];
    ctx.fill();
    if (letters[i]) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 42px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(letters[i], px, py + 56);
    }
  }
}

function drawPuppy(ctx, x, y, s, dir, c) {
  const main = c.puppyMain;
  const spot = c.puppySpot;
  const inner = c.earInner;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);

  ctx.strokeStyle = main;
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(58, -70);
  ctx.quadraticCurveTo(96, -60, 88, -18);
  ctx.stroke();

  fillEllipse(ctx, -34, -16, 22, 18, spot);
  fillEllipse(ctx, 30, -16, 22, 18, main);
  fillEllipse(ctx, 0, -72, 72, 66, main);
  fillEllipse(ctx, 0, -58, 34, 40, "#FBF0E4");
  fillEllipse(ctx, -26, -20, 20, 16, main);
  fillEllipse(ctx, 0, -152, 60, 56, main);
  fillEllipse(ctx, -58, -150, 26, 46, spot);
  fillEllipse(ctx, 58, -150, 26, 46, spot);
  fillEllipse(ctx, -58, -150, 15, 30, inner);
  fillEllipse(ctx, 58, -150, 15, 30, inner);
  fillEllipse(ctx, -24, -176, 20, 16, spot);
  fillEllipse(ctx, 0, -128, 34, 26, "#FBF0E4");
  fillCircle(ctx, 0, -140, 9, "#4A3B2E");

  ctx.strokeStyle = "#4A3B2E";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -131);
  ctx.lineTo(0, -122);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -122);
  ctx.quadraticCurveTo(-9, -116, -16, -122);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -122);
  ctx.quadraticCurveTo(9, -116, 16, -122);
  ctx.stroke();

  fillCircle(ctx, -22, -158, 6, "#3B3324");
  fillCircle(ctx, 22, -158, 6, "#3B3324");
  fillCircle(ctx, -23, -160, 2, "#FFFFFF");
  fillCircle(ctx, 21, -160, 2, "#FFFFFF");
  fillEllipse(ctx, -38, -140, 10, 7, c.pink);
  fillEllipse(ctx, 38, -140, 10, 7, c.pink);

  ctx.fillStyle = c.blue;
  ctx.beginPath();
  ctx.moveTo(-30, -206);
  ctx.lineTo(30, -206);
  ctx.lineTo(0, -256);
  ctx.closePath();
  ctx.fill();
  fillCircle(ctx, -6, -226, 4, c.mustard);
  fillCircle(ctx, 8, -238, 3, c.pinkDeep);
  fillCircle(ctx, 0, -258, 9, "#FFFFFF");
  ctx.restore();
}

function drawGirlDateCard(ctx, cx, fields, c) {
  const cyC = 1170;
  const R = 380;
  const g = ctx.createRadialGradient(cx, cyC - 120, 80, cx, cyC, R);
  g.addColorStop(0, "#F6B6D0");
  g.addColorStop(1, c.pink);
  ctx.beginPath();
  ctx.arc(cx, cyC, R, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();

  const parts = parseFechaParts(fields.fecha);
  ctx.textAlign = "center";

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 40px Arial, sans-serif";
  ctx.fillText(parts ? parts.month : "MARZO", cx, 858);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText(parts ? parts.weekday : "SÁBADO", cx - 200, 950);

  drawStar5(ctx, cx, 940, 64, c.blue);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 84px Georgia, serif";
  ctx.fillText(parts ? parts.day : "15", cx, 968);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText(fields.hora || "", cx + 200, 950);

  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 250, 990);
  ctx.lineTo(cx + 250, 990);
  ctx.stroke();

  const pl = wrapText(ctx, fields.lugar || "", 420, 3);
  let py = 1030;
  pl.forEach((ln, i) => {
    ctx.font =
      i === 0 ? "800 28px Arial, sans-serif" : "600 17px Arial, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(ln, cx, py);
    py += i === 0 ? 30 : 24;
  });

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `italic 800 46px ${SCRIPT_FONT}`;
  ctx.fillText("¡No faltes!", cx, 1180);
}

function drawGirlQr(ctx, cx, y, qrImage, c) {
  const w = 330;
  const h = 136;
  const x = cx - w / 2;
  pathRoundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = "rgba(255,255,255,0.97)";
  ctx.fill();
  ctx.strokeStyle = hexToRgba(c.pinkDeep, 0.4);
  ctx.lineWidth = 2;
  ctx.stroke();

  const qs = 96;
  const qx = x + 20;
  const qy = y + (h - qs) / 2;
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qx, qy, qs, qs);
  }

  ctx.textAlign = "left";
  const tx = qx + qs + 16;
  ctx.fillStyle = c.pinkDeep;
  ctx.font = "800 16px Arial, sans-serif";
  ctx.fillText("¡Confirma tu", tx, y + 54);
  ctx.fillText("asistencia!", tx, y + 76);
  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 12px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", tx, y + 100);
  ctx.textAlign = "center";
}

function drawNina(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, c.bgTop);
  bg.addColorStop(0.55, "#FDEBF4");
  bg.addColorStop(1, c.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.filter = "blur(40px)";
  ctx.fillStyle = hexToRgba(c.pinkSoft, 0.95);
  ctx.beginPath();
  ctx.ellipse(W / 2, 620, 380, 170, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawConfetti(ctx, W, c);

  drawStringedBalloon(ctx, 110, 370, 72, c.pink);
  drawStringedBalloon(ctx, 895, 460, 84, c.blue);

  drawStar5(ctx, 835, 865, 52, c.mustard);

  drawBow(ctx, 70, 120, 1.1, c.pink);

  ctx.textAlign = "center";
  drawBunting(ctx, c);

  ctx.fillStyle = c.pinkDeep;
  ctx.font = "800 30px Arial, sans-serif";
  ctx.fillText("TE INVITO A CELEBRAR", W / 2, 132);

  const name = String(fields.titulo || "Mi Cumpleaños").trim();
  drawScriptFit(ctx, name, W / 2, 560, 640, 108, c.pinkDeep);

  if (fields.mensaje) {
    ctx.fillStyle = c.pinkDeep;
    ctx.font = "italic 600 22px Georgia, serif";
    const ml = wrapText(ctx, fields.mensaje, 620, 2);
    let my = 612;
    ml.forEach((ln) => {
      ctx.fillText(ln, W / 2, my);
      my += 28;
    });
  }

  drawGirlDateCard(ctx, W / 2, fields, c);

  drawPuppy(ctx, 170, 1380, 0.95, 1, c);
  drawPuppy(ctx, 832, 1382, 0.95, -1, c);

  drawGirlQr(ctx, W / 2, 1235, qrImage, c);
}

const PLAY_FONT = '"Comic Sans MS", "Trebuchet MS", sans-serif';

function titleCasePhrase(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/(^|\s)\S/g, (ch) => ch.toUpperCase());
}

function drawPartyBunting(ctx, W, c) {
  const colors = [c.teal, c.pink, c.blue, c.yellow];
  const x0 = 30;
  const y0 = 50;
  const cx = W / 2;
  const cy = 120;
  const x1 = W - 30;
  const y1 = 50;
  ctx.strokeStyle = "rgba(120,140,170,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();

  const n = 12;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    ctx.beginPath();
    ctx.moveTo(px - 24, py);
    ctx.lineTo(px + 24, py);
    ctx.lineTo(px, py + 64);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
  }
}

function drawBalloonWithStars(ctx, x, y, r, color, c) {
  drawBalloon(ctx, x, y, r, color);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.98, 0, Math.PI * 2);
  ctx.clip();
  const pts = [
    [-0.3, -0.2, 11],
    [0.25, 0.12, 9],
    [-0.05, 0.35, 7],
    [0.38, -0.28, 7],
    [-0.42, 0.2, 8],
  ];
  pts.forEach(([fx, fy, s], i) => {
    const col = ["#FFFFFF", c.teal, c.pinkDeep, c.yellowDeep, c.purple][i % 5];
    drawStar5(ctx, x + fx * r, y + fy * r, s, col);
  });
  fillCircle(ctx, x + 0.15 * r, y - 0.35 * r, 5, "#FFFFFF");
  ctx.restore();
}

function drawDrips(ctx, cx, topY, w, color) {
  const left = cx - w / 2;
  const n = Math.max(4, Math.round(w / 48));
  const step = w / n;
  ctx.fillStyle = color;
  ctx.fillRect(left, topY - 10, w, 22);
  for (let i = 0; i < n; i++) {
    const x = left + step * i + step / 2;
    ctx.beginPath();
    ctx.arc(x, topY + 12, step * 0.5, 0, Math.PI);
    ctx.fill();
  }
}

function drawCakeSprinkles(ctx, cx, y, w, seed, c) {
  const cols = [c.white, c.pinkDeep, c.yellowDeep, c.purple, c.teal];
  const count = Math.floor(w / 60);
  for (let i = 0; i < count; i++) {
    const x = cx - w / 2 + (i + 0.5) * (w / count);
    const yy = y + ((i + seed) % 2) * 16;
    fillCircle(ctx, x, yy, 4, cols[(i + seed) % cols.length]);
  }
}

function drawBirthdayCake(ctx, cx, baseY, c) {
  ctx.fillStyle = "rgba(120,120,150,0.18)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 8, 300, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  const t1w = 520;
  const t1h = 150;
  const y1 = baseY - t1h;
  pathRoundRect(ctx, cx - t1w / 2, y1, t1w, t1h, 26);
  ctx.fillStyle = c.blueLight;
  ctx.fill();
  drawDrips(ctx, cx, y1, t1w, c.pink);
  drawCakeSprinkles(ctx, cx, y1 + 54, t1w - 80, 1, c);

  const t2w = 420;
  const t2h = 130;
  const y2 = y1 - t2h;
  pathRoundRect(ctx, cx - t2w / 2, y2, t2w, t2h, 24);
  ctx.fillStyle = c.blue;
  ctx.fill();
  drawDrips(ctx, cx, y2, t2w, c.pink);
  drawCakeSprinkles(ctx, cx, y2 + 46, t2w - 80, 2, c);

  const t3w = 320;
  const t3h = 110;
  const y3 = y2 - t3h;
  pathRoundRect(ctx, cx - t3w / 2, y3, t3w, t3h, 22);
  ctx.fillStyle = c.yellow;
  ctx.fill();
  drawDrips(ctx, cx, y3, t3w, c.pink);
  drawCakeSprinkles(ctx, cx, y3 + 40, t3w - 70, 3, c);

  const cols = [c.blueDeep, c.pinkDeep, c.blueDeep];
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 52;
    const ch = 58;
    pathRoundRect(ctx, x - 7, y3 - ch, 14, ch, 6);
    ctx.fillStyle = cols[i];
    ctx.fill();
    const fy = y3 - ch - 14;
    ctx.beginPath();
    ctx.ellipse(x, fy, 8, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#FFC15E";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, fy + 3, 4, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#FFF1B8";
    ctx.fill();
  }
}

function drawPartyQr(ctx, x, y, qrImage, c) {
  const w = 170;
  const h = 170;
  pathRoundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = "rgba(255,255,255,0.97)";
  ctx.fill();
  ctx.strokeStyle = hexToRgba(c.blueDeep, 0.35);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const qs = 112;
  const qx = x + (w - qs) / 2;
  const qy = y + 16;
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qx, qy, qs, qs);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = c.blueDeep;
  ctx.font = "700 12px Arial, sans-serif";
  ctx.fillText("Confirma tu asistencia", x + w / 2, y + h - 22);
  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 10px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", x + w / 2, y + h - 8);
}

function drawInfantil(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, c.bgCream);
  bg.addColorStop(1, "#FDEFE0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawBalloonWithStars(ctx, 50, 380, 105, c.pink, c);
  drawBalloonWithStars(ctx, 70, 560, 130, c.yellow, c);
  drawBalloonWithStars(ctx, 35, 740, 95, c.teal, c);
  drawBalloonWithStars(ctx, 945, 350, 110, c.yellow, c);
  drawBalloonWithStars(ctx, 990, 575, 120, c.pink, c);
  drawBalloonWithStars(ctx, 910, 775, 130, c.teal, c);

  drawPartyBunting(ctx, W, c);

  drawSparkle(ctx, 55, 180, 12, c.white, 0.9);
  drawSparkle(ctx, 940, 200, 12, c.white, 0.9);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText(spacedText("ESTÁS INVITADO A"), cx, 215);

  drawFitText(ctx, "¡Feliz", cx, 320, 700, 100, "700", PLAY_FONT, c.blueDeep);
  drawFitText(ctx, "Cumpleaños!", cx, 420, 820, 96, "700", PLAY_FONT, c.blueDeep);

  const name = String(fields.titulo || "").trim();
  if (name) {
    drawFitText(ctx, name, cx, 490, 640, 34, "700", PLAY_FONT, c.pinkDeep);
  }

  const parts = parseFechaParts(fields.fecha);
  ctx.fillStyle = c.purple;
  ctx.font = `700 56px ${PLAY_FONT}`;
  ctx.fillText(parts ? titleCasePhrase(parts.month) : "", cx, 585);

  ctx.fillStyle = c.purpleDeep;
  ctx.font = `700 30px ${PLAY_FONT}`;
  ctx.fillText(parts ? titleCasePhrase(parts.weekday) : "", cx - 170, 665);

  ctx.fillStyle = c.purple;
  ctx.font = "800 96px Georgia, serif";
  ctx.fillText(parts ? parts.day : "15", cx, 685);

  ctx.fillStyle = c.purpleDeep;
  ctx.font = `700 30px ${PLAY_FONT}`;
  ctx.fillText(fields.hora || "", cx + 170, 665);

  ctx.fillStyle = c.ink;
  ctx.font = "500 20px Arial, sans-serif";
  const al = wrapText(ctx, fields.lugar || "", 440, 2);
  let ay = 742;
  al.forEach((ln) => {
    ctx.fillText(ln, cx, ay);
    ay += 26;
  });

  drawBirthdayCake(ctx, cx, 1340, c);
  drawPartyQr(ctx, W - 200, 1150, qrImage, c);
}

function drawRibbon(ctx, x, w, len, base, type) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x + w, 0);
  ctx.lineTo(x + w, len);
  ctx.lineTo(x + w / 2, len - 28);
  ctx.lineTo(x, len);
  ctx.closePath();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.clip();

  const light = "rgba(255,255,255,0.85)";
  if (type === "stripe") {
    ctx.strokeStyle = light;
    ctx.lineWidth = 10;
    for (let i = -len; i < w + len; i += 26) {
      ctx.beginPath();
      ctx.moveTo(x + i, 0);
      ctx.lineTo(x + i + len, len);
      ctx.stroke();
    }
  } else if (type === "vstripe") {
    ctx.fillStyle = light;
    for (let i = 14; i < w; i += 26) {
      ctx.fillRect(x + i, 0, 8, len);
    }
  } else if (type === "chevron") {
    ctx.strokeStyle = light;
    ctx.lineWidth = 8;
    for (let yy = 0; yy < len; yy += 24) {
      ctx.beginPath();
      let first = true;
      for (let i = 0; i <= w; i += 20) {
        const py = yy + (Math.floor(i / 20) % 2 === 0 ? 0 : 12);
        if (first) {
          ctx.moveTo(x + i, py);
          first = false;
        } else {
          ctx.lineTo(x + i, py);
        }
      }
      ctx.stroke();
    }
  } else if (type === "dots") {
    ctx.fillStyle = light;
    for (let yy = 14; yy < len; yy += 26) {
      for (let i = 14; i < w; i += 26) {
        ctx.beginPath();
        ctx.arc(x + i, yy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPatternBalloon(ctx, x, y, r, base, type) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.15, 0, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 1.15, 0, 0, Math.PI * 2);
  ctx.clip();
  const light = "rgba(255,255,255,0.85)";
  if (type === "stripe") {
    ctx.strokeStyle = light;
    ctx.lineWidth = r * 0.12;
    for (let i = -2 * r; i < 2 * r; i += r * 0.34) {
      ctx.beginPath();
      ctx.moveTo(x + i, y - r * 1.3);
      ctx.lineTo(x + i + r * 0.9, y + r * 1.3);
      ctx.stroke();
    }
  } else if (type === "chevron") {
    ctx.strokeStyle = light;
    ctx.lineWidth = r * 0.1;
    for (let yy = -r * 1.2; yy < r * 1.2; yy += r * 0.3) {
      ctx.beginPath();
      let first = true;
      for (let gx = -r * 1.2; gx <= r * 1.2; gx += r * 0.25) {
        const py = yy + (Math.round((gx + r * 1.2) / (r * 0.25)) % 2 === 0 ? 0 : r * 0.12);
        if (first) {
          ctx.moveTo(x + gx, y + py);
          first = false;
        } else {
          ctx.lineTo(x + gx, y + py);
        }
      }
      ctx.stroke();
    }
  } else if (type === "dots") {
    ctx.fillStyle = light;
    for (let gy = -r * 1.1; gy <= r * 1.1; gy += r * 0.34) {
      for (let gx = -r * 1.1; gx <= r * 1.1; gx += r * 0.34) {
        ctx.beginPath();
        ctx.arc(x + gx, y + gy, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  fillCircle(ctx, x, y - r * 0.55, r * 0.12, "rgba(255,255,255,0.45)");

  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.moveTo(x - 8, y + r * 1.12);
  ctx.lineTo(x + 8, y + r * 1.12);
  ctx.lineTo(x, y + r * 1.24);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = hexToRgba(base, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.22);
  ctx.bezierCurveTo(
    x + 16,
    y + r * 1.4,
    x - 16,
    y + r * 1.55,
    x + 8,
    y + r * 1.75
  );
  ctx.stroke();
}

function drawConfettiDots(ctx, c) {
  const dots = [
    [120, 250, 7, c.yellow],
    [300, 230, 6, c.red],
    [470, 250, 5, c.blue],
    [650, 235, 6, c.orange],
    [820, 250, 7, c.yellow],
    [900, 300, 5, c.blue],
    [150, 470, 6, c.blue],
    [870, 470, 6, c.red],
    [200, 640, 5, c.orange],
    [800, 640, 5, c.yellow],
    [260, 880, 6, c.blue],
    [740, 880, 6, c.orange],
    [350, 1050, 5, c.red],
    [660, 1050, 5, c.blue],
    [500, 1120, 4, c.yellow],
    [120, 380, 4, c.red],
    [890, 380, 4, c.orange],
  ];
  dots.forEach(([x, y, r, color]) => fillCircle(ctx, x, y, r, color));
}

function drawGift(ctx, cx, baseY, w, h, box, ribbon, dotty) {
  const left = cx - w / 2;
  const top = baseY - h;
  ctx.fillStyle = "rgba(120,120,150,0.15)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 4, w * 0.6, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  pathRoundRect(ctx, left, top, w, h, 10);
  ctx.fillStyle = box;
  ctx.fill();

  if (dotty) {
    ctx.save();
    pathRoundRect(ctx, left, top, w, h, 10);
    ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let yy = top + 18; yy < baseY; yy += 30) {
      for (let xx = left + 18; xx < left + w; xx += 30) {
        ctx.beginPath();
        ctx.arc(xx, yy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  ctx.fillStyle = ribbon;
  ctx.fillRect(cx - w * 0.08, top, w * 0.16, h);
  ctx.fillRect(left, top + h * 0.14, w, h * 0.14);

  const by = top + 6;
  ctx.fillStyle = ribbon;
  ctx.beginPath();
  ctx.ellipse(cx - 18, by, 20, 13, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 18, by, 20, 13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  fillCircle(ctx, cx, by, 8, ribbon);
  ctx.beginPath();
  ctx.moveTo(cx, by);
  ctx.lineTo(cx - 16, by + 30);
  ctx.lineTo(cx - 6, by + 28);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, by);
  ctx.lineTo(cx + 16, by + 30);
  ctx.lineTo(cx + 6, by + 28);
  ctx.closePath();
  ctx.fill();
}

function drawInfantil2(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);

  drawPatternBalloon(ctx, 60, 380, 150, c.red, "stripe");
  drawPatternBalloon(ctx, 70, 650, 110, c.blue, "dots");
  drawPatternBalloon(ctx, 80, 910, 130, c.orange, "stripe");
  drawPatternBalloon(ctx, 935, 360, 130, c.blue, "dots");
  drawPatternBalloon(ctx, 940, 640, 130, c.yellow, "chevron");
  drawPatternBalloon(ctx, 955, 900, 120, c.red, "stripe");

  const ribbons = [
    ["stripe", c.orange, 210],
    ["chevron", c.yellow, 160],
    ["dots", c.blue, 190],
    ["dots", c.red, 170],
    ["vstripe", c.blue, 220],
    ["stripe", c.orange, 165],
    ["chevron", c.yellow, 200],
    ["dots", c.blue, 175],
  ];
  const rw = 118;
  const step = 122;
  ribbons.forEach(([type, color, len], i) => {
    drawRibbon(ctx, 8 + i * step, rw, len, color, type);
  });

  drawConfettiDots(ctx, c);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.ink;
  ctx.font = "600 22px Arial, sans-serif";
  ctx.fillText(spacedText("¡ÚNETE A CELEBRAR!"), cx, 320);

  const name = String(fields.titulo || "").trim();
  if (name) {
    drawFitText(ctx, name, cx, 382, 520, 46, "700", PLAY_FONT, c.blue);
  }

  drawScriptFit(ctx, "¡Feliz", cx, 480, 580, 94, c.blue);
  drawScriptFit(ctx, "Cumpleaños!", cx, 588, 600, 90, c.blue);

  const parts = parseFechaParts(fields.fecha);
  const wd = parts ? titleCasePhrase(parts.weekday).slice(0, 3) : "";
  const dm = parts
    ? `${parts.day} ${titleCasePhrase(parts.month).slice(0, 3)}`
    : "";
  ctx.fillStyle = c.blue;
  ctx.font = `700 42px ${PLAY_FONT}`;
  ctx.fillText(wd, cx - 150, 780);
  ctx.font = `700 30px ${PLAY_FONT}`;
  ctx.fillText(dm, cx - 150, 818);

  ctx.strokeStyle = hexToRgba(c.blue, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 18, 720);
  ctx.lineTo(cx - 18, 845);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = c.ink;
  ctx.font = "600 22px Arial, sans-serif";
  const place = wrapText(ctx, fields.lugar || "", 250, 2);
  let py = 752;
  place.forEach((ln) => {
    ctx.fillText(ln, cx + 32, py);
    py += 28;
  });
  if (fields.hora) {
    ctx.fillStyle = c.inkSoft;
    ctx.font = "600 22px Arial, sans-serif";
    ctx.fillText(fields.hora, cx + 32, py + 4);
  }
  ctx.textAlign = "center";

  drawGift(ctx, cx - 120, 1370, 150, 150, c.yellow, c.red, false);
  drawGift(ctx, cx + 95, 1378, 160, 160, c.red, c.blue, true);
  drawGift(ctx, cx - 5, 1392, 140, 140, c.blue, c.red, false);

  drawPartyQr(ctx, W - 200, 1200, qrImage, c);
}

function drawMotif(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y - 15 * s);
  ctx.lineTo(x + 10 * s, y);
  ctx.lineTo(x, y + 15 * s);
  ctx.lineTo(x - 10 * s, y);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y);
  ctx.bezierCurveTo(x - 26 * s, y - 12 * s, x - 30 * s, y + 10 * s, x - 14 * s, y + 14 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 10 * s, y);
  ctx.bezierCurveTo(x + 26 * s, y - 12 * s, x + 30 * s, y + 10 * s, x + 14 * s, y + 14 * s);
  ctx.stroke();
  fillCircle(ctx, x, y - 24 * s, 2.2 * s, color);
  fillCircle(ctx, x, y + 24 * s, 2.2 * s, color);
}

function drawDamask(ctx, W, H, c) {
  ctx.save();
  ctx.globalAlpha = 0.06;
  const stepX = 120;
  const stepY = 130;
  for (let row = 0; row * stepY < H + stepY; row++) {
    const offset = row % 2 ? stepX / 2 : 0;
    for (let x = offset; x < W + stepX; x += stepX) {
      drawMotif(ctx, x, row * stepY, 1, c.cream);
    }
  }
  ctx.restore();
}

function drawGalaQr(ctx, x, y, qrImage, c) {
  const s = 150;
  ctx.strokeStyle = hexToRgba(c.cream, 0.6);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 6, y - 6, s + 12, s + 12);
  if (qrImage) {
    ctx.drawImage(qrImage, x, y, s, s);
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x, y, s, s);
  }
  ctx.fillStyle = c.creamSoft;
  ctx.font = "600 11px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Recuerdalo.com.mx", x + s / 2, y + s + 22);
  ctx.textAlign = "center";
}

function drawGala(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, c.navy);
  bg.addColorStop(0.5, c.bg2);
  bg.addColorStop(1, c.navyDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawDamask(ctx, W, H, c);

  const vg = ctx.createRadialGradient(W / 2, H / 2, 220, W / 2, H / 2, 900);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.creamSoft;
  ctx.font = "500 20px Georgia, serif";
  ctx.fillText("Celebra esta ocasión especial con nosotros", cx, 130);

  drawFitText(
    ctx,
    spacedText("GRAN"),
    cx,
    262,
    820,
    118,
    "700",
    "Georgia, serif",
    c.cream
  );
  drawScriptFit(ctx, "Gala", cx, 452, 720, 198, c.cream);

  ctx.fillStyle = c.cream;
  ctx.font = "600 32px Georgia, serif";
  ctx.fillText(spacedText("ESTÁS INVITADO"), cx, 560);

  const desc =
    fields.mensaje ||
    "Acompáñanos a celebrar una noche de estilo, elegancia y nuevos comienzos.";
  ctx.fillStyle = c.creamSoft;
  ctx.font = "500 20px Georgia, serif";
  const dl = wrapText(ctx, desc, 620, 3);
  let dy = 610;
  dl.forEach((ln) => {
    ctx.fillText(ln, cx, dy);
    dy += 28;
  });

  const parts = parseFechaParts(fields.fecha);
  const y = 800;
  ctx.strokeStyle = hexToRgba(c.cream, 0.5);
  ctx.lineWidth = 1.5;
  [cx - 120, cx + 120].forEach((sx) => {
    ctx.beginPath();
    ctx.moveTo(sx, y - 45);
    ctx.lineTo(sx, y + 90);
    ctx.stroke();
  });

  ctx.fillStyle = c.cream;
  ctx.font = "600 66px Georgia, serif";
  ctx.fillText(parts ? parts.day : "15", cx - 255, y + 18);
  ctx.font = "600 22px Georgia, serif";
  ctx.fillText(spacedText(parts ? parts.month : ""), cx - 255, y + 52);

  let hs = 66;
  ctx.font = `600 ${hs}px Georgia, serif`;
  while (ctx.measureText(fields.hora || "").width > 228 && hs > 34) {
    hs -= 2;
    ctx.font = `600 ${hs}px Georgia, serif`;
  }
  ctx.fillText(fields.hora || "", cx - 5, y + 18);

  ctx.fillStyle = c.creamSoft;
  ctx.font = "600 18px Georgia, serif";
  const pl = wrapText(ctx, fields.lugar || "", 190, 3);
  let py = y - 6;
  pl.forEach((ln) => {
    ctx.fillText(ln, cx + 230, py);
    py += 24;
  });

  ctx.fillStyle = c.creamSoft;
  ctx.font = "500 18px Georgia, serif";
  const fl = wrapText(
    ctx,
    "Acompáñanos en una noche de estilo, celebración y nuevos comienzos.",
    560,
    2
  );
  let fy = 1040;
  fl.forEach((ln) => {
    ctx.fillText(ln, cx, fy);
    fy += 26;
  });

  drawGalaQr(ctx, W - 190, 1190, qrImage, c);
}

function drawLineWaves(ctx, W, c) {
  ctx.save();
  ctx.strokeStyle = hexToRgba(c.cream, 0.22);
  ctx.lineWidth = 1.2;
  const baseY = 210;
  for (let i = 0; i < 22; i++) {
    const off = i * 9;
    ctx.beginPath();
    ctx.moveTo(-50, baseY + off);
    ctx.bezierCurveTo(
      W * 0.28,
      baseY - 120 + off,
      W * 0.55,
      baseY + 180 + off,
      W + 50,
      baseY - 40 + off
    );
    ctx.stroke();
  }

  ctx.strokeStyle = hexToRgba(c.cream, 0.18);
  for (let i = 0; i < 16; i++) {
    const off = i * 10;
    ctx.beginPath();
    ctx.moveTo(W * 0.6 + off, -50);
    ctx.bezierCurveTo(
      W * 0.72 + off,
      200,
      W * 0.66 + off,
      380,
      W * 0.9 + off,
      640
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawGala2(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, c.emerald);
  bg.addColorStop(0.55, c.bg2);
  bg.addColorStop(1, c.emeraldDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, H * 0.32, 60, W * 0.5, H * 0.32, 620);
  glow.addColorStop(0, hexToRgba(c.cream, 0.08));
  glow.addColorStop(1, hexToRgba(c.cream, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  drawLineWaves(ctx, W, c);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.creamSoft;
  ctx.font = "600 22px Georgia, serif";
  ctx.fillText(spacedText("POR FAVOR ACOMPÁÑANOS"), cx, 505);

  const title = String(fields.titulo || "Noche de Gala").trim();
  drawScriptFit(ctx, title, cx, 668, 820, 140, c.cream);

  ctx.fillStyle = c.creamSoft;
  ctx.font = "600 24px Georgia, serif";
  ctx.fillText(spacedText("NOCHE DE GALA"), cx, 752);

  const parts = parseFechaParts(fields.fecha);
  const month = parts ? parts.month : "";
  const day = parts ? parts.day : "";
  ctx.fillStyle = c.cream;
  ctx.font = "600 38px Georgia, serif";
  ctx.fillText(spacedText(month), cx - 130, 832);
  ctx.fillStyle = c.creamSoft;
  ctx.fillText("|", cx, 832);
  ctx.fillStyle = c.cream;
  ctx.fillText(spacedText(day), cx + 90, 832);

  const extra = [fields.hora, fields.lugar].filter(Boolean).join("   ·   ");
  if (extra) {
    ctx.fillStyle = c.creamSoft;
    ctx.font = "500 22px Georgia, serif";
    const el = wrapText(ctx, extra, 700, 2);
    let ey = 884;
    el.forEach((ln) => {
      ctx.fillText(ln, cx, ey);
      ey += 28;
    });
  }

  ctx.fillStyle = c.creamSoft;
  ctx.font = "italic 500 22px Georgia, serif";
  ctx.fillText("Invitación formal a continuación", cx, 960);

  drawGalaQr(ctx, W - 190, 1180, qrImage, c);
}

function drawDotPanel(ctx, x, y, w, h, angle, spacing, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  for (let yy = -h / 2; yy < h / 2; yy += spacing) {
    for (let xx = -w / 2; xx < w / 2; xx += spacing) {
      ctx.beginPath();
      ctx.arc(xx, yy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSpiral(ctx, x, y, size, color, turns) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let a = 0; a < turns * Math.PI * 2; a += 0.3) {
    const rr = size * (a / (turns * Math.PI * 2));
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawOrnamentBall(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.35, color);
  g.addColorStop(1, hexToRgba(color, 0.8));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = "#C9C2B2";
  ctx.fillRect(x - r * 0.18, y - r - 5, r * 0.36, 6);
}

function drawRibbonTree(ctx, cx, topY, bottomY, halfW, c) {
  const rows = 8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const y = bottomY - (bottomY - topY) * t;
    const w = halfW * (1 - t * 0.8) + 10;
    ctx.strokeStyle = c.orange;
    ctx.lineWidth = 9;
    ctx.beginPath();
    const seg = 4;
    for (let i = 0; i <= seg; i++) {
      const x = cx - w + 2 * w * (i / seg);
      const yy = y + (i % 2 === 0 ? 10 : -10);
      if (i === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = c.orange;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx, bottomY);
  ctx.lineTo(cx, bottomY + 18);
  ctx.stroke();

  drawStar5(ctx, cx, topY - 26, 26, c.gold);

  [
    [cx - 90, 520],
    [cx + 70, 500],
    [cx - 40, 450],
    [cx + 30, 410],
    [cx - 20, 360],
    [cx + 60, 330],
    [cx - 70, 420],
    [cx + 90, 470],
    [cx - 10, 300],
  ].forEach(([x, y], i) => {
    drawStar5(ctx, x, y, i % 2 ? 7 : 9, i % 3 ? c.cream : c.gold);
  });
}

function drawNavidad(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, c.green);
  bg.addColorStop(0.55, c.bg2);
  bg.addColorStop(1, c.greenDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 400, 40, W / 2, 400, 380);
  glow.addColorStop(0, "rgba(120,200,150,0.16)");
  glow.addColorStop(1, "rgba(120,200,150,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 720);

  drawDotPanel(ctx, 920, 250, 240, 520, -0.4, 16, 2, hexToRgba(c.cream, 0.12));
  drawDotPanel(ctx, 90, 1180, 240, 300, 0.34, 16, 2, hexToRgba(c.cream, 0.1));

  drawSpiral(ctx, 90, 130, 26, hexToRgba(c.orange, 0.6), 2);
  drawSpiral(ctx, 150, 190, 16, hexToRgba(c.orange, 0.5), 1.6);
  drawSpiral(ctx, 850, 1000, 22, hexToRgba(c.gold, 0.5), 1.8);

  const cx = W / 2;
  drawRibbonTree(ctx, cx, 250, 560, 150, c);

  drawOrnamentBall(ctx, cx + 40, 640, 16, c.red);
  drawOrnamentBall(ctx, cx - 70, 700, 12, c.gold);
  drawOrnamentBall(ctx, cx + 130, 770, 14, c.red);
  drawOrnamentBall(ctx, cx - 150, 640, 10, c.gold);

  [
    [150, 320, 8, c.gold],
    [850, 360, 9, c.gold],
    [120, 820, 7, c.cream],
    [880, 860, 8, c.cream],
    [780, 250, 6, c.white],
    [230, 640, 6, c.white],
  ].forEach(([x, y, s, col]) => drawStar5(ctx, x, y, s, col));

  ctx.textAlign = "center";

  ctx.fillStyle = c.cream;
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText(spacedText("TE INVITA A CELEBRAR"), cx, 120);

  drawScriptFit(ctx, "Navidad", cx, 715, 780, 128, c.orange);
  drawScriptFit(ctx, "Fiesta", cx, 828, 560, 118, c.white);

  ctx.fillStyle = c.orange;
  ctx.font = "700 22px Arial, sans-serif";
  ctx.fillText(spacedText("PREPÁRATE PARA CELEBRAR"), cx, 905);

  const parts = parseFechaParts(fields.fecha);
  ctx.textAlign = "center";
  ctx.fillStyle = c.orange;
  ctx.font = "800 80px Georgia, serif";
  ctx.fillText(parts ? parts.day : "24", cx - 150, 1018);
  ctx.font = "700 24px Arial, sans-serif";
  ctx.fillText(spacedText(parts ? parts.month.slice(0, 3) : "DIC"), cx - 150, 1052);

  ctx.textAlign = "left";
  const rx = cx - 10;
  ctx.fillStyle = c.gold;
  ctx.font = "700 28px Arial, sans-serif";
  ctx.fillText(parts ? parts.year : "", rx, 990);
  ctx.fillStyle = c.white;
  ctx.font = "600 22px Arial, sans-serif";
  ctx.fillText(parts ? titleCasePhrase(parts.weekday) : "", rx, 1024);
  ctx.fillText(fields.hora || "", rx, 1056);
  ctx.textAlign = "center";

  if (fields.lugar) {
    ctx.fillStyle = c.creamSoft || "rgba(243,238,223,0.75)";
    ctx.font = "500 20px Georgia, serif";
    const ll = wrapText(ctx, fields.lugar, 640, 2);
    let ly = 1108;
    ll.forEach((ln) => {
      ctx.fillText(ln, cx, ly);
      ly += 26;
    });
  }

  drawGalaQr(ctx, W - 190, 1210, qrImage, c);
}

function drawPineEdge(ctx, side, W, H, c) {
  const greens = [c.pine1, c.pine2, c.pine3];
  const horiz = side === "top" || side === "bottom";
  const count = Math.floor((horiz ? W : H) / 14);
  const dirAngle =
    side === "top"
      ? Math.PI / 2
      : side === "bottom"
      ? -Math.PI / 2
      : side === "left"
      ? 0
      : Math.PI;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    let bx;
    let by;
    if (side === "top") {
      bx = t * W;
      by = 6 + (i % 3) * 5;
    } else if (side === "bottom") {
      bx = t * W;
      by = H - 6 - (i % 3) * 5;
    } else if (side === "left") {
      bx = 6 + (i % 3) * 5;
      by = t * H;
    } else {
      bx = W - 6 - (i % 3) * 5;
      by = t * H;
    }
    const len = 24 + (i % 4) * 9;
    for (let k = -2; k <= 2; k++) {
      const ang = dirAngle + k * 0.5;
      ctx.strokeStyle = greens[(i + k + 9) % 3];
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
}

function drawCandyCane(ctx, x, y, s, angle) {
  const L = 120 * s;
  const R = 44 * s;
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push([0, -L * (i / 10)]);
  for (let i = 1; i <= 8; i++) {
    const a = Math.PI + (Math.PI / 2) * (i / 8);
    pts.push([R + Math.cos(a) * R, -L + Math.sin(a) * R]);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineCap = "round";
  ctx.lineWidth = 15 * s;
  for (let k = 0; k < pts.length - 1; k++) {
    ctx.strokeStyle = k % 2 === 0 ? "#D9433A" : "#F4F1EA";
    ctx.beginPath();
    ctx.moveTo(pts[k][0], pts[k][1]);
    ctx.lineTo(pts[k + 1][0], pts[k + 1][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBell(ctx, x, y, r, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, -r, 0, r * 1.4);
  g.addColorStop(0, "#E24B3F");
  g.addColorStop(1, "#9E2018");
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.2);
  ctx.quadraticCurveTo(-r * 0.95, r * 0.9, -r * 0.8, r * 1.2);
  ctx.lineTo(r * 0.8, r * 1.2);
  ctx.quadraticCurveTo(r * 0.95, r * 0.9, r * 0.5, -r * 0.2);
  ctx.quadraticCurveTo(0, -r * 0.7, -r * 0.5, -r * 0.2);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = "#7A150F";
  ctx.fillRect(-r * 0.85, r * 1.05, r * 1.7, r * 0.22);
  fillCircle(ctx, 0, r * 1.34, r * 0.22, "#7A150F");
  ctx.restore();
}

function drawBells(ctx, cx, topY, c) {
  drawBow(ctx, cx, topY, 1.8, c.red);
  drawBell(ctx, cx - 36, topY + 34, 34, -0.18);
  drawBell(ctx, cx + 36, topY + 34, 34, 0.18);
}

function drawDiamondDivider(ctx, cx, y, halfW, color) {
  ctx.strokeStyle = hexToRgba(color, 0.7);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, y);
  ctx.lineTo(cx - 20, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 20, y);
  ctx.lineTo(cx + halfW, y);
  ctx.stroke();
  [-14, 14].forEach((dx) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx, y - 6);
    ctx.lineTo(cx + dx + 6, y);
    ctx.lineTo(cx + dx, y + 6);
    ctx.lineTo(cx + dx - 6, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  });
}

function drawGarland(ctx, W, H, c) {
  ["top", "bottom", "left", "right"].forEach((side) =>
    drawPineEdge(ctx, side, W, H, c)
  );

  const orns = [
    [100, 60, 20, c.red],
    [280, 52, 15, c.redDeep],
    [720, 54, 17, c.red],
    [900, 66, 22, c.red],
    [140, H - 72, 20, c.red],
    [400, H - 60, 15, c.gold],
    [640, H - 62, 17, c.red],
    [860, H - 74, 20, c.red],
    [70, 300, 17, c.gold],
    [70, 700, 20, c.red],
    [70, 1050, 16, c.red],
    [W - 70, 320, 20, c.red],
    [W - 70, 720, 16, c.gold],
    [W - 70, 1080, 19, c.red],
  ];
  orns.forEach(([x, y, r, col]) => drawOrnamentBall(ctx, x, y, r, col));

  drawCandyCane(ctx, 830, 120, 1, 0.5);
  drawCandyCane(ctx, 150, H - 150, 1, 2.5);
  drawCandyCane(ctx, W - 150, H - 130, 0.9, 3.9);
}

function drawXsQr(ctx, cx, y, qrImage, c) {
  const s = 140;
  const x = cx - s / 2;
  ctx.strokeStyle = hexToRgba(c.cream, 0.7);
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 8, y - 8, s + 16, s + 16);
  if (qrImage) {
    ctx.drawImage(qrImage, x, y, s, s);
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x, y, s, s);
  }
  ctx.fillStyle = c.cream;
  ctx.textAlign = "center";
  ctx.font = "600 14px Georgia, serif";
  ctx.fillText("Confirma tu asistencia · Recuerdalo.com.mx", cx, y + s + 26);
  ctx.textAlign = "center";
}

function drawNavidad2(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, c.charcoal);
  bg.addColorStop(1, c.charcoalDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawGarland(ctx, W, H, c);

  const cx = W / 2;
  ctx.textAlign = "center";

  ctx.fillStyle = c.cream;
  ctx.font = "600 22px Arial, sans-serif";
  ctx.fillText(spacedText("CLUB PRESENTA"), cx, 150);

  drawBells(ctx, cx, 200, c);

  drawFitText(
    ctx,
    spacedText("FELIZ"),
    cx,
    452,
    760,
    96,
    "800",
    "Georgia, serif",
    c.white
  );
  drawFitText(
    ctx,
    spacedText("NAVIDAD"),
    cx,
    548,
    820,
    92,
    "800",
    "Georgia, serif",
    c.white
  );
  drawScriptFit(ctx, "Fiesta", cx, 650, 520, 96, c.red);

  drawDiamondDivider(ctx, cx, 706, 300, c.red);

  const parts = parseFechaParts(fields.fecha);
  const dateLine = parts
    ? `${parts.month} ${parts.day} ${parts.weekday}`.toUpperCase()
    : "";
  drawFitText(
    ctx,
    spacedText(dateLine),
    cx,
    764,
    580,
    26,
    "700",
    "Arial, sans-serif",
    c.red
  );

  drawDiamondDivider(ctx, cx, 806, 300, c.red);

  if (fields.lugar) {
    ctx.fillStyle = c.white;
    ctx.font = "600 20px Arial, sans-serif";
    const ll = wrapText(ctx, fields.lugar, 620, 2);
    let ly = 858;
    ll.forEach((ln) => {
      ctx.fillText(ln, cx, ly);
      ly += 28;
    });
  }

  const info = [fields.hora].filter(Boolean).join("   ·   ");
  if (info) {
    ctx.fillStyle = c.red;
    ctx.font = "700 20px Arial, sans-serif";
    const il = wrapText(ctx, info, 640, 2);
    let iy = 936;
    il.forEach((ln) => {
      ctx.fillText(ln, cx, iy);
      iy += 28;
    });
  }

  drawXsQr(ctx, cx, 1070, qrImage, c);
}

function drawConferencePhoto(ctx, W, imgH) {
  const g = ctx.createLinearGradient(0, 0, W, imgH);
  g.addColorStop(0, "#2A4E7A");
  g.addColorStop(0.5, "#1C3A5E");
  g.addColorStop(1, "#0E1F33");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, imgH);

  const sg = ctx.createLinearGradient(200, 30, 600, 200);
  sg.addColorStop(0, "#CFE4F6");
  sg.addColorStop(1, "#7FA6C9");
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(200, 45);
  ctx.lineTo(650, 20);
  ctx.lineTo(660, 185);
  ctx.lineTo(210, 215);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  [
    [120, 120, 40],
    [300, 90, 24],
    [700, 140, 30],
    [850, 90, 46],
    [500, 60, 20],
    [900, 300, 26],
    [80, 320, 22],
    [760, 360, 18],
  ].forEach(([x, y, r], i) => {
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = i % 2 ? "#BFE0FF" : "#FFFFFF";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  const rows = [
    { y: 715, r: 34, gap: 72, a: 0.95 },
    { y: 650, r: 30, gap: 64, a: 0.85 },
    { y: 595, r: 26, gap: 58, a: 0.7 },
    { y: 548, r: 22, gap: 52, a: 0.55 },
  ];
  ctx.fillStyle = "#0B1626";
  rows.forEach((row, ri) => {
    ctx.globalAlpha = row.a;
    for (let x = ri % 2 ? -20 : 0; x < W + 50; x += row.gap) {
      ctx.beginPath();
      ctx.ellipse(x, row.y + row.r + 8, row.r * 1.5, row.r * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, row.y, row.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;

  const ov = ctx.createLinearGradient(0, 0, 0, imgH);
  ov.addColorStop(0, "rgba(10,20,35,0.1)");
  ov.addColorStop(0.55, "rgba(10,20,35,0.35)");
  ov.addColorStop(1, "rgba(10,20,35,0.9)");
  ctx.fillStyle = ov;
  ctx.fillRect(0, 0, W, imgH);
}

function drawInfoTile(ctx, x, yCenter, grad, icon, value, label) {
  const r = 48;
  const g = ctx.createLinearGradient(x - r, yCenter - r, x + r, yCenter + r);
  g.addColorStop(0, grad[0]);
  g.addColorStop(1, grad[1]);
  ctx.beginPath();
  ctx.arc(x, yCenter, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  icon(ctx, x, yCenter, "#FFFFFF");

  ctx.textAlign = "center";
  ctx.fillStyle = "#1E2A3A";
  ctx.font = "800 22px Arial, sans-serif";
  const lines = wrapText(ctx, String(value || ""), 200, 2);
  let vy = yCenter + 78;
  lines.forEach((ln) => {
    ctx.fillText(ln, x, vy);
    vy += 24;
  });
  ctx.fillStyle = "#D6503A";
  ctx.font = "700 14px Arial, sans-serif";
  ctx.fillText(spacedText(label), x, vy + 6);
  ctx.textAlign = "center";
}

function drawConfQr(ctx, x, y, qrImage, c) {
  const s = 130;
  ctx.strokeStyle = hexToRgba(c.red, 0.7);
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 8, y - 8, s + 16, s + 16);
  if (qrImage) {
    ctx.drawImage(qrImage, x, y, s, s);
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x, y, s, s);
  }
  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 12px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Recuerdalo.com.mx", x + s / 2, y + s + 18);
  ctx.textAlign = "center";
}

function drawConferencia(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  drawConferencePhoto(ctx, W, 740);

  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 24px Arial, sans-serif";
  ctx.fillText(spacedText("EN LÍNEA"), W / 2, 205);
  drawFitText(
    ctx,
    "CONFERENCIA",
    W / 2,
    305,
    880,
    96,
    "900",
    "Arial, sans-serif",
    "#FFFFFF"
  );
  drawFitText(
    ctx,
    "DE NEGOCIOS",
    W / 2,
    400,
    880,
    96,
    "900",
    "Arial, sans-serif",
    "#FFFFFF"
  );
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(W / 2 - 50, 435, 100, 5);

  ctx.fillStyle = c.red;
  ctx.fillRect(0, 740, W, 120);

  const parts = parseFechaParts(fields.fecha);
  const dstr = parts
    ? `${parts.day.padStart(2, "0")} ${titleCasePhrase(parts.month).slice(
        0,
        3
      )}, ${parts.year}`
    : fields.fecha || "";
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.font = "800 40px Arial, sans-serif";
  ctx.fillText(dstr, 300, 816);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillRect(500, 768, 3, 64);
  ctx.fillText(fields.hora || "", 705, 816);

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 860, W, H - 860);

  const mon = parts ? titleCasePhrase(parts.month).slice(0, 3) : "";
  const dayStr = parts ? parts.day.padStart(2, "0") : "";
  drawInfoTile(ctx, 250, 945, [c.blue, c.blueDeep], drawCalIcon, parts ? `${dayStr} ${mon}` : "", "FECHA");
  drawInfoTile(ctx, 500, 945, [c.teal, c.tealDeep], drawClockIcon, fields.hora || "", "HORA");
  drawInfoTile(ctx, 750, 945, [c.pink, c.pinkDeep], drawPinIcon, fields.lugar || "", "LUGAR");

  const bw = 340;
  const bh = 50;
  const bx = W / 2 - bw / 2;
  const by = 1108;
  ctx.fillStyle = c.red;
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 20px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CONFIRMA TU ASISTENCIA", W / 2, by + 33);

  ctx.fillStyle = c.inkSoft;
  ctx.font = "500 18px Arial, sans-serif";
  const desc = fields.mensaje || "Acompáñanos en esta conferencia.";
  const dl = wrapText(ctx, desc, 540, 3);
  let dy = 1184;
  dl.forEach((ln) => {
    ctx.fillText(ln, W / 2, dy);
    dy += 26;
  });

  drawConfQr(ctx, 820, 1250, qrImage, c);
}

function conf2Spray(ctx, ox, oy, rot, bars) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(rot);
  bars.forEach((b) => {
    ctx.fillStyle = b.color;
    const r = Math.min(b.w, b.h) / 2;
    pathRoundRect(ctx, b.x, b.y, b.w, b.h, r);
    ctx.fill();
  });
  ctx.restore();
}

function conf2Ring(ctx, cx, cy, r, color, lineWidth) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawConferencia2(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#F7F7F7");
  bg.addColorStop(0.5, c.bg);
  bg.addColorStop(1, "#E9E9E9");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.18, W / 2, H / 2, H * 0.78);
  vg.addColorStop(0, "rgba(255,255,255,0)");
  vg.addColorStop(1, "rgba(170,176,188,0.22)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  const pal = { dark: c.navy, blue: c.blue, light: c.blueLight };
  conf2Ring(ctx, 74, 84, 22, c.blueLight, 6);
  conf2Ring(ctx, 120, 128, 11, c.blue, 4);
  conf2Ring(ctx, 40, 150, 9, c.blueLight, 4);
  conf2Spray(ctx, W - 6, 8, -Math.PI / 4, [
    { x: -252, y: -18, w: 216, h: 34, color: pal.dark },
    { x: -214, y: 24, w: 150, h: 22, color: pal.blue },
    { x: -120, y: -46, w: 78, h: 14, color: pal.light },
  ]);
  conf2Ring(ctx, W - 70, 122, 20, c.blueLight, 6);

  conf2Spray(ctx, 6, H - 8, -Math.PI / 4, [
    { x: 16, y: 18, w: 150, h: 24, color: pal.blue },
    { x: 24, y: -18, w: 210, h: 30, color: pal.dark },
    { x: 40, y: -46, w: 90, h: 14, color: pal.light },
  ]);
  conf2Ring(ctx, W - 96, H - 122, 22, c.blueLight, 6);
  conf2Ring(ctx, W - 46, H - 66, 12, c.blue, 4);
  conf2Spray(ctx, W - 6, H - 8, Math.PI / 4, [
    { x: -150, y: 16, w: 130, h: 20, color: pal.blue },
    { x: -110, y: -14, w: 90, h: 14, color: pal.light },
  ]);

  const logoW = 92;
  const logoH = 74;
  const logoY = 78;
  const lg = ctx.createLinearGradient(
    W / 2 - logoW / 2,
    logoY,
    W / 2 + logoW / 2,
    logoY + logoH
  );
  lg.addColorStop(0, c.blueDeep);
  lg.addColorStop(1, c.blue);
  ctx.fillStyle = lg;
  pathRoundRect(ctx, W / 2 - logoW / 2, logoY, logoW, logoH, 14);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.96)";
  [
    [-22, 30],
    [-4, 46],
    [14, 22],
  ].forEach(([dx, bh]) => {
    pathRoundRect(ctx, W / 2 + dx, logoY + 40 - bh, 12, bh, 5);
    ctx.fill();
  });

  const brand = String(fields.tipo || "INVITACIÓN").toUpperCase();
  ctx.fillStyle = c.blue;
  ctx.font = "700 20px Arial, sans-serif";
  ctx.fillText(`( ${brand} )`, W / 2, logoY + logoH + 34);

  ctx.fillStyle = c.ink;
  ctx.font = "600 24px Arial, sans-serif";
  ctx.fillText("Estás invitado a", W / 2, 300);

  const tg = ctx.createLinearGradient(0, 330, 0, 600);
  tg.addColorStop(0, "#20406E");
  tg.addColorStop(1, c.blue);
  const title = String(fields.titulo || "Tu Evento").toUpperCase();
  ctx.font = "900 74px Arial, sans-serif";
  const titleLines = wrapText(ctx, title, 820, 2);
  const baseTitle = titleLines.length > 1 ? 64 : 82;
  let titleY = titleLines.length > 1 ? 432 : 478;
  titleLines.forEach((ln) => {
    let size = baseTitle;
    ctx.font = `900 ${size}px Arial, sans-serif`;
    while (ctx.measureText(ln).width > 840 && size > 34) {
      size -= 4;
      ctx.font = `900 ${size}px Arial, sans-serif`;
    }
    ctx.fillStyle = tg;
    ctx.fillText(ln, W / 2, titleY);
    titleY += size + 14;
  });

  drawFitText(ctx, fields.fecha || "", W / 2, 704, 780, 38, "800", "Arial, sans-serif", c.ink);

  if (fields.hora) {
    ctx.fillStyle = c.gray;
    ctx.font = "600 24px Arial, sans-serif";
    ctx.fillText(fields.hora, W / 2, 754);
  }

  const lugarParts = String(fields.lugar || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const venue = lugarParts[0] || "";
  const addr = lugarParts.slice(1).join(", ");
  if (venue) {
    drawFitText(ctx, venue, W / 2, 826, 780, 34, "800", "Arial, sans-serif", c.blue);
  }
  if (addr) {
    ctx.fillStyle = c.gray;
    ctx.font = "500 20px Arial, sans-serif";
    const al = wrapText(ctx, addr, 760, 2);
    let ay = 872;
    al.forEach((ln) => {
      ctx.fillText(ln, W / 2, ay);
      ay += 26;
    });
  }

  const divY = 966;
  const dx1 = 132;
  const dx2 = W - 132;
  ctx.strokeStyle = c.navy;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dx1 + 16, divY);
  ctx.lineTo(dx2 - 16, divY);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(dx1, divY, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dx2, divY, 8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = c.ink;
  ctx.font = "800 24px Arial, sans-serif";
  ctx.fillText("CONFIRMA TU ASISTENCIA", W / 2, 1046);

  const rsvpName = fields.anfitrion || "¡Te esperamos!";
  drawFitText(ctx, rsvpName, W / 2, 1104, 720, 34, "800", "Arial, sans-serif", c.blue);

  if (fields.mensaje) {
    ctx.fillStyle = c.gray;
    ctx.font = "500 19px Arial, sans-serif";
    const ml = wrapText(ctx, fields.mensaje, 720, 2);
    let my = 1148;
    ml.forEach((ln) => {
      ctx.fillText(ln, W / 2, my);
      my += 24;
    });
  }

  const qs = 126;
  const qx = W / 2 - qs / 2;
  const qy = 1214;
  ctx.strokeStyle = hexToRgba(c.blue, 0.35);
  ctx.lineWidth = 2;
  pathRoundRect(ctx, qx - 12, qy - 12, qs + 24, qs + 24, 10);
  ctx.stroke();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.fillStyle = c.blue;
  ctx.font = "800 18px Arial, sans-serif";
  ctx.fillText("Escanea para confirmar", W / 2, qy + qs + 38);
  ctx.fillStyle = c.gray;
  ctx.font = "600 15px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", W / 2, qy + qs + 62);
}

function drawSparkle4Star(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - s);
  ctx.quadraticCurveTo(cx, cy, cx + s, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + s);
  ctx.quadraticCurveTo(cx, cy, cx - s, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawScriptSwash(ctx, x, y, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(6, s * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - s * 0.9, y + s * 0.5);
  ctx.bezierCurveTo(x - s * 1.7, y - s * 0.7, x - s * 0.1, y - s * 1.3, x + s * 0.55, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 1, y + s * 0.35, x - s * 0.75, y + s * 0.95, x - s * 0.15, y + s * 0.15);
  ctx.stroke();
  ctx.restore();
}

function drawGeneral2(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#F1EEE4");
  bg.addColorStop(0.55, c.paper);
  bg.addColorStop(1, "#E3DFD2");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.8);
  vg.addColorStop(0, "rgba(255,255,255,0)");
  vg.addColorStop(1, "rgba(150,142,120,0.16)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  const px0 = 74;
  const px1 = W - 74;
  const py0 = 40;
  const py1 = H - 40;
  pathRoundRect(ctx, px0, py0, px1 - px0, py1 - py0, 46);
  ctx.fillStyle = c.panel;
  ctx.fill();

  const notchR = 44;
  const carve = (cx, cy) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, notchR, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = bg;
    ctx.fillRect(cx - notchR, cy - notchR, notchR * 2, notchR * 2);
    ctx.fillStyle = vg;
    ctx.fillRect(cx - notchR, cy - notchR, notchR * 2, notchR * 2);
    ctx.restore();
  };
  [320, 720, 1120].forEach((y) => carve(px0, y));
  [520, 920, 1320].forEach((y) => carve(px1, y));

  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < 340; i += 1) {
    const gx = px0 + ((i * 137) % (px1 - px0));
    const gy = py0 + ((i * 211) % (py1 - py0));
    ctx.fillRect(gx, gy, 1.6, 1.6);
  }
  ctx.restore();

  const padL = 150;
  const rightX = W - 150;

  drawSparkle4Star(ctx, 176, 176, 20, c.cream);
  drawScriptSwash(ctx, 812, 188, 46, c.cream);

  const title = String(fields.titulo || "Tu Evento").toUpperCase();
  ctx.font = '900 84px "Arial Black", Arial, sans-serif';
  const tLines = wrapText(ctx, title, 660, 2);
  let ty = 372;
  let titleBottom = ty;
  tLines.forEach((ln) => {
    let size = 84;
    ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
    while (ctx.measureText(ln).width > 660 && size > 40) {
      size -= 4;
      ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
    }
    ctx.textAlign = "left";
    ctx.fillStyle = c.cream;
    ctx.fillText(ln, padL, ty);
    ty += size + 6;
    titleBottom = ty;
  });

  const parts = parseFechaParts(fields.fecha);
  const dateY = titleBottom + 6;
  const dayBaseline = dateY + 108;
  if (parts) {
    if (parts.weekday) {
      ctx.textAlign = "left";
      ctx.fillStyle = c.cream;
      ctx.font = "700 22px Arial, sans-serif";
      ctx.fillText(spacedText(parts.weekday), padL, dateY);
    }
    ctx.textAlign = "left";
    ctx.fillStyle = c.cream;
    ctx.font = '900 108px "Arial Black", Arial, sans-serif';
    ctx.fillText(parts.day, padL, dayBaseline);
    const dw = ctx.measureText(String(parts.day)).width;
    ctx.font = "800 52px Arial, sans-serif";
    ctx.fillText(parts.month, padL + dw + 20, dayBaseline - 8);
  } else {
    ctx.textAlign = "left";
    ctx.fillStyle = c.cream;
    ctx.font = "800 40px Arial, sans-serif";
    ctx.fillText(fields.fecha || "", padL, dateY + 60);
  }

  const timeY = dayBaseline + 92;
  if (fields.hora) {
    ctx.textAlign = "left";
    ctx.fillStyle = c.cream;
    ctx.font = "italic 600 62px Arial, sans-serif";
    ctx.fillText(fields.hora, padL, timeY);
  }

  ctx.font = "800 30px Arial, sans-serif";
  const vLines = fields.lugar
    ? wrapText(ctx, String(fields.lugar).toUpperCase(), 560, 3)
    : [];
  let boxTop = timeY + 46;
  if (vLines.length) {
    let maxW = 0;
    vLines.forEach((ln) => {
      ctx.font = "800 30px Arial, sans-serif";
      maxW = Math.max(maxW, ctx.measureText(ln).width);
    });
    const boxW = Math.min(600, maxW + 40);
    const boxH = 52;
    vLines.forEach((ln) => {
      ctx.fillStyle = c.cream;
      pathRoundRect(ctx, padL, boxTop, boxW, boxH, 6);
      ctx.fill();
      ctx.fillStyle = c.panel;
      ctx.font = "800 30px Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(ln, padL + 18, boxTop + 37);
      boxTop += boxH + 10;
    });
  }

  const blockTop = boxTop + 34;
  let sY = blockTop;
  if (fields.tipo) {
    ctx.textAlign = "left";
    ctx.fillStyle = c.cream;
    ctx.font = "800 26px Arial, sans-serif";
    ctx.fillText(`${titleCasePhrase(fields.tipo)}:`, padL, sY);
    sY += 42;
  }

  const msgTop = sY;
  if (fields.mensaje) {
    ctx.textAlign = "left";
    ctx.fillStyle = c.cream;
    ctx.font = "italic 500 27px Georgia, serif";
    const ml = wrapText(ctx, fields.mensaje, 470, 2);
    let my = msgTop;
    ml.forEach((ln) => {
      ctx.fillText(ln, padL, my);
      my += 34;
    });
  }

  if (fields.anfitrion) {
    ctx.textAlign = "right";
    ctx.fillStyle = c.cream;
    ctx.font = "italic 500 25px Georgia, serif";
    const al = wrapText(ctx, fields.anfitrion, 250, 2);
    let ay = msgTop + 4;
    al.forEach((ln) => {
      ctx.fillText(ln, rightX, ay);
      ay += 30;
    });
  }

  const qs = 118;
  const qx = rightX - qs;
  const qy = H - 60 - qs - 18;
  ctx.fillStyle = c.cream;
  pathRoundRect(ctx, qx - 14, qy - 14, qs + 28, qs + 28, 12);
  ctx.fill();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qx, qy, qs, qs);
  }

  ctx.textAlign = "left";
  ctx.fillStyle = c.cream;
  ctx.font = "800 22px Arial, sans-serif";
  ctx.fillText(spacedText("EN VIVO"), padL, H - 74);
  ctx.font = "700 18px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", padL, H - 46);
}

function strokeCorner(ctx, cx, cy, arm, r, color, lw, alongX, alongY) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(cx + alongX * arm, cy);
  ctx.lineTo(cx + alongX * r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + alongY * r);
  ctx.lineTo(cx, cy + alongY * arm);
  ctx.stroke();
  ctx.restore();
}

function drawDotGrid(ctx, x, y, cols, rows, gap, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < cols; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      ctx.beginPath();
      ctx.arc(x + i * gap, y + j * gap, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawNotebook(ctx, cx, cy, s, c) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.12);
  ctx.scale(s, s);

  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#3A2A5C";
  ctx.beginPath();
  ctx.ellipse(20, 200, 200, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#D9CBF0";
  pathRoundRect(ctx, -110, -128, 250, 288, 16);
  ctx.fill();
  ctx.fillStyle = "#EDE6FA";
  pathRoundRect(ctx, -126, -142, 256, 292, 16);
  ctx.fill();

  ctx.fillStyle = c.notebookCover;
  pathRoundRect(ctx, -152, -150, 252, 294, 16);
  ctx.fill();

  ctx.fillStyle = "#FBFAFE";
  pathRoundRect(ctx, -126, -142, 252, 290, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(120,95,165,0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = 0; i < 6; i += 1) {
    const x = -108 + i * 41;
    ctx.strokeStyle = "#2E2547";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, -150, 16, Math.PI * 0.12, Math.PI * 0.9, true);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGeneral3(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#DCD1EC");
  bg.addColorStop(0.5, c.paper);
  bg.addColorStop(1, "#C2B2D8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const vg = ctx.createRadialGradient(W / 2, H * 0.4, H * 0.2, W / 2, H / 2, H * 0.85);
  vg.addColorStop(0, "rgba(255,255,255,0)");
  vg.addColorStop(1, "rgba(90,70,130,0.18)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.5;
  [
    [690, 120, 9],
    [760, 178, 6],
    [828, 108, 5],
    [872, 210, 8],
    [640, 86, 4],
    [905, 150, 4],
  ].forEach(([x, y, r]) => {
    ctx.fillStyle = c.lavender;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  strokeCorner(ctx, 56, 60, 150, 34, c.line, 2.5, 1, 1);
  strokeCorner(ctx, W - 56, H - 56, 170, 34, c.line, 2.5, -1, -1);
  drawDotGrid(ctx, 98, 1236, 5, 4, 24, 2.6, c.plumSoft);

  drawNotebook(ctx, 250, 360, 0.82, c);

  const saveLines = ["RESERVA LA", "FECHA"];
  let saveY = 322;
  saveLines.forEach((ln) => {
    let size = 100;
    ctx.font = `900 ${size}px "Arial Narrow", Impact, Arial, sans-serif`;
    while (ctx.measureText(ln).width > 468 && size > 44) {
      size -= 4;
      ctx.font = `900 ${size}px "Arial Narrow", Impact, Arial, sans-serif`;
    }
    ctx.textAlign = "left";
    ctx.fillStyle = c.plum;
    ctx.fillText(ln, 452, saveY);
    saveY += size + 16;
  });

  const parts = parseFechaParts(fields.fecha);
  const pillText = parts
    ? `${parts.day} DE ${parts.month}`
    : String(fields.fecha || "").toUpperCase();
  if (pillText) {
    const cy = 628;
    ctx.font = "800 30px Arial, sans-serif";
    const tw = ctx.measureText(pillText).width;
    const pw = Math.min(W - 150, tw + 90);
    const ph = 66;
    const px = W / 2 - pw / 2;
    ctx.strokeStyle = c.lavender;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(70, cy);
    ctx.lineTo(px - 14, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + pw + 14, cy);
    ctx.lineTo(W - 70, cy);
    ctx.stroke();
    ctx.fillStyle = c.lavender;
    ctx.beginPath();
    ctx.arc(70, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W - 70, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.lavender;
    pathRoundRect(ctx, px, cy - ph / 2, pw, ph, ph / 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = "800 30px Arial, sans-serif";
    ctx.fillText(pillText, W / 2, cy + 10);
  }

  if (fields.hora) {
    ctx.textAlign = "center";
    ctx.fillStyle = c.plumSoft;
    ctx.font = "600 26px Arial, sans-serif";
    ctx.fillText(fields.hora, W / 2, 690);
  }

  const padL = 110;
  const kicker = fields.tipo ? fields.tipo.toUpperCase() : "VEN A:";
  ctx.textAlign = "left";
  ctx.fillStyle = c.plumSoft;
  ctx.font = "800 22px Arial, sans-serif";
  ctx.fillText(spacedText(kicker), padL, 742);

  const titleRaw = String(fields.titulo || "Tu Evento").trim();
  const words = titleRaw.split(/\s+/).filter(Boolean);
  const lastWord = words.length ? words[words.length - 1] : "Evento";
  const prefix = words.length > 1 ? words.slice(0, -1).join(" ") : "";

  if (prefix) {
    let ps = 52;
    ctx.font = `italic 500 ${ps}px Georgia, "Times New Roman", serif`;
    while (ctx.measureText(prefix).width > 800 && ps > 26) {
      ps -= 2;
      ctx.font = `italic 500 ${ps}px Georgia, "Times New Roman", serif`;
    }
    ctx.textAlign = "left";
    ctx.fillStyle = c.plum;
    ctx.fillText(prefix, padL, 808);
  }

  let bigSize = prefix ? 116 : 130;
  ctx.font = `700 ${bigSize}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(lastWord).width > 820 && bigSize > 44) {
    bigSize -= 4;
    ctx.font = `700 ${bigSize}px Georgia, "Times New Roman", serif`;
  }
  ctx.textAlign = "left";
  ctx.fillStyle = c.plum;
  ctx.fillText(lastWord, padL, 958);

  const vivoY = 1008;
  if (fields.lugar) {
    let ls = 30;
    ctx.font = `italic 500 ${ls}px Georgia, "Times New Roman", serif`;
    const lugarTxt = String(fields.lugar);
    while (ctx.measureText(lugarTxt).width > 760 && ls > 18) {
      ls -= 1;
      ctx.font = `italic 500 ${ls}px Georgia, "Times New Roman", serif`;
    }
    ctx.textAlign = "left";
    ctx.fillStyle = c.plumSoft;
    ctx.fillText(lugarTxt, padL, vivoY);
  }

  const smallY = 1052;
  if (fields.mensaje) {
    ctx.textAlign = "left";
    ctx.fillStyle = c.plumSoft;
    ctx.font = "italic 500 23px Georgia, serif";
    const ml = wrapText(ctx, fields.mensaje, 470, 1);
    ctx.fillText(ml[0] || "", padL, smallY);
  }

  if (fields.anfitrion) {
    ctx.textAlign = "right";
    ctx.fillStyle = c.plumSoft;
    ctx.font = "italic 500 23px Georgia, serif";
    const al = wrapText(ctx, `Presenta: ${fields.anfitrion}`, 300, 2);
    let ay = smallY;
    al.forEach((ln) => {
      ctx.fillText(ln, W - 110, ay);
      ay += 28;
    });
  }

  const qs = 150;
  const qx = W / 2 - qs / 2;
  const qy = 1130;
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  pathRoundRect(ctx, qx - 14, qy - 14, qs + 28, qs + 28, 16);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(c.lavender, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#EDE6FA";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.plum;
  ctx.font = "800 20px Arial, sans-serif";
  ctx.fillText("Escanea para confirmar", W / 2, qy + qs + 40);
  ctx.fillStyle = c.plumSoft;
  ctx.font = "600 17px Arial, sans-serif";
  ctx.fillText("Recuerdalo.com.mx", W / 2, qy + qs + 64);
}

function drawBrushStroke(ctx, cx, cy, rot, len, wid, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const w = wid * (1 - t * 0.55);
    const l = len * (0.72 + 0.28 * Math.sin(i * 1.3 + 1));
    ctx.globalAlpha = 0.32 + 0.5 * (1 - Math.abs(t - 0.5) * 1.3);
    ctx.fillStyle = color;
    pathRoundRect(ctx, -l / 2, (t - 0.5) * wid, l, Math.max(5, w * 0.3), Math.max(3, w * 0.15));
    ctx.fill();
  }
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = color;
  for (let i = 0; i < 14; i += 1) {
    const sx = -len / 2 - 24 + ((i * 37) % (len * 0.34));
    const sy = ((i * 53) % wid) - wid / 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGeneral4(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, c.bgTop);
  bg.addColorStop(0.5, c.bgMid);
  bg.addColorStop(1, c.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H * 0.42, H * 0.62);
  glow.addColorStop(0, "rgba(128,76,178,0.30)");
  glow.addColorStop(1, "rgba(128,76,178,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < 420; i += 1) {
    const gx = (i * 137) % W;
    const gy = (i * 233) % H;
    ctx.fillRect(gx, gy, 1.5, 1.5);
  }
  ctx.restore();

  drawBrushStroke(ctx, W - 150, 118, -0.62, 330, 150, c.pink);
  drawBrushStroke(ctx, 150, H - 118, -0.62, 320, 150, c.pinkSoft);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  pathRoundRect(ctx, 64, 58, 26, 26, 4);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  pathRoundRect(ctx, 80, 74, 26, 26, 4);
  ctx.fill();

  const brand = String(fields.anfitrion || "RECUERDALO").toUpperCase();
  ctx.textAlign = "left";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 22px Arial, sans-serif";
  ctx.fillText(brand, 64, 134);

  const kicker = String(fields.tipo || "REUNIÓN ANUAL DE NEGOCIOS").toUpperCase();
  ctx.textAlign = "center";
  ctx.fillStyle = c.light;
  ctx.font = "300 30px Arial, sans-serif";
  ctx.fillText(spacedText(kicker), W / 2, 214);

  drawFitText(
    ctx,
    "RESERVA LA FECHA",
    W / 2,
    344,
    900,
    96,
    "900",
    "Arial, sans-serif",
    "#FFFFFF"
  );

  ctx.strokeStyle = c.pink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 150, 392);
  ctx.lineTo(W / 2 + 150, 392);
  ctx.stroke();

  ctx.fillStyle = c.lighter;
  ctx.font = "600 26px Arial, sans-serif";
  ctx.fillText(spacedText("ACOMPÁÑANOS A CELEBRAR"), W / 2, 456);

  const title = String(fields.titulo || "Tu Evento").toUpperCase();
  ctx.font = "800 56px Arial, sans-serif";
  const tLines = wrapText(ctx, title, 840, 2);
  let ty = 528;
  let titleBottom = ty;
  tLines.forEach((ln) => {
    let size = 56;
    ctx.font = `800 ${size}px Arial, sans-serif`;
    while (ctx.measureText(ln).width > 840 && size > 32) {
      size -= 2;
      ctx.font = `800 ${size}px Arial, sans-serif`;
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(ln, W / 2, ty);
    ty += size + 10;
    titleBottom = ty;
  });

  const dateBaseline = titleBottom + 86;
  const parts = parseFechaParts(fields.fecha);
  if (parts) {
    const dayStr = String(parts.day);
    const monStr = String(parts.month);
    ctx.font = '900 120px "Arial Black", Arial, sans-serif';
    const dayW = ctx.measureText(dayStr).width;
    ctx.font = "700 40px Arial, sans-serif";
    const deW = ctx.measureText("DE").width;
    ctx.font = "600 82px Arial, sans-serif";
    const monW = ctx.measureText(monStr).width;
    const gap = 22;
    const total = dayW + gap + deW + gap + monW;
    let gx = W / 2 - total / 2;

    ctx.textAlign = "left";
    ctx.fillStyle = c.pink;
    ctx.font = '900 120px "Arial Black", Arial, sans-serif';
    ctx.fillText(dayStr, gx, dateBaseline);
    gx += dayW + gap;
    ctx.fillStyle = c.light;
    ctx.font = "700 38px Arial, sans-serif";
    ctx.fillText("DE", gx, dateBaseline - 16);
    gx += deW + gap;
    ctx.fillStyle = c.lighter;
    ctx.font = "600 82px Arial, sans-serif";
    ctx.fillText(monStr, gx, dateBaseline);
  } else {
    ctx.textAlign = "center";
    ctx.fillStyle = c.pink;
    ctx.font = "700 46px Arial, sans-serif";
    ctx.fillText(fields.fecha || "", W / 2, dateBaseline);
  }

  if (fields.mensaje) {
    ctx.textAlign = "center";
    ctx.fillStyle = c.light;
    ctx.font = "500 23px Arial, sans-serif";
    const ml = wrapText(ctx, fields.mensaje, 740, 3);
    let my = dateBaseline + 84;
    ml.forEach((ln) => {
      ctx.fillText(ln, W / 2, my);
      my += 32;
    });
  }

  const contact1 = [fields.hora, "Recuerdalo.com.mx"].filter(Boolean).join("   |   ");
  ctx.textAlign = "center";
  ctx.fillStyle = c.light;
  ctx.font = "600 20px Arial, sans-serif";
  ctx.fillText(contact1, W / 2, H - 292);
  if (fields.lugar) {
    ctx.fillStyle = c.light;
    ctx.font = "500 20px Arial, sans-serif";
    const ll = wrapText(ctx, fields.lugar, 720, 2);
    let ly = H - 256;
    ll.forEach((ln) => {
      ctx.fillText(ln, W / 2, ly);
      ly += 26;
    });
  }

  const qs = 120;
  const qx = W - 80 - qs;
  const qy = H - 80 - qs;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  pathRoundRect(ctx, qx - 12, qy - 12, qs + 24, qs + 24, 14);
  ctx.fill();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#EDE3F4";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.lighter;
  ctx.font = "600 15px Arial, sans-serif";
  ctx.fillText("Escanea · Recuerdalo.com.mx", qx + qs / 2, qy + qs + 34);
}

function drawFiestaCumple(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const half = W / 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";

  const lg = ctx.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, c.left1);
  lg.addColorStop(1, c.left2);
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, half, H);

  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.strokeStyle = "#0E2A1E";
  ctx.lineWidth = 3;
  for (let y = 40; y < H; y += 92) {
    for (let x = 40; x < half; x += 92) {
      ctx.beginPath();
      ctx.arc(x + (((y / 92) | 0) % 2) * 32, y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  [
    [150, 250, 70, "#6DBF8A"],
    [320, 200, 54, "#4E9E72"],
    [220, 440, 44, "#8FD45A"],
  ].forEach(([bx, by, br, col]) => {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(bx, by, br * 0.8, br, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,50,35,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by + br);
    ctx.quadraticCurveTo(bx + 12, by + br + 50, bx - 6, by + br + 96);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(bx - br * 0.3, by - br * 0.4, br * 0.15, br * 0.28, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  const confetti = ["#B4F04A", "#E9D66A", "#FFFFFF", "#8FD45A"];
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 127) % half;
    const y = (i * 211) % H;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.translate(x, y);
    ctx.rotate((i % 7) * 0.6);
    ctx.fillStyle = confetti[i % confetti.length];
    ctx.fillRect(0, 0, 7, 3);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(250, 430);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.font = '900 116px "Arial Black", Arial, sans-serif';
  ctx.lineWidth = 3;
  ctx.strokeStyle = c.neon;
  ctx.strokeText("V E N   A   M I", 0, 0);
  ctx.restore();

  const rg = ctx.createLinearGradient(0, 0, 0, H);
  rg.addColorStop(0, c.right1);
  rg.addColorStop(1, c.right2);
  ctx.fillStyle = rg;
  ctx.fillRect(half, 0, half, H);

  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.strokeStyle = "#BFE8CF";
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i += 1) {
    const x = half + ((i * 37) % half);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 120, H);
    ctx.stroke();
  }
  ctx.restore();

  const ry = half + half / 2;
  ctx.save();
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = c.outline;
  ctx.font = '900 200px "Arial Black", Arial, sans-serif';
  ["FI", "ES", "TA"].forEach((t, i) => {
    ctx.strokeText(t, ry, 250 + i * 190);
  });
  ctx.restore();

  const sub = String(fields.titulo || "DE CUMPLEAÑOS").toUpperCase();
  let ss = 40;
  ctx.font = `800 ${ss}px Arial, sans-serif`;
  while (ctx.measureText(sub).width > 460 && ss > 22) {
    ss -= 2;
    ctx.font = `800 ${ss}px Arial, sans-serif`;
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.neon;
  ctx.fillText(sub, ry, 732);

  const cardX = 60;
  const cardY = 800;
  const cardW = W - 120;
  const cardH = 310;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = c.paper;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1;
  for (let y = cardY + 8; y < cardY + cardH; y += 8) {
    ctx.beginPath();
    ctx.moveTo(cardX + 8, y);
    ctx.lineTo(cardX + cardW - 8, y);
    ctx.stroke();
  }
  ctx.restore();

  const lx = cardX + 50;
  ctx.textAlign = "left";
  ctx.fillStyle = c.ink;
  const timeTxt = String(fields.hora || "22Hrs");
  let ts = 62;
  ctx.font = `900 ${ts}px "Arial Black", Arial, sans-serif`;
  while (ctx.measureText(timeTxt).width > 330 && ts > 30) {
    ts -= 2;
    ctx.font = `900 ${ts}px "Arial Black", Arial, sans-serif`;
  }
  ctx.fillText(timeTxt, lx, cardY + 96);

  ctx.fillStyle = c.inkSoft;
  ctx.font = "600 22px Arial, sans-serif";
  const pl = wrapText(ctx, fields.lugar || "Lugar por confirmar", 300, 2);
  let py = cardY + 136;
  pl.forEach((ln) => {
    ctx.fillText(ln, lx, py);
    py += 26;
  });

  const party = String(fields.tipo || "¡HABRÁ MÚSICA Y BEBIDA!").toUpperCase();
  let ps = 22;
  ctx.font = `800 ${ps}px Arial, sans-serif`;
  while (ctx.measureText(party).width > 320 && ps > 14) {
    ps -= 1;
    ctx.font = `800 ${ps}px Arial, sans-serif`;
  }
  ctx.fillStyle = c.ink;
  ctx.fillText(party, lx, cardY + cardH - 42);

  ctx.strokeStyle = c.orange;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cardX + 400, cardY + 44);
  ctx.lineTo(cardX + 400, cardY + cardH - 44);
  ctx.stroke();

  const rx = cardX + 472;
  const parts = parseFechaParts(fields.fecha);
  ctx.fillStyle = c.ink;
  if (parts) {
    ctx.font = '900 96px "Arial Black", Arial, sans-serif';
    ctx.fillText(parts.day, rx, cardY + 128);
    ctx.font = "900 54px Arial, sans-serif";
    ctx.fillText(String(parts.month).slice(0, 4), rx, cardY + 196);
  } else {
    let fs = 40;
    ctx.font = `700 ${fs}px Arial, sans-serif`;
    const fTxt = String(fields.fecha || "");
    while (ctx.measureText(fTxt).width > 320 && fs > 20) {
      fs -= 2;
      ctx.font = `700 ${fs}px Arial, sans-serif`;
    }
    ctx.fillText(fTxt, rx, cardY + 128);
  }

  ctx.textAlign = "right";
  ctx.fillStyle = c.neon;
  ctx.font = 'italic 46px "Segoe Script","Brush Script MT",cursive';
  ctx.fillText("¡Te espero!", W - 70, H - 150);

  const qs = 120;
  const qx = 70;
  const qy = H - 80 - qs;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  pathRoundRect(ctx, qx - 12, qy - 12, qs + 24, qs + 24, 12);
  ctx.fill();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#E6E6E6";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.neonSoft;
  ctx.font = "600 15px Arial, sans-serif";
  ctx.fillText("Escanea · Recuerdalo.com.mx", qx + qs / 2, qy + qs + 30);
}

function drawRingLetter(ctx, ch, cx, cy, baseSize, color, step, lw) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  const rings = Math.floor((baseSize * 0.44) / step);
  for (let k = 0; k <= rings; k += 1) {
    const size = baseSize - k * step;
    if (size < 10) break;
    ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
    ctx.strokeText(ch, cx, cy);
  }
  ctx.restore();
}

function drawFiesta(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  ctx.fillStyle = c.border;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = c.black;
  pathRoundRect(ctx, 26, 26, W - 52, H - 52, 26);
  ctx.fill();

  drawRingLetter(ctx, "8", 240, 232, 214, c.pink, 18, 4);
  drawRingLetter(ctx, "0", 420, 232, 214, c.coral, 18, 4);
  drawRingLetter(ctx, "S", 700, 236, 200, c.teal, 18, 4);
  ctx.save();
  ctx.strokeStyle = c.yellowOrange;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(588, 118);
  ctx.lineTo(566, 188);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(624, 116);
  ctx.lineTo(604, 182);
  ctx.stroke();
  ctx.restore();

  const title = String(fields.titulo || "DANCE PARTY").toUpperCase();
  let tsz = 84;
  ctx.font = `900 ${tsz}px "Arial Narrow", Impact, Arial, sans-serif`;
  while (ctx.measureText(title).width > 860 && tsz > 40) {
    tsz -= 2;
    ctx.font = `900 ${tsz}px "Arial Narrow", Impact, Arial, sans-serif`;
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.cream;
  ctx.fillText(title, W / 2, 446);

  ctx.strokeStyle = c.cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(90, 490);
  ctx.lineTo(W - 90, 490);
  ctx.stroke();

  ctx.lineWidth = 2;
  [395, 605].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 520);
    ctx.lineTo(x, 648);
    ctx.stroke();
  });

  const parts = parseFechaParts(fields.fecha);
  const shortDate = parts
    ? `${parts.day} ${String(parts.month).slice(0, 3)}`
    : String(fields.fecha || "");

  ctx.fillStyle = c.cream;
  const door = fields.hora ? `ABRE ${fields.hora}` : "ABRE PUERTAS";
  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText(door, 220, 570);
  drawFitText(ctx, shortDate, 220, 626, 320, 44, "800", "Arial, sans-serif", c.cream);

  ctx.fillStyle = c.cream;
  ctx.font = "800 40px Arial, sans-serif";
  ctx.fillText("MÚSICA", 500, 570);
  ctx.fillText("EN VIVO", 500, 626);

  ctx.font = "700 26px Arial, sans-serif";
  ctx.fillText("ENTRADA", 780, 570);
  ctx.font = "800 44px Arial, sans-serif";
  ctx.fillText("LIBRE", 780, 626);

  ctx.strokeStyle = c.cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(90, 690);
  ctx.lineTo(W - 90, 690);
  ctx.stroke();

  if (fields.anfitrion) {
    const dj = String(fields.anfitrion).toUpperCase();
    let dsz = 58;
    ctx.font = `900 ${dsz}px "Arial Narrow", Impact, Arial, sans-serif`;
    while (ctx.measureText(dj).width > 820 && dsz > 26) {
      dsz -= 2;
      ctx.font = `900 ${dsz}px "Arial Narrow", Impact, Arial, sans-serif`;
    }
    ctx.fillStyle = c.cream;
    ctx.textAlign = "center";
    ctx.fillText(dj, W / 2, 774);
  }

  ctx.fillStyle = c.yellow;
  ctx.fillRect(26, 840, W - 52, 84);
  const strip = String(fields.lugar || "RECUERDALO.COM.MX").toUpperCase();
  let ssz = 30;
  ctx.font = `800 ${ssz}px Arial, sans-serif`;
  while (ctx.measureText(strip).width > 860 && ssz > 16) {
    ssz -= 1;
    ctx.font = `800 ${ssz}px Arial, sans-serif`;
  }
  ctx.fillStyle = c.black;
  ctx.fillText(strip, W / 2, 892);

  const topB = 924;
  const botB = H - 26;
  ctx.fillStyle = c.yellow;
  ctx.fillRect(W / 2 - 40, topB, 80, botB - topB);

  ctx.fillStyle = c.teal;
  ctx.fillRect(26, 982, 300, 46);
  ctx.fillRect(26, 982, 46, botB - 982);
  ctx.fillRect(140, 1066, 200, 30);
  ctx.fillRect(140, 1066, 30, botB - 1066);

  ctx.fillStyle = c.coral;
  ctx.fillRect(W - 26 - 300, 982, 300, 46);
  ctx.fillRect(W - 26 - 46, 982, 46, botB - 982);
  ctx.fillRect(W - 140 - 200, 1066, 200, 30);
  ctx.fillRect(W - 140 - 30, 1066, 30, botB - 1066);

  const qs = 112;
  const cardW = qs + 24;
  const cardH = qs + 44;
  const cardX = W - 26 - 30 - cardW;
  const cardY = botB - 24 - cardH;
  ctx.fillStyle = c.cream;
  pathRoundRect(ctx, cardX, cardY, cardW, cardH, 10);
  ctx.fill();
  const qx = cardX + 12;
  const qy = cardY + 12;
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.black;
  ctx.font = "700 14px Arial, sans-serif";
  ctx.fillText("Escanea para confirmar", cardX + cardW / 2, cardY + cardH - 14);
}

function drawNeonStrokeText(ctx, text, cx, y, fontCss, color, lw, blur) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = fontCss;
  ctx.lineWidth = lw;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.strokeText(text, cx, y);
  ctx.shadowBlur = blur * 0.45;
  ctx.strokeText(text, cx, y);
  ctx.restore();
}

function drawNeonFillText(ctx, text, cx, y, fontCss, color, blur) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = fontCss;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillText(text, cx, y);
  ctx.shadowBlur = blur * 0.4;
  ctx.fillText(text, cx, y);
  ctx.restore();
}

function drawArcText(ctx, text, cx, cy, radius, fontCss, color, letterSpacing = 8) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = fontCss;
  ctx.fillStyle = color;
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width + letterSpacing);
  const total = widths.reduce((a, b) => a + b, 0);
  const span = total / radius;
  let a = -Math.PI / 2 - span / 2;
  for (let i = 0; i < chars.length; i += 1) {
    const half = widths[i] / radius / 2;
    a += half;
    const x = cx + Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    a += half;
  }
  ctx.restore();
}

function drawNeonBalloon(ctx, cx, cy, rx, ry, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy + ry);
  ctx.lineTo(cx + 6, cy + ry);
  ctx.lineTo(cx, cy + ry + 12);
  ctx.closePath();
  ctx.stroke();
  ctx.shadowBlur = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + ry + 12);
  ctx.bezierCurveTo(cx + 22, cy + ry + 52, cx - 22, cy + ry + 92, cx + 8, cy + ry + 132);
  ctx.stroke();
  ctx.restore();
}

function drawNeonCake(ctx, cx, topY, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  for (let i = 0; i < 3; i += 1) {
    const x = cx - 24 + i * 24;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x, topY - 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, topY - 32, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 40, topY + 4);
  ctx.lineTo(cx - 40, topY + 40);
  ctx.quadraticCurveTo(cx - 40, topY + 52, cx - 28, topY + 52);
  ctx.lineTo(cx + 28, topY + 52);
  ctx.quadraticCurveTo(cx + 40, topY + 52, cx + 40, topY + 40);
  ctx.lineTo(cx + 40, topY + 4);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 40, topY + 16);
  ctx.quadraticCurveTo(cx - 20, topY + 28, cx, topY + 16);
  ctx.quadraticCurveTo(cx + 20, topY + 4, cx + 40, topY + 16);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 56, topY + 52);
  ctx.lineTo(cx - 56, topY + 96);
  ctx.quadraticCurveTo(cx - 56, topY + 108, cx - 44, topY + 108);
  ctx.lineTo(cx + 44, topY + 108);
  ctx.quadraticCurveTo(cx + 56, topY + 108, cx + 56, topY + 96);
  ctx.lineTo(cx + 56, topY + 52);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 56, topY + 66);
  ctx.quadraticCurveTo(cx - 28, topY + 82, cx, topY + 66);
  ctx.quadraticCurveTo(cx + 28, topY + 50, cx + 56, topY + 66);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 72, topY + 108);
  ctx.lineTo(cx + 72, topY + 108);
  ctx.stroke();
  ctx.restore();
}

function drawNeonStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawNeonGlasses(ctx, cx, cy, color, color2) {
  const glass = (gx, tilt, col) => {
    ctx.save();
    ctx.translate(gx, cy);
    ctx.rotate(tilt);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(-22, -30);
    ctx.lineTo(22, -30);
    ctx.quadraticCurveTo(20, 6, 0, 10);
    ctx.quadraticCurveTo(-20, 6, -22, -30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -16);
    ctx.quadraticCurveTo(0, -6, 16, -16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, 40);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, 40);
    ctx.lineTo(16, 40);
    ctx.stroke();
    ctx.restore();
  };
  glass(cx - 26, 0.22, color);
  glass(cx + 26, -0.22, color2);
  ctx.save();
  ctx.fillStyle = color2;
  ctx.shadowColor = color2;
  ctx.shadowBlur = 10;
  [cx - 4, cx + 6, cx + 2].forEach((bx, i) => {
    ctx.beginPath();
    ctx.arc(bx, cy - 44 - i * 8, 2.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawNeon(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  ctx.fillStyle = c.black;
  ctx.fillRect(0, 0, W, H);

  const rg = ctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H * 0.42, H * 0.72);
  rg.addColorStop(0, "rgba(90,30,90,0.14)");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  drawNeonBalloon(ctx, 110, 120, 26, 34, c.teal);
  drawNeonBalloon(ctx, 150, 164, 20, 28, c.pink);
  drawNeonBalloon(ctx, 78, 172, 16, 24, c.yellow);
  drawNeonBalloon(ctx, 890, 120, 26, 34, c.teal);
  drawNeonBalloon(ctx, 850, 164, 20, 28, c.pink);
  drawNeonBalloon(ctx, 922, 172, 16, 24, c.yellow);

  drawArcText(
    ctx,
    "ESTÁS INVITADO A",
    W / 2,
    1000,
    905,
    "600 26px Arial, sans-serif",
    c.white,
    9
  );

  drawNeonCake(ctx, W / 2, 250, c.teal);

  const title = String(fields.titulo || "Mi Fiesta");
  let tsz = 88;
  ctx.font = `italic ${tsz}px "Segoe Script","Brush Script MT",cursive`;
  while (ctx.measureText(title).width > 700 && tsz > 40) {
    tsz -= 2;
    ctx.font = `italic ${tsz}px "Segoe Script","Brush Script MT",cursive`;
  }
  drawNeonFillText(
    ctx,
    title,
    W / 2,
    474,
    `italic ${tsz}px "Segoe Script","Brush Script MT",cursive`,
    c.pink,
    20
  );

  ["FIESTA DE", "CUMPLEAÑOS"].forEach((ln, i) => {
    let bs = 112;
    ctx.font = `900 ${bs}px "Arial Black", Arial, sans-serif`;
    while (ctx.measureText(ln).width > 860 && bs > 50) {
      bs -= 2;
      ctx.font = `900 ${bs}px "Arial Black", Arial, sans-serif`;
    }
    drawNeonStrokeText(
      ctx,
      ln,
      W / 2,
      i === 0 ? 612 : 742,
      `900 ${bs}px "Arial Black", Arial, sans-serif`,
      c.cream,
      3.5,
      20
    );
  });

  const parts = parseFechaParts(fields.fecha);
  if (parts) {
    const weekday = parts.weekday || "";
    const mon = String(parts.month).slice(0, 3);
    ctx.textAlign = "center";
    ctx.fillStyle = c.white;
    ctx.font = "700 26px Arial, sans-serif";
    if (weekday) ctx.fillText(weekday, 250, 900);
    ctx.fillStyle = c.cream;
    ctx.font = '900 70px "Arial Black", Arial, sans-serif';
    ctx.fillText(parts.day, 500, 900);
    ctx.fillStyle = c.cream;
    ctx.font = "700 22px Arial, sans-serif";
    ctx.fillText(mon, 500, 936);
    ctx.fillStyle = c.white;
    ctx.font = "700 26px Arial, sans-serif";
    if (fields.hora) ctx.fillText(fields.hora, 750, 900);
  } else {
    ctx.fillStyle = c.cream;
    ctx.textAlign = "center";
    drawFitText(ctx, fields.fecha || "", W / 2, 906, 780, 34, "700", "Arial, sans-serif", c.cream);
  }

  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  [385, 615].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 864);
    ctx.lineTo(x, 940);
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.moveTo(120, 960);
  ctx.lineTo(880, 960);
  ctx.stroke();

  if (fields.lugar) {
    ctx.fillStyle = c.textSoft;
    ctx.font = "500 26px Arial, sans-serif";
    ctx.textAlign = "center";
    const al = wrapText(ctx, fields.lugar, 640, 2);
    let ay = 1014;
    al.forEach((ln) => {
      ctx.fillText(ln, W / 2, ay);
      ay += 32;
    });
  }

  drawNeonStar(ctx, 150, 1160, 42, c.teal);
  drawNeonStar(ctx, 850, 1160, 42, c.teal);
  drawNeonGlasses(ctx, W / 2, 1176, c.teal, c.pink);

  const qs = 100;
  const qx = W / 2 - qs / 2;
  const qy = 1246;
  ctx.fillStyle = "rgba(250,250,250,0.96)";
  pathRoundRect(ctx, qx - 10, qy - 10, qs + 20, qs + 34, 12);
  ctx.fill();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.fillStyle = "#2A2A2A";
  ctx.font = "700 16px Arial, sans-serif";
  ctx.fillText("Escanea · Recuerdalo.com.mx", W / 2, qy + qs + 18);
}

function drawGoldBranch(ctx, x, y, scale, angle, color, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(20, -40, 12, -92, 44, -134);
  ctx.stroke();
  [
    [10, -28, 0.7],
    [24, -56, 0.9],
    [22, -86, 0.8],
    [36, -112, 0.7],
  ].forEach(([lx, ly, rot]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(20, -10, 40, 0);
    ctx.quadraticCurveTo(20, 10, 0, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(36, 0);
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
}

function drawSilkFlower(ctx, cx, cy, scale, petal, center, dir = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(dir * scale, scale);
  ctx.strokeStyle = petal;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-14, 60, 12, 110, -6, 150);
  ctx.stroke();
  [
    [-8, 70, 0.5],
    [6, 110, -0.4],
  ].forEach(([lx, ly, rot]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(16, -6, 32, 0);
    ctx.quadraticCurveTo(16, 6, 0, 0);
    ctx.stroke();
    ctx.restore();
  });
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i / 6) * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, -30, 13, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBodas2(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  const splitY = 560;

  const cg = ctx.createLinearGradient(0, 0, 0, splitY);
  cg.addColorStop(0, "#F8F1E4");
  cg.addColorStop(1, c.creamSoft);
  ctx.fillStyle = cg;
  ctx.fillRect(0, 0, W, splitY);

  const pg = ctx.createLinearGradient(0, splitY, 0, H);
  pg.addColorStop(0, c.purpleMid);
  pg.addColorStop(1, c.purpleDeep);
  ctx.fillStyle = pg;
  ctx.fillRect(0, splitY, W, H - splitY);

  ctx.save();
  for (let i = 0; i < 120; i += 1) {
    const x = (i * 137) % W;
    const y = 220 + ((i * 197) % 560);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = c.gold;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  drawGoldBranch(ctx, 70, 232, 1.05, -0.35, c.gold, 1);
  drawGoldBranch(ctx, W - 70, 232, 1.05, -0.35, c.gold, -1);

  const headerLine = (text, y) => {
    ctx.font = "600 25px Georgia, 'Times New Roman', serif";
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = c.ink;
    ctx.textAlign = "center";
    ctx.fillText(text, W / 2, y);
    ctx.strokeStyle = c.gold;
    ctx.lineWidth = 2;
    const gap = 26;
    const len = 90;
    ctx.beginPath();
    ctx.moveTo(W / 2 - tw / 2 - gap - len, y - 8);
    ctx.lineTo(W / 2 - tw / 2 - gap, y - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W / 2 + tw / 2 + gap, y - 8);
    ctx.lineTo(W / 2 + tw / 2 + gap + len, y - 8);
    ctx.stroke();
  };
  headerLine("CELEBRA CON NOSOTROS", 110);
  headerLine("LA BODA DE", 152);

  const ccx = W / 2;
  const ccy = 452;
  const cr = 218;
  ctx.beginPath();
  ctx.arc(ccx, ccy, cr, 0, Math.PI * 2);
  ctx.fillStyle = c.paper;
  ctx.fill();
  ctx.strokeStyle = c.gold;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(ccx, ccy, cr, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ccx, ccy, cr - 14, 0, Math.PI * 2);
  ctx.stroke();

  const names = splitWeddingNames(fields.titulo);
  const drawName = (txt, baseline) => {
    let s = 92;
    ctx.font = `italic ${s}px Georgia, "Times New Roman", serif`;
    while (ctx.measureText(txt).width > 350 && s > 36) {
      s -= 2;
      ctx.font = `italic ${s}px Georgia, "Times New Roman", serif`;
    }
    ctx.fillStyle = c.ink;
    ctx.textAlign = "center";
    ctx.fillText(txt, ccx, baseline);
  };

  if (names.b) {
    drawName(names.a, 432);
    ctx.fillStyle = c.gold;
    ctx.font = "italic 700 54px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("y", ccx, 494);
    ctx.strokeStyle = c.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ccx - 95, 480);
    ctx.lineTo(ccx - 42, 480);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ccx + 42, 480);
    ctx.lineTo(ccx + 95, 480);
    ctx.stroke();
    drawName(names.b, 588);
  } else {
    drawName(names.a, 500);
  }

  drawSilkFlower(ctx, 90, 760, 1, c.petal, c.gold, 1);
  drawSilkFlower(ctx, W - 90, 760, 1, c.petal, c.gold, -1);

  const dotted = (y) => {
    ctx.fillStyle = c.goldSoft;
    for (let x = W / 2 - 120; x <= W / 2 + 120; x += 18) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const parts = parseFechaParts(fields.fecha);
  let dateTxt = String(fields.fecha || "").toUpperCase();
  if (parts) {
    dateTxt = `${parts.day} DE ${parts.month}${parts.year ? `, ${parts.year}` : ""}`;
  }
  let ds = 34;
  ctx.font = `600 ${ds}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(dateTxt).width > 680 && ds > 18) {
    ds -= 1;
    ctx.font = `600 ${ds}px Georgia, "Times New Roman", serif`;
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.cream;
  ctx.fillText(dateTxt, W / 2, 792);

  dotted(842);

  const lugarParts = String(fields.lugar || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const venue = lugarParts[0] || "";
  const addr = lugarParts.slice(1).join(", ");
  const line1 = [fields.hora, venue].filter(Boolean).join(", ") || "TU IGLESIA";

  let ls = 26;
  ctx.font = `500 ${ls}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(line1).width > 720 && ls > 15) {
    ls -= 1;
    ctx.font = `500 ${ls}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillStyle = c.cream;
  ctx.textAlign = "center";
  ctx.fillText(line1, W / 2, 892);
  ctx.fillStyle = c.cream;
  ctx.font = "500 26px Georgia, 'Times New Roman', serif";
  ctx.fillText(addr || "TU DIRECCIÓN", W / 2, 928);

  dotted(978);

  ctx.fillStyle = c.cream;
  ctx.font = "600 26px Georgia, 'Times New Roman', serif";
  ctx.fillText("AGRADECEMOS", W / 2, 1028);
  ctx.fillText("TU PRESENCIA", W / 2, 1064);

  const qs = 110;
  const qx = W / 2 - qs / 2;
  const qy = 1152;
  ctx.fillStyle = c.paper;
  pathRoundRect(ctx, qx - 10, qy - 10, qs + 20, qs + 34, 12);
  ctx.fill();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.fillStyle = c.inkSoft;
  ctx.font = "700 16px Arial, sans-serif";
  ctx.fillText("Escanea · Recuerdalo.com.mx", W / 2, qy + qs + 18);
}

function drawLineFlower(ctx, cx, cy, r, color, rot) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i / 6) * Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.6, r * 0.26, r * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBotanicalFrame(ctx, W, H, color) {
  [
    [90, 42, 70, -0.3],
    [222, 26, 52, 0.2],
    [360, 20, 40, -0.1],
    [640, 20, 40, 0.1],
    [778, 26, 52, -0.2],
    [910, 42, 70, 0.3],
  ].forEach(([x, y, r, rot]) => drawLineFlower(ctx, x, y, r, color, rot));
  [
    [90, H - 42, 70, 0.3],
    [222, H - 26, 52, -0.2],
    [360, H - 20, 40, 0.1],
    [640, H - 20, 40, -0.1],
    [778, H - 26, 52, 0.2],
    [910, H - 42, 70, -0.3],
  ].forEach(([x, y, r, rot]) => drawLineFlower(ctx, x, y, r, color, rot));
}

function drawXv2(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, W, H);

  const wash = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.82);
  wash.addColorStop(0, "rgba(255,255,255,0)");
  wash.addColorStop(1, "rgba(206,158,150,0.16)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = "rgba(150,150,158,0.06)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const y = 120 + i * 160;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(300, y - 40, 600, y + 40, 1000, y - 20);
    ctx.stroke();
  }
  ctx.restore();

  drawBotanicalFrame(ctx, W, H, c.botanical);

  ctx.textAlign = "center";
  ctx.fillStyle = c.rose;
  ctx.font = '700 290px Georgia, "Times New Roman", serif';
  ctx.fillText("15", W / 2, 392);

  ctx.fillStyle = c.ink;
  ctx.font = 'italic 112px "Segoe Script","Brush Script MT",cursive';
  ctx.fillText("quince", W / 2, 372);

  const name = String(fields.titulo || "Tu Nombre");
  let ns = 92;
  ctx.font = `italic ${ns}px "Segoe Script","Brush Script MT",cursive`;
  while (ctx.measureText(name).width > 780 && ns > 40) {
    ns -= 2;
    ctx.font = `italic ${ns}px "Segoe Script","Brush Script MT",cursive`;
  }
  ctx.fillStyle = c.ink;
  ctx.textAlign = "center";
  ctx.fillText(name, W / 2, 522);

  ctx.fillStyle = c.inkSoft;
  ctx.font = 'italic 500 28px Georgia, "Times New Roman", serif';
  ctx.fillText("Acompáñame a celebrar mi cumpleaños", W / 2, 580);

  const parts = parseFechaParts(fields.fecha);
  const dayTxt = parts ? parts.day : String(fields.fecha || "");
  const monTxt = parts ? String(parts.month) : "FECHA";
  const horaTxt = fields.hora || "22Hrs";

  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2, 690);
  ctx.lineTo(W / 2, 812);
  ctx.stroke();

  let nums = 68;
  ctx.font = `700 ${nums}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(dayTxt).width > 300 && nums > 30) {
    nums -= 2;
    ctx.font = `700 ${nums}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillStyle = c.rose;
  ctx.textAlign = "center";
  ctx.fillText(dayTxt, 328, 744);
  ctx.fillStyle = c.ink;
  ctx.font = "600 30px Georgia, 'Times New Roman', serif";
  ctx.fillText(spacedText(monTxt), 328, 800);

  let hs = 68;
  ctx.font = `700 ${hs}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(horaTxt).width > 300 && hs > 26) {
    hs -= 2;
    ctx.font = `700 ${hs}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillStyle = c.rose;
  ctx.fillText(horaTxt, 672, 744);

  ctx.fillStyle = c.inkSoft;
  ctx.font = "500 26px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  const al = wrapText(
    ctx,
    fields.lugar || "Calle Cualquiera 123, Cualquier Lugar",
    620,
    2
  );
  let ay = 860;
  al.forEach((ln) => {
    ctx.fillText(ln, W / 2, ay);
    ay += 32;
  });

  const qs = 120;
  const qx = W / 2 - qs / 2;
  const qy = 990;
  ctx.fillStyle = "#FFFFFF";
  pathRoundRect(ctx, qx - 12, qy - 12, qs + 24, qs + 40, 14);
  ctx.fill();
  ctx.strokeStyle = c.rose;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#F0E4E1";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.fillStyle = c.inkSoft;
  ctx.font = "700 16px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Escanea · Recuerdalo.com.mx", W / 2, qy + qs + 22);
}

function drawPurpleBloom(ctx, cx, cy, r, main, deep) {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2 + 0.3);
    ctx.fillStyle = main;
    ctx.strokeStyle = deep;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.58, r * 0.34, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.2);
    ctx.lineTo(0, -r * 1.02);
    ctx.stroke();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = deep;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.35, r * 0.16, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F3E7FA";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPurpleLeaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.5, wid, 0, 0);
  ctx.fill();
  ctx.restore();
}

function drawBlueButterfly(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const wing = (sign) => {
    const g = ctx.createLinearGradient(0, -60, 80 * sign, 80);
    g.addColorStop(0, "#5B97FF");
    g.addColorStop(1, "#1E3A8A");
    ctx.fillStyle = g;
    ctx.strokeStyle = "#12235A";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(sign * 70, -92, sign * 124, -42, sign * 72, 10);
    ctx.bezierCurveTo(sign * 52, 42, sign * 20, 20, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(sign * 60, 20, sign * 82, 92, sign * 30, 92);
    ctx.bezierCurveTo(sign * 10, 92, sign * 4, 50, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.arc(sign * 46, -26, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sign * 30, 44, 4, 0, Math.PI * 2);
    ctx.fill();
  };
  wing(1);
  wing(-1);
  ctx.fillStyle = "#1A2A55";
  ctx.beginPath();
  ctx.ellipse(0, 14, 6, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1A2A55";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(-14, -50, -22, -58);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(14, -50, 22, -58);
  ctx.stroke();
  ctx.restore();
}

function drawXv3(canvas, fields, qrImage, c) {
  const W = 1000;
  const H = 1414;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = W;
  canvas.height = H;

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#EFE1F8");
  bg.addColorStop(1, c.bg1);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  [
    [70, 44, 52],
    [170, 92, 44],
    [300, 50, 46],
    [400, 92, 54],
    [520, 46, 50],
    [640, 82, 58],
    [770, 42, 48],
    [880, 82, 52],
    [968, 46, 44],
  ].forEach(([x, y, r]) => drawPurpleBloom(ctx, x, y, r, c.petalMain, c.petalDeep));
  [
    [120, 118, 90, 24, 0.5],
    [240, 108, 80, 22, -0.4],
    [350, 128, 90, 24, 0.3],
    [470, 118, 80, 22, -0.5],
    [600, 118, 90, 24, 0.4],
    [720, 108, 80, 22, -0.3],
    [840, 118, 90, 24, 0.5],
    [935, 108, 80, 22, -0.6],
  ].forEach(([x, y, l, w, a]) => drawPurpleLeaf(ctx, x, y, l, w, a, c.leaf));

  [
    [930, 470, 46],
    [986, 600, 40],
    [900, 720, 50],
    [966, 850, 44],
    [905, 980, 40],
  ].forEach(([x, y, r]) => drawPurpleBloom(ctx, x, y, r, c.petalMain, c.petalDeep));
  [
    [880, 560, 70, 20, 1.2],
    [940, 660, 80, 20, 2],
    [870, 800, 70, 20, 1.4],
    [940, 920, 80, 20, 2.2],
  ].forEach(([x, y, l, w, a]) => drawPurpleLeaf(ctx, x, y, l, w, a, c.leafDeep));

  ctx.fillStyle = c.title;
  ctx.font = 'italic 48px "Segoe Script","Brush Script MT",cursive';
  ctx.fillText("Mis XV años", W / 2, 152);

  const name = String(fields.titulo || "Milagros");
  let nsz = 132;
  ctx.font = `italic ${nsz}px "Segoe Script","Brush Script MT",cursive`;
  while (ctx.measureText(name).width > 780 && nsz > 48) {
    nsz -= 2;
    ctx.font = `italic ${nsz}px "Segoe Script","Brush Script MT",cursive`;
  }
  ctx.fillStyle = c.name;
  ctx.fillText(name, W / 2, 300);

  const parts = parseFechaParts(fields.fecha);
  const monthTxt = parts ? titleCasePhrase(parts.month) : "Julio";
  const dayTxt = parts ? parts.day : "15";
  const yearTxt = parts ? parts.year || "" : "";
  const weekdayTxt = parts && parts.weekday ? titleCasePhrase(parts.weekday) : "Sábado";
  let horaVal = fields.hora || "19:00Hrs";
  if (!/hr|hora/i.test(horaVal)) horaVal = `${horaVal} horas`;

  ctx.fillStyle = c.deep;
  ctx.font = "700 46px Georgia, 'Times New Roman', serif";
  ctx.fillText(monthTxt, W / 2, 392);

  ctx.fillStyle = c.ink;
  ctx.font = "600 30px Georgia, 'Times New Roman', serif";
  ctx.fillText("DÍA", 212, 500);
  ctx.font = "500 40px Georgia, 'Times New Roman', serif";
  ctx.fillText(weekdayTxt, 212, 552);

  ctx.fillStyle = c.deep;
  ctx.font = '700 150px Georgia, "Times New Roman", serif';
  ctx.fillText(dayTxt, W / 2, 588);
  ctx.fillStyle = c.ink;
  ctx.font = "600 36px Georgia, 'Times New Roman', serif";
  ctx.fillText(yearTxt, W / 2, 648);

  ctx.fillStyle = c.ink;
  ctx.font = "600 30px Georgia, 'Times New Roman', serif";
  ctx.fillText("Hora:", 790, 500);
  let hfs = 38;
  ctx.font = `500 ${hfs}px Georgia, "Times New Roman", serif`;
  while (ctx.measureText(horaVal).width > 260 && hfs > 22) {
    hfs -= 1;
    ctx.font = `500 ${hfs}px Georgia, "Times New Roman", serif`;
  }
  ctx.fillText(horaVal, 790, 552);

  ctx.textAlign = "left";
  ctx.fillStyle = c.ink;
  ctx.font = "500 26px Georgia, 'Times New Roman', serif";
  let ty = 724;
  const message = String(
    fields.mensaje || "Te espero a mi fiesta de cumpleaños, quiero celebrarlo contigo."
  );
  wrapText(ctx, message, 500, 3).forEach((ln) => {
    ctx.fillText(ln, 92, ty);
    ty += 36;
  });
  ty += 8;
  const place = `Te espero en ${
    fields.lugar || "Calle Cualquiera 123, Cualquier Lugar, CP: 12345"
  }`;
  wrapText(ctx, place, 500, 3).forEach((ln) => {
    ctx.fillText(ln, 92, ty);
    ty += 36;
  });
  ty += 18;
  ctx.fillText("No olvides confirmar", 92, ty);
  ctx.fillText("tu asistencia.", 92, ty + 36);

  drawBlueButterfly(ctx, 700, 1140, 1);

  const qs = 112;
  const qx = 92;
  const qy = 1180;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  pathRoundRect(ctx, qx - 12, qy - 12, qs + 24, qs + 40, 14);
  ctx.fill();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (qrImage) {
    ctx.drawImage(qrImage, qx, qy, qs, qs);
  } else {
    ctx.fillStyle = "#F0E4F6";
    ctx.fillRect(qx, qy, qs, qs);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = c.inkSoft;
  ctx.font = "700 15px Arial, sans-serif";
  ctx.fillText("Escanea · Recuerdalo.com.mx", qx + qs / 2, qy + qs + 22);
}

function drawInvitation(canvas, fields, qrImage, design) {
  if (design.layout === "poster") {
    drawPoster(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "wedding") {
    drawWedding(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "general") {
    drawGeneral(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "xv") {
    drawXV(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "kid") {
    drawKid(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "nina") {
    drawNina(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "infantil") {
    drawInfantil(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "infantil2") {
    drawInfantil2(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "gala") {
    drawGala(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "gala2") {
    drawGala2(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "navidad") {
    drawNavidad(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "navidad2") {
    drawNavidad2(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "conferencia") {
    drawConferencia(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "conferencia2") {
    drawConferencia2(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "general2") {
    drawGeneral2(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "general3") {
    drawGeneral3(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "general4") {
    drawGeneral4(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "fiestacumple") {
    drawFiestaCumple(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "fiesta") {
    drawFiesta(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "neon") {
    drawNeon(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "bodas2") {
    drawBodas2(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "xv2") {
    drawXv2(canvas, fields, qrImage, design.colors);
  } else if (design.layout === "xv3") {
    drawXv3(canvas, fields, qrImage, design.colors);
  } else {
    drawClassic(canvas, fields, qrImage, design.colors);
  }
}

const CAMPOS = [
  { key: "titulo", label: "Nombre del evento", type: "text", span: 2 },
  { key: "tipo", label: "Tipo de evento", type: "text", span: 1 },
  { key: "anfitrion", label: "Anfitrión", type: "text", span: 1 },
  { key: "fecha", label: "Fecha", type: "text", span: 1 },
  { key: "hora", label: "Hora", type: "text", span: 1 },
  { key: "lugar", label: "Lugar / Dirección", type: "text", span: 2 },
  { key: "municipio", label: "Municipio", type: "text", span: 1 },
  { key: "estado", label: "Estado", type: "text", span: 1 },
  { key: "mensaje", label: "Mensaje de la invitación", type: "textarea", span: 2 },
];

export default function ImprimirInvitacionModal({
  onClose,
  shareUrl = "",
  evento,
  invForm,
}) {
  const [fields, setFields] = useState(() =>
    buildInitialFields(evento, invForm)
  );
  const [designId, setDesignId] = useState("cumple");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrImage, setQrImage] = useState(null);
  const [qrError, setQrError] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [viewerOpen, setViewerOpen] = useState(false);

  const canvasRef = useRef(null);
  const viewerCanvasRef = useRef(null);
  const accent = invForm?.color_acento || evento?.color_acento || "#6D28D9";

  const resolvedFields = useMemo(
    () => ({
      ...fields,
      hora: formatHora(fields.hora),
      lugar: unirUbicacion(fields.lugar, fields.municipio, fields.estado),
    }),
    [fields]
  );

  const activeDesign = useMemo(() => {
    const base = DESIGNS.find((d) => d.id === designId) || DESIGNS[0];
    if (base.id === "neon") {
      return {
        ...base,
        colors: {
          ...base.colors,
          bg2: accent,
          accent,
        },
      };
    }
    return base;
  }, [designId, accent]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (viewerOpen) setViewerOpen(false);
        else onClose?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, viewerOpen]);

  useEffect(() => {
    let cancel = false;
    import("qrcode")
      .then((mod) => {
        const QR = mod.default || mod;
        return QR.toDataURL(shareUrl || "https://recuerdalo.com.mx", {
          margin: 1,
          width: 512,
          color: { dark: "#1B1240", light: "#ffffff" },
        });
      })
      .then((url) => {
        if (!cancel) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancel) setQrError("No se pudo generar el código QR.");
      });
    return () => {
      cancel = true;
    };
  }, [shareUrl]);

  useEffect(() => {
    if (!qrDataUrl) return undefined;
    const img = new Image();
    img.onload = () => setQrImage(img);
    img.src = qrDataUrl;
    return () => {
      img.onload = null;
    };
  }, [qrDataUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawInvitation(canvas, resolvedFields, qrImage, activeDesign);
  }, [resolvedFields, qrImage, activeDesign]);

  useEffect(() => {
    if (!viewerOpen) return;
    const canvas = viewerCanvasRef.current;
    if (!canvas) return;
    drawInvitation(canvas, resolvedFields, qrImage, activeDesign);
  }, [viewerOpen, resolvedFields, qrImage, activeDesign]);

  const updateField = (key, value) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const safeName = () => {
    const base = String(fields.titulo || "invitacion")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return base || "invitacion";
  };

  const handlePdf = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy("pdf");
    setError("");
    const win = window.open("", "_blank");
    try {
      const { jsPDF } = await import("jspdf");
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, "JPEG", 0, 0, pw, ph);
      if (win) {
        const blob = pdf.output("blob");
        win.location.href = URL.createObjectURL(blob);
      } else {
        pdf.save(`Invitacion_${safeName()}.pdf`);
      }
    } catch {
      if (win) win.close();
      setError("No se pudo generar el PDF. Intenta de nuevo.");
    } finally {
      setBusy("");
    }
  };

  const handleJpg = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy("jpg");
    setError("");
    try {
      const url = canvas.toDataURL("image/jpeg", 0.95);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invitacion_${safeName()}.jpg`;
      a.click();
    } catch {
      setError("No se pudo generar el JPG. Intenta de nuevo.");
    } finally {
      setBusy("");
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1B254B]/60 p-3 backdrop-blur-md sm:p-6">
        <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[26px] border border-white/80 bg-gradient-to-br from-[#EEF4FF]/98 via-white/97 to-[#F3E8FF]/98 text-[#1B254B] shadow-[0_30px_80px_rgba(27,37,75,0.35)]">
          <div className="flex items-center justify-between gap-3 border-b border-white/80 px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/85 bg-white/80 text-[#6D28D9] shadow-2xs">
                <Printer className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1652F0]">
                  Invitación Virtual
                </span>
                <h3 className="truncate text-sm font-extrabold text-[#1B254B] sm:text-base">
                  Imprimir Invitación
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="cursor-pointer rounded-lg border border-white/85 bg-white/75 p-1.5 text-[#4E5A78] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden">
            <div className="min-h-0 p-4 sm:p-6 lg:overflow-y-auto">
              <div className="mb-4">
                <label className="mb-1.5 block text-[11px] font-bold text-[#4E5A78]">
                  Diseño de la invitación
                </label>
                <select
                  value={designId}
                  onChange={(e) => setDesignId(e.target.value)}
                  className="w-full cursor-pointer rounded-xl border border-white/85 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-[#1B254B] outline-none transition focus:border-[#6D28D9] focus:bg-white"
                >
                  {DESIGNS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <p className="mb-4 rounded-xl border border-white/80 bg-white/70 px-3.5 py-2.5 text-[11px] font-medium text-[#4E5A78]">
                Edita la información que aparecerá en la invitación. El código QR
                lleva al invitado a{" "}
                <strong className="text-[#6D28D9]">Recuerdalo.com.mx</strong>{" "}
                para confirmar su asistencia y registrarse.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CAMPOS.map((campo) => (
                  <div
                    key={campo.key}
                    className={campo.span === 2 ? "sm:col-span-2" : ""}
                  >
                    <label className="mb-1.5 block text-[11px] font-bold text-[#4E5A78]">
                      {campo.label}
                    </label>
                    {campo.type === "textarea" ? (
                      <textarea
                        rows={3}
                        value={fields[campo.key]}
                        onChange={(e) => updateField(campo.key, e.target.value)}
                        className="w-full rounded-xl border border-white/85 bg-white/80 px-3.5 py-2.5 text-xs font-medium text-[#1B254B] outline-none transition focus:border-[#6D28D9] focus:bg-white"
                      />
                    ) : (
                      <input
                        type="text"
                        value={fields[campo.key]}
                        onChange={(e) => updateField(campo.key, e.target.value)}
                        className="w-full rounded-xl border border-white/85 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-[#1B254B] outline-none transition focus:border-[#6D28D9] focus:bg-white"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-white/80 bg-white/70 p-3">
                <div className="flex items-center gap-2 text-[11px] font-bold text-[#4E5A78]">
                  <QrCode className="h-4 w-4 text-[#6D28D9]" />
                  Enlace del código QR
                </div>
                <p className="mt-1 break-all font-mono text-[10px] font-semibold text-[#6D28D9]">
                  {shareUrl || "—"}
                </p>
                {qrError && (
                  <p className="mt-1 text-[10px] font-bold text-rose-600">
                    {qrError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex min-h-0 flex-col border-t border-white/80 bg-white/45 p-4 sm:p-6 lg:border-l lg:border-t-0">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[11px] font-extrabold uppercase tracking-wider text-[#4E5A78]">
                  Vista previa · {activeDesign.name}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setViewerOpen(true)}
                    aria-label="Ver plantilla en grande"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#6D28D9]/30 bg-white/80 px-2.5 py-1 text-[10px] font-bold text-[#6D28D9] transition hover:-translate-y-0.5 hover:bg-[#EEF3FF]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Ver en grande
                  </button>
                  <span className="rounded-full bg-[#6D28D9]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#6D28D9]">
                    A5
                  </span>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/80 bg-[#E7ECF6] p-3">
                <canvas
                  ref={canvasRef}
                  width={1000}
                  height={1414}
                  className="mx-auto block h-auto w-full max-w-[360px] rounded-xl shadow-[0_14px_34px_rgba(27,37,75,0.25)]"
                  style={{ aspectRatio: `1000 / 1414` }}
                />
              </div>

              {error && (
                <p className="mt-2 rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-600">
                  {error}
                </p>
              )}

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handlePdf}
                  disabled={busy === "pdf"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-3 text-xs font-extrabold text-white shadow-[0_10px_24px_rgba(109,40,217,0.35)] transition hover:-translate-y-0.5 hover:bg-[#4338CA] active:translate-y-0 disabled:cursor-wait disabled:opacity-70"
                >
                  {busy === "pdf" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Printer className="h-4 w-4" />
                  )}
                  <span>Imprimir Invitación en PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleJpg}
                  disabled={busy === "jpg"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#6D28D9]/30 bg-white px-4 py-3 text-xs font-extrabold text-[#6D28D9] shadow-2xs transition hover:-translate-y-0.5 hover:bg-[#EEF3FF] active:translate-y-0 disabled:cursor-wait disabled:opacity-70"
                >
                  {busy === "jpg" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileImage className="h-4 w-4" />
                  )}
                  <span>Descargar Invitación en JPG</span>
                </button>
              </div>
              <p className="mt-2 text-center text-[10px] font-medium text-[#6E7891]">
                El PDF se abrirá para imprimir o guardar. El JPG se descarga
                directamente.
              </p>
            </div>
          </div>
        </div>
      </div>

      {viewerOpen && (
        <div
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-3 bg-[#0B1020]/95 p-4 backdrop-blur-sm"
          onClick={() => setViewerOpen(false)}
        >
          <button
            type="button"
            onClick={() => setViewerOpen(false)}
            aria-label="Cerrar presentación"
            className="absolute top-4 right-4 z-10 cursor-pointer rounded-full border border-white/25 bg-white/10 p-2 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <canvas
            ref={viewerCanvasRef}
            width={1000}
            height={1414}
            onClick={(e) => e.stopPropagation()}
            className="block h-auto max-h-[82vh] w-auto max-w-[92vw] rounded-lg object-contain shadow-[0_30px_90px_rgba(0,0,0,0.6)]"
          />
          <p className="text-center text-[11px] font-medium text-white/70">
            {activeDesign.name} · A5 · Pulsa Esc o toca fuera para cerrar
          </p>
        </div>
      )}
    </Portal>
  );
}
