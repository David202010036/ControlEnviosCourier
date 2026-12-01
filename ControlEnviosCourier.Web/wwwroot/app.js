"use strict";
const $ = (s) => document.querySelector(s);
const content = $("#content");
const store = { clientes: [], paquetes: [], estados: [], envios: [] };
let apiBase,
  route = "inicio",
  editing = null,
  deleting = null,
  busy = false;
const settings = {
  clientes: {
    title: "Clientes",
    one: "cliente",
    endpoint: "Clientes",
    subtitle: "Datos de contacto y paquetes de cada cliente.",
    columns: ["Cliente", "Cédula", "Teléfono", "Correo"],
    fields: [
      ["nombre", "Nombre", "text", 100],
      ["apellido", "Apellido", "text", 100],
      ["cedula", "Cédula", "text", 25],
      ["telefono", "Teléfono", "tel", 30],
      ["correo", "Correo", "email", 150],
      ["direccion", "Dirección", "text", 250],
    ],
  },
  paquetes: {
    title: "Paquetes",
    one: "paquete",
    endpoint: "Paquetes",
    subtitle: "Registra el contenido, el peso y el cliente responsable.",
    columns: ["Paquete", "Peso", "Cliente"],
    fields: [
      ["descripcion", "Descripción", "text", 250],
      ["peso", "Peso (kg)", "number"],
      ["clienteId", "Cliente", "select"],
    ],
  },
  estados: {
    title: "Estados",
    one: "estado",
    endpoint: "EstadosEnvio",
    subtitle: "Organiza las etapas de tus envíos.",
    columns: ["Estado", "Envíos asociados"],
    fields: [["nombre", "Nombre", "text", 50]],
  },
  envios: {
    title: "Envíos",
    one: "envío",
    endpoint: "Envios",
    subtitle: "Consulta el estado de cada entrega y su código de seguimiento.",
    columns: [
      "Seguimiento",
      "Paquete / Cliente",
      "Estado",
      "Tarifa",
      "Fecha de envío",
    ],
    fields: [
      ["paqueteId", "Paquete", "select"],
      ["estadoEnvioId", "Estado", "select"],
      ["tarifa", "Tarifa (RD$)", "number"],
      ["fechaEnvio", "Fecha de envío", "datetime-local"],
      ["fechaEntrega", "Fecha de entrega", "datetime-local"],
    ],
  },
};
const escapeHtml = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (v) =>
  new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" }).format(
    v,
  );
const date = (v) =>
  v
    ? new Intl.DateTimeFormat("es-DO", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(v))
    : "Pendiente";
const name = (c) => (c ? `${c.nombre} ${c.apellido}` : "Cliente no disponible");
const clientFor = (p) => store.clientes.find((c) => c.id === p?.clienteId);
const packageFor = (e) => store.paquetes.find((p) => p.id === e.paqueteId);
const stateFor = (e) =>
  store.estados.find((s) => s.id === e.estadoEnvioId)?.nombre ?? "Sin estado";
