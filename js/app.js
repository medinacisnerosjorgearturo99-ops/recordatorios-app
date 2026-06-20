/**
 * app.js
 * Conecta la interfaz (botones, formularios, lista) con la logica de datos.
 */

// ---------- Estado en memoria ----------
let idEditando = null; // si no es null, el modal esta editando ese recordatorio
let tipoSeleccionado = "diario";
let diasSeleccionados = [];
let idRecordatorioEnAlerta = null;

// ---------- Referencias a elementos ----------
const elReloj = document.getElementById("reloj");
const elListaRecordatorios = document.getElementById("lista-recordatorios");
const elListaVacia = document.getElementById("lista-vacia");
const elAvisoPermiso = document.getElementById("aviso-permiso");

const elModalForm = document.getElementById("modal-form");
const elModalTitulo = document.getElementById("modal-titulo");
const elInputNombre = document.getElementById("input-nombre");
const elInputVecesDia = document.getElementById("input-veces-dia");
const elHorasDiarioContenedor = document.getElementById("horas-diario-contenedor");
const elConfigDiario = document.getElementById("config-diario");
const elConfigSemanal = document.getElementById("config-semanal");
const elInputHoraSemanalH = document.getElementById("input-hora-semanal-h");
const elInputHoraSemanalM = document.getElementById("input-hora-semanal-m");

const elModalAlerta = document.getElementById("modal-alerta");
const elAlertaNombre = document.getElementById("alerta-nombre");
const elSnoozeOpciones = document.getElementById("snooze-opciones");

const NOMBRES_DIAS_CORTO = ["D", "L", "M", "M", "J", "V", "S"];

// ---------- Helpers de hora en formato 24h (selects manuales) ----------
function llenarSelectHoras(select) {
  select.innerHTML = "";
  for (let h = 0; h < 24; h++) {
    const valor = String(h).padStart(2, "0");
    const opt = document.createElement("option");
    opt.value = valor;
    opt.textContent = valor;
    select.appendChild(opt);
  }
}

function llenarSelectMinutos(select) {
  select.innerHTML = "";
  for (let m = 0; m < 60; m += 5) {
    const valor = String(m).padStart(2, "0");
    const opt = document.createElement("option");
    opt.value = valor;
    opt.textContent = valor;
    select.appendChild(opt);
  }
}

function leerHoraDeSelects(selectH, selectM) {
  return `${selectH.value}:${selectM.value}`;
}

function escribirHoraEnSelects(selectH, selectM, horaStr) {
  const [h, m] = horaStr.split(":");
  // Si el minuto no es multiplo de 5 (por datos viejos), lo ajustamos al mas cercano
  const minutoRedondeado = String(Math.round(Number(m) / 5) * 5).padStart(2, "0");
  selectH.value = h;
  selectM.value = minutoRedondeado === "60" ? "00" : minutoRedondeado;
}

llenarSelectHoras(elInputHoraSemanalH);
llenarSelectMinutos(elInputHoraSemanalM);

// ---------- Reloj ----------
function actualizarReloj() {
  const ahora = new Date();
  const h = String(ahora.getHours()).padStart(2, "0");
  const m = String(ahora.getMinutes()).padStart(2, "0");
  elReloj.textContent = `${h}:${m}`;
}
setInterval(actualizarReloj, 1000);
actualizarReloj();

// ---------- Permiso de notificaciones ----------
function revisarPermiso() {
  if (Notifications.necesitaPedirPermiso()) {
    elAvisoPermiso.classList.remove("hidden");
  } else {
    elAvisoPermiso.classList.add("hidden");
  }
}

document.getElementById("btn-pedir-permiso").addEventListener("click", async () => {
  await Notifications.pedirPermiso();
  revisarPermiso();
});

// ---------- Render de la lista ----------
function describirRecordatorio(r) {
  if (r.tipo === "diario") {
    const horas = (r.horas || []).join(", ");
    const veces = r.horas.length;
    const etiqueta = veces === 1 ? "Diario" : `Diario · ${veces}x`;
    return `${etiqueta} · ${horas}`;
  } else {
    const dias = (r.dias || [])
      .slice()
      .sort((a, b) => a - b)
      .map((d) => NOMBRES_DIAS_CORTO[d])
      .join(" ");
    return `${dias} · ${r.hora}`;
  }
}

