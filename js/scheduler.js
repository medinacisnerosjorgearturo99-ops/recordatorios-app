/**
 * scheduler.js
 * Revisa cada cierto tiempo si algun recordatorio debe sonar AHORA.
 */

const Scheduler = {
  intervaloId: null,
  alCumplirseCallback: null,

  // Formatea una fecha a "YYYY-MM-DD HH:mm" para comparar minuto exacto
  formatearClaveMinuto(fecha) {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, "0");
    const d = String(fecha.getDate()).padStart(2, "0");
    const h = String(fecha.getHours()).padStart(2, "0");
    const min = String(fecha.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${d} ${h}:${min}`;
  },

  // Revisa si una hora "HH:mm" coincide con la hora actual
  horaCoincide(horaStr, fecha) {
    const [h, m] = horaStr.split(":").map(Number);
    return fecha.getHours() === h && fecha.getMinutes() === m;
  },

  // Decide si un recordatorio debe disparar en este instante
  debeDispararse(recordatorio, fecha) {
    const claveMinuto = this.formatearClaveMinuto(fecha);

    // Si ya disparo en este mismo minuto, no repetir
    if (recordatorio.ultimaVezDisparado === claveMinuto) return false;

    // Si esta en snooze y todavia no se cumple el tiempo, no disparar
    if (recordatorio.snoozeHasta && Date.now() < recordatorio.snoozeHasta) {
      return false;
    }

    // Si el snooze ya se cumplio, dispara sin importar la hora original
    if (recordatorio.snoozeHasta && Date.now() >= recordatorio.snoozeHasta) {
      return true;
    }

    if (recordatorio.tipo === "diario") {
      return (recordatorio.horas || []).some((h) =>
        this.horaCoincide(h, fecha)
      );
    }

    if (recordatorio.tipo === "semanal") {
      const diaActual = fecha.getDay(); // 0=domingo ... 6=sabado
      const diaCoincide = (recordatorio.dias || []).includes(diaActual);
      return diaCoincide && this.horaCoincide(recordatorio.hora, fecha);
    }

    return false;
  },

  // Revisa todos los recordatorios y dispara los que correspondan
  revisarTodos() {
    const fecha = new Date();
    const lista = Reminders.obtenerTodos();

    lista.forEach((r) => {
      if (this.debeDispararse(r, fecha)) {
        const claveMinuto = this.formatearClaveMinuto(fecha);
        Reminders.marcarDisparado(r.id, claveMinuto);
        if (this.alCumplirseCallback) {
          this.alCumplirseCallback(r);
        }
      }
    });
  },

  // Arranca la revision periodica (cada 20 segundos)
  iniciar(callback) {
    this.alCumplirseCallback = callback;
    if (this.intervaloId) clearInterval(this.intervaloId);
    this.intervaloId = setInterval(() => this.revisarTodos(), 20000);
    // Revision inmediata al iniciar tambien
    this.revisarTodos();
  },
};