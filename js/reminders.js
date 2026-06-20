/**
 * reminders.js
 * Maneja el guardado, lectura, edicion y borrado de recordatorios en localStorage.
 *
 * Estructura de un recordatorio:
 * {
 *   id: string,
 *   nombre: string,
 *   tipo: "diario" | "semanal",
 *
 *   // Si tipo === "diario":
 *   horas: ["15:00", "21:00"]   -> una hora por cada "vez al dia"
 *
 *   // Si tipo === "semanal":
 *   dias: [1, 3, 5]             -> 0=domingo, 1=lunes, ... 6=sabado
 *   hora: "07:00"
 *
 *   // Estado de snooze (se actualiza en tiempo de ejecucion):
 *   snoozeHasta: number | null  -> timestamp (ms) hasta el cual no debe volver a sonar
 *
 *   // Para no repetir la misma alerta en el mismo minuto:
 *   ultimaVezDisparado: string | null -> "YYYY-MM-DD HH:mm" de la ultima vez que sono
 * }
 */

const STORAGE_KEY = "recordatorios_v1";

const Reminders = {
  obtenerTodos() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.error("Error leyendo recordatorios:", e);
      return [];
    }
  },

  guardarTodos(lista) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
  },

  crear(datos) {
    const lista = this.obtenerTodos();
    const nuevo = {
      id: crypto.randomUUID(),
      nombre: datos.nombre,
      tipo: datos.tipo,
      horas: datos.horas || null,
      dias: datos.dias || null,
      hora: datos.hora || null,
      snoozeHasta: null,
      ultimaVezDisparado: null,
    };
    lista.push(nuevo);
    this.guardarTodos(lista);
    return nuevo;
  },

  actualizar(id, datos) {
    const lista = this.obtenerTodos();
    const idx = lista.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    lista[idx] = { ...lista[idx], ...datos };
    this.guardarTodos(lista);
    return lista[idx];
  },

  eliminar(id) {
    const lista = this.obtenerTodos().filter((r) => r.id !== id);
    this.guardarTodos(lista);
  },

  obtenerPorId(id) {
    return this.obtenerTodos().find((r) => r.id === id) || null;
  },

  ponerSnooze(id, minutos) {
    const hasta = Date.now() + minutos * 60 * 1000;
    return this.actualizar(id, { snoozeHasta: hasta });
  },

  marcarDisparado(id, claveMinuto) {
    return this.actualizar(id, {
      ultimaVezDisparado: claveMinuto,
      snoozeHasta: null,
    });
  },

  marcarHecho(id) {
    // "Ya lo hice": lo silenciamos hasta el proximo dia/ciclo,
    // marcando el disparo de este minuto como ya atendido.
    const r = this.obtenerPorId(id);
    if (!r) return null;
    const ahora = new Date();
    const claveMinuto = Scheduler.formatearClaveMinuto(ahora);
    return this.actualizar(id, {
      ultimaVezDisparado: claveMinuto,
      snoozeHasta: null,
    });
  },
};