function renderLista() {
  const lista = Reminders.obtenerTodos();
  elListaRecordatorios.innerHTML = "";

  if (lista.length === 0) {
    elListaVacia.classList.remove("hidden");
    return;
  }
  elListaVacia.classList.add("hidden");

  lista.forEach((r) => {
    const li = document.createElement("li");
    li.className = "recordatorio-card";
    li.innerHTML = `
      <div class="recordatorio-info">
        <div class="recordatorio-nombre">${escaparHtml(r.nombre)}</div>
        <div class="recordatorio-detalle">${describirRecordatorio(r)}</div>
      </div>
      <div class="recordatorio-acciones">
        <button class="icon-btn btn-editar" data-id="${r.id}">✏️</button>
        <button class="icon-btn btn-borrar" data-id="${r.id}">🗑️</button>
      </div>
    `;
    elListaRecordatorios.appendChild(li);
  });

  document.querySelectorAll(".btn-editar").forEach((btn) => {
    btn.addEventListener("click", () => abrirModalEdicion(btn.dataset.id));
  });
  document.querySelectorAll(".btn-borrar").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (confirm("¿Borrar este recordatorio?")) {
        Reminders.eliminar(btn.dataset.id);
        renderLista();
      }
    });
  });
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// ---------- Modal: crear/editar ----------
function generarInputsHorasDiario(cantidad, horasExistentes = []) {
  elHorasDiarioContenedor.innerHTML = "";
  for (let i = 0; i < cantidad; i++) {
    const valor = horasExistentes[i] || "09:00";
    const div = document.createElement("div");
    div.className = "hora-item";
    div.innerHTML = `
      <label>Hora ${i + 1}</label>
      <div class="hora-select-grupo">
        <select class="select-hora input-hora-diario-h"></select>
        <span class="hora-separador">:</span>
        <select class="select-hora input-hora-diario-m"></select>
      </div>
    `;
    elHorasDiarioContenedor.appendChild(div);

    const selectH = div.querySelector(".input-hora-diario-h");
    const selectM = div.querySelector(".input-hora-diario-m");
    llenarSelectHoras(selectH);
    llenarSelectMinutos(selectM);
    escribirHoraEnSelects(selectH, selectM, valor);
  }
}

elInputVecesDia.addEventListener("change", () => {
  generarInputsHorasDiario(Number(elInputVecesDia.value));
});

document.querySelectorAll(".tipo-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    tipoSeleccionado = btn.dataset.tipo;
    document.querySelectorAll(".tipo-btn").forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");

    if (tipoSeleccionado === "diario") {
      elConfigDiario.classList.remove("hidden");
      elConfigSemanal.classList.add("hidden");
    } else {
      elConfigDiario.classList.add("hidden");
      elConfigSemanal.classList.remove("hidden");
    }
  });
});

document.querySelectorAll(".dia-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const dia = Number(btn.dataset.dia);
    btn.classList.toggle("activo");
    if (diasSeleccionados.includes(dia)) {
      diasSeleccionados = diasSeleccionados.filter((d) => d !== dia);
    } else {
      diasSeleccionados.push(dia);
    }
  });
});

function resetearModal() {
  idEditando = null;
  elInputNombre.value = "";
  tipoSeleccionado = "diario";
  diasSeleccionados = [];
  elInputVecesDia.value = "1";
  escribirHoraEnSelects(elInputHoraSemanalH, elInputHoraSemanalM, "09:00");

  document.querySelectorAll(".tipo-btn").forEach((b) => b.classList.remove("activo"));
  document.querySelector('.tipo-btn[data-tipo="diario"]').classList.add("activo");
  elConfigDiario.classList.remove("hidden");
  elConfigSemanal.classList.add("hidden");

  document.querySelectorAll(".dia-btn").forEach((b) => b.classList.remove("activo"));

  generarInputsHorasDiario(1);
  elModalTitulo.textContent = "Nuevo recordatorio";
}

function abrirModalNuevo() {
  resetearModal();
  elModalForm.classList.remove("hidden");
}

