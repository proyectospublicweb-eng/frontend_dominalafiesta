import instanceAxios from "./axios.js";
import { API_BASE_URL } from "./eventos.js";

export const getDocumentoProveedorUrl = (idProveedor, tipoDoc) =>
  `${API_BASE_URL}/proveedores/documentos/${idProveedor}/${tipoDoc}`;

// Autenticación independiente de cuentas de Proveedor (cookie `token_proveedor`)
export const registerProveedorAuthRequest = (payload) =>
  instanceAxios.post("/proveedores/auth/register", payload);

export const loginProveedorAuthRequest = (payload) =>
  instanceAxios.post("/proveedores/auth/login", payload);

export const verifyProveedorAuthRequest = () =>
  instanceAxios.get("/proveedores/auth/verify");

export const logoutProveedorAuthRequest = () =>
  instanceAxios.post("/proveedores/auth/logout");

// Endpoints de Cuenta Propia del Proveedor
export const getMiPerfilProveedorRequest = () =>
  instanceAxios.get("/proveedores/mi-perfil");

export const guardarMiPerfilProveedorRequest = (payload) =>
  instanceAxios.put("/proveedores/mi-perfil", payload);

export const crearPaqueteProveedorRequest = (payload) =>
  instanceAxios.post("/proveedores/mis-paquetes", payload);

export const actualizarPaqueteProveedorRequest = (idPaquete, payload) =>
  instanceAxios.put(`/proveedores/mis-paquetes/${idPaquete}`, payload);

export const responderPropuestaPaqueteRequest = (idPaquete, payload) =>
  instanceAxios.put(
    `/proveedores/mis-paquetes/${idPaquete}/responder-propuesta`,
    payload
  );

export const eliminarPaqueteProveedorRequest = (idPaquete) =>
  instanceAxios.delete(`/proveedores/mis-paquetes/${idPaquete}`);

// Fase 2: Endpoints de Vitrina Inteligente para Organizadores
export const obtenerCatalogoOrganizadoresRequest = () =>
  instanceAxios.get("/proveedores/catalogo");

export const registrarVistaPaqueteRequest = (idPaquete) =>
  instanceAxios.post(`/proveedores/catalogo/${idPaquete}/vista`);

export const crearSolicitudPaqueteOrganizadorRequest = (payload) =>
  instanceAxios.post("/proveedores/solicitudes", payload);

// Endpoints Exclusivos de SuperAdmin (Configuración Global — Fases 1, 2 y 3)
export const listarProveedoresAdminRequest = () =>
  instanceAxios.get("/admin/proveedores");

export const actualizarConfigVitrinaAdminRequest = (payload) =>
  instanceAxios.put("/admin/proveedores/config-vitrina", payload);

export const actualizarEstatusProveedorAdminRequest = (idProveedor, payload) =>
  instanceAxios.put(`/admin/proveedores/${idProveedor}/estatus`, payload);

export const actualizarInfoComercialProveedorAdminRequest = (
  idProveedor,
  payload
) =>
  instanceAxios.put(
    `/admin/proveedores/${idProveedor}/info-comercial`,
    payload
  );

export const enviarPropuestaComisionPaqueteAdminRequest = (
  idPaquete,
  payload
) =>
  instanceAxios.put(
    `/admin/proveedores/paquetes/${idPaquete}/propuesta`,
    payload
  );

export const actualizarEstatusSolicitudAdminRequest = (idSolicitud, payload) =>
  instanceAxios.put(`/admin/proveedores/solicitudes/${idSolicitud}`, payload);

export const crearComboOficialAdminRequest = (payload) =>
  instanceAxios.post("/admin/proveedores/combos-oficiales", payload);

export const actualizarComboOficialAdminRequest = (idPaquete, payload) =>
  instanceAxios.put(
    `/admin/proveedores/combos-oficiales/${idPaquete}`,
    payload
  );

export const eliminarComboOficialAdminRequest = (idPaquete) =>
  instanceAxios.delete(`/admin/proveedores/combos-oficiales/${idPaquete}`);
