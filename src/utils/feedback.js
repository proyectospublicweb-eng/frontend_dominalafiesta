const LEADING_SYMBOLS =
  /^[\s\u2713\u2714\u2705\u26A0\u274C\u2716\u2717\u{1F5D1}\u23F3\u2139\u{1F4CE}\u{1F6D2}\u{1F680}\u{1F525}\u{1F4A1}\u{1F389}\u2728]+/u;

export function cleanFeedbackMessage(raw) {
  const original = String(raw == null ? "" : raw).trim();
  const cleaned = original
    .replace(LEADING_SYMBOLS, "")
    .replace(/^\uFE0F+/, "")
    .trim();
  return cleaned || original;
}

export function inferFeedbackType(raw) {
  const text = String(raw == null ? "" : raw).trim();
  if (/^[\u2713\u2714\u2705]/u.test(text)) return "success";
  if (/^[\u26A0\u274C\u2716\u2717\u{1F6AB}]/u.test(text)) return "error";
  if (/^[\u2139\u23F3]/u.test(text)) return "info";
  if (
    /(no se pudo|error|falló|fallo|inválid|obligatorio|debes |debes$|selecciona |ingresa )/i.test(
      text
    )
  ) {
    return "error";
  }
  return "success";
}