function abrirModalEdicion(id) {
  const r = Reminders.obtenerPorId(id);
  if (!r) return;
  resetearModal();

  idEditando = id;
  elModalTitulo.textContent = "Editar recordatorio";
  elInputNombre.value = r.nombre;

  if (r.tipo === "diario") {
    tipoSeleccionado = "diario";
    document.querySelectorAll(".tipo-btn").forEach((b) => b.classList.remove("activo"));
    document.querySelector('.tipo-btn[data-tipo="diario"]').classList.add("activo");
    elConfigDiario.classList.remove("hidden");
    elConfigSemanal.classList.add("hidden");

    elInputVecesDia.value = String(r.horas.length);
    generarInputsHorasDiario(r.horas.length, r.horas);
  } else {
    tipoSeleccionado = "semanal";
    document.querySelectorAll(".tipo-btn").forEach((b) => b.classList.remove("activo"));
    document.querySelector('.tipo-btn[data-tipo="semanal"]').classList.add("activo");
    elConfigDiario.classList.add("hidden");
    elConfigSemanal.classList.remove("hidden");

    diasSeleccionados = [...r.dias];
    document.querySelectorAll(".dia-btn").forEach((b) => {
      if (diasSeleccionados.includes(Number(b.dataset.dia))) {
        b.classList.add("activo");
      }
    });
    escribirHoraEnSelects(elInputHoraSemanalH, elInputHoraSemanalM, r.hora);
  }

  elModalForm.classList.remove("hidden");
}

function cerrarModalForm() {
  elModalForm.classList.add("hidden");
}

document.getElementById("btn-nuevo").addEventListener("click", abrirModalNuevo);
document.getElementById("btn-cancelar").addEventListener("click", cerrarModalForm);

document.getElementById("btn-guardar").addEventListener("click", () => {
  const nombre = elInputNombre.value.trim();
  if (!nombre) {
    alert("Ponle un nombre al recordatorio.");
    return;
  }

  let datos = { nombre, tipo: tipoSeleccionado };

  if (tipoSeleccionado === "diario") {
    const gruposHora = document.querySelectorAll("#horas-diario-contenedor .hora-item");
    const horas = Array.from(gruposHora).map((grupo) => {
      const selectH = grupo.querySelector(".input-hora-diario-h");
      const selectM = grupo.querySelector(".input-hora-diario-m");
      return leerHoraDeSelects(selectH, selectM);
    });
    datos.horas = horas;
    datos.dias = null;
    datos.hora = null;
  } else {
    if (diasSeleccionados.length === 0) {
      alert("Selecciona al menos un día.");
      return;
    }
    datos.dias = [...diasSeleccionados];
    datos.hora = leerHoraDeSelects(elInputHoraSemanalH, elInputHoraSemanalM);
    datos.horas = null;
  }

  if (idEditando) {
    Reminders.actualizar(idEditando, datos);
  } else {
    Reminders.crear(datos);
  }

  cerrarModalForm();
  renderLista();
});

// ---------- Modal: alerta de recordatorio ----------
function mostrarAlerta(recordatorio) {
  idRecordatorioEnAlerta = recordatorio.id;
  elAlertaNombre.textContent = recordatorio.nombre;
  elSnoozeOpciones.classList.add("hidden");
  elModalAlerta.classList.remove("hidden");
  Notifications.alertar(recordatorio.nombre);
}

document.getElementById("btn-ya-lo-hice").addEventListener("click", () => {
  if (idRecordatorioEnAlerta) {
    Reminders.marcarHecho(idRecordatorioEnAlerta);
  }
  elModalAlerta.classList.add("hidden");
  idRecordatorioEnAlerta = null;
});

document.getElementById("btn-no-puedo").addEventListener("click", () => {
  elSnoozeOpciones.classList.remove("hidden");
});

document.querySelectorAll(".snooze-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const minutos = Number(btn.dataset.min);
    if (idRecordatorioEnAlerta) {
      Reminders.ponerSnooze(idRecordatorioEnAlerta, minutos);
    }
    elModalAlerta.classList.add("hidden");
    elSnoozeOpciones.classList.add("hidden");
    idRecordatorioEnAlerta = null;
  });
});

// ---------- Inicio ----------
function iniciar() {
  revisarPermiso();
  renderLista();
  generarInputsHorasDiario(1);

  Scheduler.iniciar((recordatorio) => {
    mostrarAlerta(recordatorio);
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch((e) => {
      console.error("Error registrando service worker:", e);
    });
  }
}

iniciar();