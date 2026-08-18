const STORAGE_KEY = "sorteo_torneo_v1";

let participantes = cargarParticipantes();

const form = document.getElementById("registroForm");
const listaUI = document.getElementById("listaParticipantes");
const contadorUI = document.getElementById("contador");
const btnSorteo = document.getElementById("btnSorteo");
const ctaBar = document.getElementById("ctaBar");
const btnLimpiar = document.getElementById("btnLimpiar");
const btnCompartir = document.getElementById("btnCompartir");
const resultadosPanel = document.getElementById("resultadosPanel");
const listaEnfrentamientos = document.getElementById("listaEnfrentamientos");
const listaSinEmparejar = document.getElementById("listaSinEmparejar");

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const p = {
    id: crypto.randomUUID(),
    nombre: document.getElementById("nombre").value.trim(),
    peso: parseFloat(document.getElementById("peso").value),
    registro: document.getElementById("registro").value.trim(),
    equipo: document.getElementById("equipo").value.trim().toUpperCase(),
  };

  if (!p.nombre || Number.isNaN(p.peso) || !p.registro || !p.equipo) return;

  participantes.push(p);
  guardarParticipantes();
  actualizarListaUI();
  ocultarResultados();
  form.reset();
  document.getElementById("nombre").focus();
});

btnSorteo.addEventListener("click", generarSorteo);
btnLimpiar.addEventListener("click", vaciarLista);
btnCompartir.addEventListener("click", compartirSorteo);

listaUI.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-borrar]");
  if (!btn) return;
  const id = btn.getAttribute("data-borrar");
  participantes = participantes.filter((p) => p.id !== id);
  guardarParticipantes();
  actualizarListaUI();
  ocultarResultados();
});

function cargarParticipantes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function guardarParticipantes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(participantes));
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function escaparAttr(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function actualizarListaUI() {
  contadorUI.textContent = String(participantes.length);
  btnLimpiar.hidden = participantes.length === 0;
  ctaBar.hidden = participantes.length < 2;

  if (participantes.length === 0) {
    listaUI.innerHTML = '<p class="muted">No hay participantes registrados aún.</p>';
    return;
  }

  listaUI.innerHTML = participantes
    .map(
      (p) => `
      <div class="list-item">
        <div class="meta">
          <strong>${escaparHtml(p.nombre)}</strong>
          <span>${escaparHtml(p.equipo)} · ${p.peso} kg · Reg. ${escaparHtml(p.registro)}</span>
        </div>
        <button type="button" class="btn-borrar" data-borrar="${p.id}" aria-label="Quitar a ${escaparAttr(p.nombre)}">×</button>
      </div>
    `
    )
    .join("");
}

function vaciarLista() {
  if (!confirm("¿Vaciar la lista de participantes?")) return;
  participantes = [];
  guardarParticipantes();
  actualizarListaUI();
  ocultarResultados();
}

function ocultarResultados() {
  resultadosPanel.hidden = true;
  listaEnfrentamientos.innerHTML = "";
  listaSinEmparejar.innerHTML = "";
  ultimoSorteoTexto = "";
}

let ultimoSorteoTexto = "";

function generarSorteo() {
  let pool = [...participantes];
  pool.sort((a, b) => a.peso - b.peso);

  const enfrentamientos = [];
  const sinEmparejar = [];

  while (pool.length > 0) {
    const actual = pool.shift();
    let mejorMatchIndex = -1;
    let minimaDiferencia = Infinity;

    for (let i = 0; i < pool.length; i++) {
      const rivalPotencial = pool[i];
      if (actual.equipo !== rivalPotencial.equipo) {
        const diferencia = Math.abs(actual.peso - rivalPotencial.peso);
        if (diferencia < minimaDiferencia) {
          minimaDiferencia = diferencia;
          mejorMatchIndex = i;
        }
      }
    }

    if (mejorMatchIndex !== -1) {
      const rival = pool.splice(mejorMatchIndex, 1)[0];
      enfrentamientos.push({ p1: actual, p2: rival, dif: minimaDiferencia });
    } else {
      sinEmparejar.push(actual);
    }
  }

  mostrarResultados(enfrentamientos, sinEmparejar);
}

function mostrarResultados(enfrentamientos, sinEmparejar) {
  resultadosPanel.hidden = false;
  listaEnfrentamientos.innerHTML = "";
  listaSinEmparejar.innerHTML = "";

  if (enfrentamientos.length === 0) {
    listaEnfrentamientos.innerHTML = "<p class=\"muted\">No se pudieron generar enfrentamientos válidos.</p>";
  } else {
    listaEnfrentamientos.innerHTML = enfrentamientos
      .map(
        (match) => `
        <div class="match-card">
          <div class="fighters">
            <div class="fighter">
              <div class="fighter-name">${escaparHtml(match.p1.nombre)}</div>
              <div class="fighter-weight">${match.p1.peso} kg</div>
            </div>
            <div class="vs">VS</div>
            <div class="fighter">
              <div class="fighter-name">${escaparHtml(match.p2.nombre)}</div>
              <div class="fighter-weight">${match.p2.peso} kg</div>
            </div>
          </div>
          <div class="match-meta">
            ${escaparHtml(match.p1.equipo)} vs ${escaparHtml(match.p2.equipo)} · Dif. ${match.dif.toFixed(1)} kg
          </div>
        </div>
      `
      )
      .join("");
  }

  if (sinEmparejar.length === 0) {
    listaSinEmparejar.innerHTML = '<p class="muted">Todos los competidores fueron emparejados.</p>';
  } else {
    listaSinEmparejar.innerHTML = sinEmparejar
      .map(
        (p) => `
        <div class="list-item unmatched">
          <div class="meta">
            <strong>${escaparHtml(p.nombre)}</strong>
            <span>${escaparHtml(p.equipo)} · ${p.peso} kg · Reg. ${escaparHtml(p.registro)}</span>
          </div>
        </div>
      `
      )
      .join("");
  }

  ultimoSorteoTexto = textoSorteo(enfrentamientos, sinEmparejar);
  resultadosPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function textoSorteo(enfrentamientos, sinEmparejar) {
  const lineas = ["Sorteo de Torneo", ""];

  if (enfrentamientos.length === 0) {
    lineas.push("Sin enfrentamientos válidos.");
  } else {
    lineas.push("Enfrentamientos:");
    enfrentamientos.forEach((match, i) => {
      lineas.push(
        `${i + 1}. ${match.p1.nombre} (${match.p1.peso} kg, ${match.p1.equipo}) vs ${match.p2.nombre} (${match.p2.peso} kg, ${match.p2.equipo}) · Dif. ${match.dif.toFixed(1)} kg`
      );
    });
  }

  if (sinEmparejar.length > 0) {
    lineas.push("");
    lineas.push("Sin emparejar:");
    sinEmparejar.forEach((p) => {
      lineas.push(`- ${p.nombre} (${p.peso} kg, ${p.equipo})`);
    });
  }

  return lineas.join("\n");
}

async function compartirSorteo() {
  if (!ultimoSorteoTexto) return;

  if (navigator.share) {
    try {
      await navigator.share({ title: "Sorteo de Torneo", text: ultimoSorteoTexto });
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
  }

  try {
    await navigator.clipboard.writeText(ultimoSorteoTexto);
    alert("Sorteo copiado al portapapeles.");
  } catch (e) {
    alert(ultimoSorteoTexto);
  }
}

actualizarListaUI();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js").catch(() => {});
}
