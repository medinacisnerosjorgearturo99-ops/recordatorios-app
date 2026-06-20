/**
 * notifications.js
 * Pide permiso de notificaciones y dispara sonido + notificacion del sistema.
 */

const Notifications = {
  permisoConcedido() {
    return "Notification" in window && Notification.permission === "granted";
  },

  necesitaPedirPermiso() {
    return "Notification" in window && Notification.permission === "default";
  },

  async pedirPermiso() {
    if (!("Notification" in window)) return false;
    const resultado = await Notification.requestPermission();
    return resultado === "granted";
  },

  // Muestra notificacion del sistema (aparece aunque la pantalla este apagada
  // o el telefono este en otra app, siempre que el navegador siga vivo)
  mostrarNotificacion(nombre) {
    if (!this.permisoConcedido()) return;
    try {
      new Notification("Recordatorio", {
        body: nombre,
        icon: "icons/icon-192.png",
        tag: "recordatorio-" + Date.now(),
        requireInteraction: true,
      });
    } catch (e) {
      console.error("Error mostrando notificacion:", e);
    }
  },

  reproducirSonido() {
    const audio = document.getElementById("audio-alerta");
    if (!audio) return;
    audio.currentTime = 0;
    audio.play().catch((e) => {
      console.warn("No se pudo reproducir el sonido automaticamente:", e);
    });
  },

  vibrar() {
    if ("vibrate" in navigator) {
      navigator.vibrate([300, 100, 300, 100, 300]);
    }
  },

  // Dispara todo: notificacion + sonido + vibracion
  alertar(nombre) {
    this.mostrarNotificacion(nombre);
    this.reproducirSonido();
    this.vibrar();
  },
};