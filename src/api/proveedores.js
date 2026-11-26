import instanceAxios from "./axios.js";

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

// Endpoints Exclusivos de SuperAdmin (Configuración Global)
export const listarProveedoresAdminRequest = () =>
  instanceAxios.get("/admin/proveedores");

export const actualizarEstatusProveedorAdminRequest = (idProveedor, payload) =>
  instanceAxios.put(`/admin/proveedores/${idProveedor}/estatus`, payload);

export const enviarPropuestaComisionPaqueteAdminRequest = (
  idPaquete,
  payload
) =>
  instanceAxios.put(
    `/admin/proveedores/paquetes/${idPaquete}/propuesta`,
    payload
  );