function badge(value) {
  return `<span class="badge ${value.toLowerCase() === "entregado" ? "delivered" : ""}">${escapeHtml(value)}</span>`;
}
function notify(message, error = false) {
  const box = $("#notice");
  box.hidden = false;
  box.className = error ? "error" : "";
  box.textContent = message;
}
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${apiBase}/api/${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new Error(
      "No se pudo conectar con el servicio. Comprueba que la API esté iniciada y vuelve a actualizar.",
    );
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("El servicio devolvió una respuesta inesperada.");
  }
  if (!response.ok || result.success === false)
    throw new Error(result.message || "No se pudo completar la operación.");
  return result.data;
}
async function load() {
  busy = true;
  $("#refresh").disabled = true;
  try {
    const values = await Promise.all(
      Object.values(settings).map((s) => request(s.endpoint)),
    );
    Object.keys(settings).forEach((k, i) => (store[k] = values[i]));
    $("#updated").textContent =
      `Última actualización: ${new Date().toLocaleTimeString("es-DO")}`;
    render();
    return true;
  } catch (e) {
    notify(e.message, true);
    return false;
  } finally {
    busy = false;
    $("#refresh").disabled = false;
  }
}
function rowsFor(kind, records) {
  return records
    .map((r) => {
      let cells;
      if (kind === "clientes")
        cells = [
          escapeHtml(name(r)),
          escapeHtml(r.cedula),
          escapeHtml(r.telefono),
          escapeHtml(r.correo),
        ];
      if (kind === "paquetes")
        cells = [
          escapeHtml(r.descripcion),
          `${escapeHtml(r.peso)} kg`,
          escapeHtml(name(clientFor(r))),
        ];
      if (kind === "estados")
        cells = [
          badge(r.nombre),
          store.envios.filter((e) => e.estadoEnvioId === r.id).length,
        ];
      if (kind === "envios") {
        const p = packageFor(r);
        cells = [
          `<button class="code-button" data-track="${escapeHtml(r.codigoSeguimiento)}" aria-label="Consultar seguimiento ${escapeHtml(r.codigoSeguimiento)}"><code>${escapeHtml(r.codigoSeguimiento)}</code></button>`,
          `${escapeHtml(p?.descripcion)}<br><small class="muted">${escapeHtml(name(clientFor(p)))}</small>`,
          badge(stateFor(r)),
          money(r.tarifa),
          date(r.fechaEnvio),
        ];
      }
      return `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}<td class="actions"><button data-edit="${r.id}" aria-label="Editar ${settings[kind].one} ${r.id}">Editar</button><button data-delete="${r.id}" aria-label="Eliminar ${settings[kind].one} ${r.id}">Eliminar</button></td></tr>`;
    })
    .join("");
}
function table(kind, records = store[kind], search = true) {
  const s = settings[kind];
  return `<div class="panel"><div class="panel-heading"><div><h2>${kind === "envios" && !search ? "Envíos recientes" : s.title}</h2><p>${records.length} registro${records.length === 1 ? "" : "s"}</p></div>${search ? `<input id="search" class="search" type="search" aria-label="Buscar en ${s.title.toLowerCase()}" placeholder="Buscar ${s.title.toLowerCase()}…">` : `<a href="#envios">Ver todos los envíos →</a>`}</div><div class="table-wrap"><table><thead><tr>${s.columns.map((c) => `<th scope="col">${c}</th>`).join("")}<th scope="col">Acciones</th></tr></thead><tbody id="rows">${rowsFor(kind, records)}</tbody></table></div><div id="empty" class="empty" ${records.length ? "hidden" : ""}><strong>No hay registros para mostrar</strong>${search ? "Agrega un registro o cambia la búsqueda." : "Registra tu primer envío para comenzar."}</div></div>`;
}
function render() {
  route = location.hash.slice(1).split("?")[0] || "inicio";
  if (!settings[route] && route !== "seguimiento") route = "inicio";
  document.querySelectorAll("nav a").forEach((a) => {
    const active = a.hash === `#${route}`;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("#create").hidden = route === "seguimiento";
  $("#title").textContent =
    settings[route]?.title ??
    (route === "seguimiento" ? "Seguimiento" : "Inicio");
  $("#section-label").textContent =
    route === "inicio"
      ? "VISTA GENERAL"
      : route === "seguimiento"
        ? "CONSULTA TU ENVÍO"
        : "OPERACIONES";
  $("#subtitle").textContent =
    settings[route]?.subtitle ??
    (route === "seguimiento"
      ? "Conoce el estado actual de un envío con su código."
      : "Clientes, paquetes y entregas en un solo lugar.");
  $("#create").textContent =
    route === "inicio" ? "Nuevo envío" : `Nuevo ${settings[route]?.one}`;
  if (route === "inicio") {
    const delivered = store.envios.filter(
      (e) => stateFor(e).toLowerCase() === "entregado",
    ).length;
    content.innerHTML = `<div class="stats">${[
      ["Clientes", store.clientes.length, "Contactos registrados"],
      ["Paquetes", store.paquetes.length, "Paquetes registrados"],
      ["En curso", store.envios.length - delivered, "Envíos por completar"],
      ["Entregados", delivered, "Entregas registradas"],
    ]
      .map(
        ([t, v, n]) =>
          `<div class="stat"><span>${t}</span><strong>${v}</strong><small>${n}</small></div>`,
      )
      .join(
        "",
      )}</div><div class="welcome"><div><h2>Encuentra cada entrega</h2><p>Consulta un envío por su código de seguimiento.</p></div><a href="#seguimiento">Consultar seguimiento →</a></div>${table("envios", [...store.envios].sort((a, b) => b.id - a.id).slice(0, 5), false)}`;
    bindTable("envios");
  } else if (route === "seguimiento") {
    renderTracking();
  } else {
    content.innerHTML = table(route);
    bindTable(route);
    $("#search").addEventListener("input", () => {
      const query = $("#search").value.toLocaleLowerCase("es").trim();
      const records = store[route].filter((r) =>
        JSON.stringify(r)
          .concat(
            route === "envios"
              ? name(clientFor(packageFor(r))) +
                  " " +
                  stateFor(r) +
                  " " +
                  packageFor(r)?.descripcion
              : route === "paquetes"
                ? name(clientFor(r))
                : "",
          )
          .toLocaleLowerCase("es")
          .includes(query),
      );
      $("#rows").innerHTML = rowsFor(route, records);
      $("#empty").hidden = records.length > 0;
      bindRowButtons(route);
    });
  }
}
function bindTable(kind) {
  bindRowButtons(kind);
}
function bindRowButtons(kind) {
  content
    .querySelectorAll("[data-edit]")
    .forEach(
      (b) => (b.onclick = () => openEditor(kind, Number(b.dataset.edit))),
    );
  content
    .querySelectorAll("[data-delete]")
    .forEach(
      (b) => (b.onclick = () => confirmDelete(kind, Number(b.dataset.delete))),
    );
  content.querySelectorAll("[data-track]").forEach(
    (b) =>
      (b.onclick = () => {
        location.hash = `seguimiento?codigo=${encodeURIComponent(b.dataset.track)}`;
      }),
  );
}
function localDate(value) {
  if (value) return value.slice(0, 16);
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function openEditor(kind, id = null) {
  if (busy) return;
  const s = settings[kind],
    record = store[kind].find((r) => r.id === id);
  if (kind === "paquetes" && !store.clientes.length) {
    notify("Primero registra un cliente para asociar el paquete.", true);
    return;
  }
  if (kind === "envios" && (!store.paquetes.length || !store.estados.length)) {
    notify("Primero registra un paquete y un estado de envío.", true);
    return;
  }
  editing = { kind, id };
  $("#dialog-title").textContent = `${id ? "Editar" : "Nuevo"} ${s.one}`;
  $("#fields").innerHTML = s.fields
    .map(([key, label, type, max]) => {
      const required = key !== "fechaEntrega";
      let input;
      if (type === "select") {
        let options =
          key === "clienteId"
            ? store.clientes
            : key === "estadoEnvioId"
              ? store.estados
              : store.paquetes.filter(
                  (p) =>
                    p.id === record?.paqueteId ||
                    !store.envios.some((e) => e.paqueteId === p.id),
                );
        const text = (o) =>
          key === "clienteId"
            ? name(o)
            : key === "estadoEnvioId"
              ? o.nombre
              : `${o.descripcion} · ${name(clientFor(o))}`;
        input = `<select id="field-${key}" name="${key}" required><option value="">Selecciona una opción</option>${options.map((o) => `<option value="${o.id}" ${record?.[key] === o.id ? "selected" : ""}>${escapeHtml(text(o))}</option>`).join("")}</select>`;
      } else {
        const value =
          type === "datetime-local"
            ? record?.[key]
              ? localDate(record[key])
              : key === "fechaEnvio"
                ? localDate()
                : ""
            : (record?.[key] ?? "");
        input = `<input id="field-${key}" name="${key}" type="${type}" value="${escapeHtml(value)}" ${required ? "required" : ""} ${max ? `maxlength="${max}"` : ""} ${type === "number" ? `step="0.01" min="${key === "peso" ? "0.01" : "0"}" max="${key === "peso" ? "99999999.99" : "99999999.99"}"` : ""}>`;
      }
      return `<label ${key === "direccion" || key === "descripcion" ? 'class="full"' : ""}>${label}${required ? " *" : ""}${input}</label>`;
    })
    .join("");
  if (kind === "envios") {
    $("#fields").insertAdjacentHTML(
      "beforeend",
      '<div class="quote full"><label>Recargo (RD$)<input id="recargo" type="number" min="0" max="1000000" step="0.01" value="0"></label><button type="button" id="quote" class="secondary">Calcular tarifa</button><p class="full">Base RD$100 + RD$75 por kg + recargo.</p></div>',
    );
    $("#quote").onclick = quote;
    $("#field-estadoEnvioId").onchange = deliveryRequired;
    deliveryRequired();
  }
  $("#form-error").hidden = true;
  $("#save").disabled = false;
  $("#editor").showModal();
}
function deliveryRequired() {
  const selected = store.estados.find(
    (e) => e.id === Number($("#field-estadoEnvioId").value),
  );
  $("#field-fechaEntrega").required =
    selected?.nombre.toLowerCase().trim() === "entregado";
}
async function quote() {
  const p = store.paquetes.find(
    (p) => p.id === Number($("#field-paqueteId").value),
  );
  if (!p) {
    showFormError("Selecciona un paquete para calcular la tarifa.");
    return;
  }
  const recargo = $("#recargo");
  if (!recargo.reportValidity()) return;
  $("#quote").disabled = true;
  try {
    $("#field-tarifa").value = await request(
      `Envios/cotizacion?peso=${p.peso}&recargo=${Number(recargo.value)}`,
    );
    $("#form-error").hidden = true;
  } catch (e) {
    showFormError(e.message);
  } finally {
    $("#quote").disabled = false;
  }
}
function showFormError(message) {
  $("#form-error").hidden = false;
  $("#form-error").textContent = message;
}
$("#edit-form").onsubmit = async (event) => {
  event.preventDefault();
  if (!editing) return;
  const { kind, id } = editing,
    s = settings[kind],
    payload = {};
  for (const [key, , type] of s.fields) {
    let value = $(`#field-${key}`).value.trim();
    payload[key] =
      type === "number" || type === "select"
        ? Number(value)
        : type === "datetime-local"
          ? value
            ? `${value}:00`
            : null
          : value;
  }
  $("#save").disabled = true;
  try {
    await request(`${s.endpoint}${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    $("#editor").close();
    notify(
      `${s.one[0].toUpperCase() + s.one.slice(1)} ${id ? "actualizado" : "registrado"} correctamente.`,
    );
    await load();
  } catch (e) {
    showFormError(e.message);
  } finally {
    $("#save").disabled = false;
  }
};
function confirmDelete(kind, id) {
  deleting = { kind, id };
  $("#delete-text").textContent =
    `¿Deseas eliminar este ${settings[kind].one}? Esta acción no se puede deshacer.`;
  $("#delete-error").hidden = true;
  $("#confirm-delete").disabled = false;
  $("#confirmation").showModal();
}
$("#confirm-delete").onclick = async () => {
  if (!deleting) return;
  const { kind, id } = deleting;
  $("#confirm-delete").disabled = true;
  try {
    await request(`${settings[kind].endpoint}/${id}`, { method: "DELETE" });
    $("#confirmation").close();
    notify("Registro eliminado correctamente.");
    await load();
  } catch (e) {
    $("#delete-error").hidden = false;
    $("#delete-error").textContent = e.message;
  } finally {
    $("#confirm-delete").disabled = false;
  }
};
function renderTracking() {
  const code =
    new URLSearchParams(location.hash.split("?")[1] || "").get("codigo") || "";
  content.innerHTML = `<div class="panel tracking"><h2>Consulta por código</h2><p class="muted">El código se genera al registrar el envío.</p><form id="track-form"><label>Código de seguimiento<input id="tracking-code" maxlength="100" required value="${escapeHtml(code)}" placeholder="Escribe el código del envío"></label><button id="track-button">Consultar</button></form><div id="track-result" aria-live="polite"></div></div>`;
  $("#track-form").onsubmit = async (e) => {
    e.preventDefault();
    await track();
  };
  if (code) track();
}
async function track() {
  const code = $("#tracking-code").value.trim();
  if (!code) return;
  const button = $("#track-button"),
    result = $("#track-result");
  button.disabled = true;
  result.textContent = "Consultando…";
  try {
    const data = await request(
      `Envios/seguimiento/${encodeURIComponent(code)}`,
    );
    result.innerHTML = `<div class="tracking-result"><h2>Estado actual: ${badge(data.estado)}</h2><dl class="details">${[
      ["Código", data.codigoSeguimiento],
      ["Cliente", data.cliente],
      ["Paquete", data.paquete],
      ["Fecha de envío", date(data.fechaEnvio)],
      ["Fecha de entrega", date(data.fechaEntrega)],
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`)
      .join("")}</dl></div>`;
  } catch (e) {
    result.innerHTML = `<p class="error" role="alert">${escapeHtml(e.message)}</p>`;
  } finally {
    button.disabled = false;
  }
}
$("#close-editor").onclick = $("#cancel").onclick = () => $("#editor").close();
$("#cancel-delete").onclick = () => $("#confirmation").close();
$("#create").onclick = () => openEditor(route === "inicio" ? "envios" : route);
$("#refresh").onclick = () => {
  $("#notice").hidden = true;
  load();
};
window.addEventListener("hashchange", () => {
  $("#notice").hidden = true;
  render();
});
(async () => {
  try {
    const response = await fetch("config.json");
    if (!response.ok) throw new Error("No se pudo cargar la configuración.");
    const config = await response.json();
    apiBase = location.protocol === "https:" ? config.apiHttps : config.apiHttp;
    render();
    await load();
  } catch (e) {
    notify(e.message, true);
  }
})();
