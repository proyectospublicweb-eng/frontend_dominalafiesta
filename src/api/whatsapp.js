import axiosInstance from "./axios.js";

export const listarConversacionesWhatsAppRequest = (params = {}) =>
  axiosInstance.get("/admin/whatsapp/conversaciones", { params });

export const listarMensajesWhatsAppRequest = (idConversacion) =>
  axiosInstance.get(
    `/admin/whatsapp/conversaciones/${idConversacion}/mensajes`
  );

export const enviarMensajeWhatsAppRequest = (idConversacion, payload = {}) =>
  axiosInstance.post(
    `/admin/whatsapp/conversaciones/${idConversacion}/mensajes`,
    payload
  );

export const resumenWhatsAppRequest = () =>
  axiosInstance.get("/admin/whatsapp/resumen");

export const probarConexionWhatsAppRequest = () =>
  axiosInstance.post("/admin/whatsapp/probar-conexion");
