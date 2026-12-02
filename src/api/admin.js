import instanceAxios from "./axios.js";

// Autenticación exclusiva del Panel de Administración (cookie independiente `token_admin`)
export const loginAdminAuthRequest = (payload) =>
  instanceAxios.post("/admin/auth/login", payload);

export const verifyAdminAuthRequest = () =>
  instanceAxios.get("/admin/auth/verify");

export const logoutAdminAuthRequest = () =>
  instanceAxios.post("/admin/auth/logout");

// Gestión interna de cuentas administradoras (correo + contraseña)
export const upsertCuentaAdminRequest = (payload) =>
  instanceAxios.post("/admin/cuentas-admin", payload);

export const deleteCuentaAdminRequest = (correo) =>
  instanceAxios.delete("/admin/cuentas-admin", { data: { correo } });
