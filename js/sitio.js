// Web pública de La Toledana: menú del móvil, letra grande, filtro de talleres y animaciones al bajar.
// Sin dependencias, sin cookies: la preferencia de letra se guarda solo en este navegador (localStorage).
(() => {
  const raiz = document.documentElement;
  raiz.classList.add("js");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- Menú del móvil ---
  const menu = document.getElementById("menu");
  const botonMenu = document.getElementById("boton-menu");
  const cerrarMenu = () => { menu.classList.remove("abierto"); botonMenu.setAttribute("aria-expanded", "false"); botonMenu.querySelector("use").setAttribute("href", "#i-menu"); botonMenu.querySelector("span").textContent = "Menú"; };
  botonMenu.addEventListener("click", () => {
    const abrir = !menu.classList.contains("abierto");
    menu.classList.toggle("abierto", abrir);
    botonMenu.setAttribute("aria-expanded", String(abrir));
    botonMenu.querySelector("use").setAttribute("href", abrir ? "#i-cerrar" : "#i-menu");
    botonMenu.querySelector("span").textContent = abrir ? "Cerrar" : "Menú";
  });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) cerrarMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("abierto")) { cerrarMenu(); botonMenu.focus(); } });

  // --- Letra grande ---
  const botonLetra = document.getElementById("boton-letra");
  const pintarLetra = () => botonLetra.setAttribute("aria-pressed", String(raiz.classList.contains("letra-grande")));
  pintarLetra();
  botonLetra.addEventListener("click", () => {
    const grande = raiz.classList.toggle("letra-grande");
    try { grande ? localStorage.setItem("letra", "grande") : localStorage.removeItem("letra"); } catch (e) { /* modo privado */ }
    pintarLetra();
  });

  // --- Sombra en la cabecera al bajar y sección actual en el menú ---
  const cabecera = document.getElementById("cabecera");
  const alBajar = () => cabecera.classList.toggle("con-sombra", scrollY > 8);
  addEventListener("scroll", alBajar, { passive: true });
  alBajar();
  const enlaces = [...menu.querySelectorAll("a")];
  const secciones = enlaces.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const vigia = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) enlaces.forEach((a) => a.classList.toggle("actual", a.getAttribute("href") === "#" + e.target.id));
    }, { rootMargin: "-45% 0px -50% 0px" });
    secciones.forEach((s) => vigia.observe(s));
  }

  // --- Filtro de talleres ---
  const filtros = [...document.querySelectorAll(".filtro")];
  const talleres = [...document.querySelectorAll(".taller")];
  const resumen = document.getElementById("filtro-resumen");
  const nombres = { moverse: "para moverse", bailar: "de baile", sentirse: "para sentirse bien", memoria: "de memoria", manos: "con las manos", aprender: "para aprender", ninos: "para niños" };
  // Para no tener que bajar tanto: de entrada se ven 6 y el resto, con un botón (o eligiendo un tipo).
  const DE_ENTRADA = 6;
  const verMas = document.getElementById("ver-mas-talleres");
  let todosAbiertos = false;
  const recortar = () => {
    const activo = document.querySelector(".filtro.activo").dataset.filtro;
    if (activo !== "todos") { verMas.hidden = true; return; }
    talleres.forEach((t, i) => { t.hidden = !todosAbiertos && i >= DE_ENTRADA; });
    verMas.hidden = false;
    verMas.textContent = todosAbiertos ? "Ver menos" : `Ver los ${talleres.length} talleres`;
    verMas.setAttribute("aria-expanded", String(todosAbiertos));
    resumen.textContent = todosAbiertos ? `Mostrando los ${talleres.length} talleres.` : `Mostrando ${DE_ENTRADA} de ${talleres.length} talleres.`;
  };
  verMas.addEventListener("click", () => {
    todosAbiertos = !todosAbiertos;
    recortar();
    if (!todosAbiertos) document.getElementById("talleres").scrollIntoView();
  });
  filtros.forEach((b) => b.addEventListener("click", () => {
    const tipo = b.dataset.filtro;
    filtros.forEach((x) => { const si = x === b; x.classList.toggle("activo", si); x.setAttribute("aria-pressed", String(si)); });
    let n = 0;
    for (const t of talleres) {
      const ver = tipo === "todos" || t.dataset.tipo === tipo;
      t.hidden = !ver;
      t.classList.remove("entra");
      if (ver && !quieto) { t.style.setProperty("--n", n); void t.offsetWidth; t.classList.add("entra"); }
      if (ver) n++;
    }
    resumen.textContent = tipo === "todos" ? `Mostrando los ${n} talleres.` : `${n} ${n === 1 ? "taller" : "talleres"} ${nombres[tipo]}.`;
    recortar();
  }));
  recortar();
  // Han llegado los talleres de la app (más abajo): se vuelven a contar y se deja puesto el filtro que hubiera.
  document.addEventListener("talleres-de-la-app", () => {
    talleres.splice(0, talleres.length, ...document.querySelectorAll(".taller"));
    document.querySelector(".filtro.activo").click();
  });

  // --- Titular palabra a palabra (cada palabra en su <span>, sin romper los espacios duros) ---
  const titular = document.querySelector(".titular-animado");
  if (titular) {
    let i = 0;
    const partir = (nodo) => {
      for (const hijo of [...nodo.childNodes]) {
        if (hijo.nodeType === 3) {
          const trozos = hijo.textContent.split(/( +)/);
          const frag = document.createDocumentFragment();
          for (const t of trozos) {
            if (!t) continue;
            if (/^ +$/.test(t)) { frag.append(t); continue; }
            const sp = document.createElement("span");
            sp.className = "palabra"; sp.style.setProperty("--i", i++); sp.textContent = t;
            frag.append(sp);
          }
          hijo.replaceWith(frag);
        } else if (hijo.nodeType === 1) partir(hijo);
      }
    };
    titular.setAttribute("aria-label", titular.textContent.replace(/\s+/g, " ").trim());
    partir(titular);
    titular.querySelectorAll(".palabra").forEach((p) => p.setAttribute("aria-hidden", "true"));
  }

  // --- Al bajar: portada en capas, barra de progreso con la cigüeña y línea de los pasos ---
  const portada = document.querySelector(".portada");
  const pasos = document.querySelector(".pasos");
  let pendiente = false;
  const pintarScroll = () => {
    pendiente = false;
    const y = scrollY, alto = document.documentElement.scrollHeight - innerHeight;
    raiz.style.setProperty("--progreso", alto > 0 ? Math.min(1, y / alto).toFixed(4) : 0);
    raiz.style.setProperty("--ave-visible", y > 60 ? 1 : 0);
    if (quieto) return;
    if (y < portada.offsetHeight + 100) portada.style.setProperty("--s", y.toFixed(1));
    if (pasos) {
      const r = pasos.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .2)));
      pasos.style.setProperty("--linea", p.toFixed(3));
    }
  };
  addEventListener("scroll", () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintarScroll); } }, { passive: true });
  addEventListener("resize", pintarScroll);
  pintarScroll();

  // --- Tarjetas: inclinación 3D y brillo que sigue al ratón (solo con ratón; en el móvil se hunden al tocar) ---
  if (!quieto && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    for (const t of talleres) {
      t.addEventListener("pointermove", (e) => {
        const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        t.style.setProperty("--ry", ((x - .5) * 10).toFixed(2) + "deg");
        t.style.setProperty("--rx", ((.5 - y) * 8).toFixed(2) + "deg");
        t.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        t.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      t.addEventListener("pointerleave", () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); });
    }
  }

  // --- La cigüeña cruza la sección de visitas al llegar a ella (una vez) ---
  const visitas = document.querySelector(".seccion-visitas");
  if (visitas && "IntersectionObserver" in window && !quieto) {
    const vigiaVisitas = new IntersectionObserver(([e]) => { if (e.isIntersecting) { visitas.classList.add("volando"); vigiaVisitas.disconnect(); } }, { threshold: .35 });
    vigiaVisitas.observe(visitas);
  }

  // --- Aparecer al bajar (en cascada dentro de cada bloque) y cifras que cuentan ---
  // Las tarjetas de taller y los pasos también aparecen, en cascada por filas.
  talleres.forEach((t) => t.classList.add("aparece"));
  document.querySelectorAll(".paso, .carnet").forEach((el) => el.classList.add("aparece"));
  const contar = (el) => {
    const fin = Number(el.dataset.cuenta);
    if (quieto || !fin) return;
    const t0 = performance.now(), dura = 1100;
    const paso = (t) => { const p = Math.min(1, (t - t0) / dura); el.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3))).toLocaleString("es-ES"); if (p < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  const aparecen = [...document.querySelectorAll(".aparece")];
  const grupos = new Map();
  aparecen.forEach((el) => { const padre = el.parentElement; const n = grupos.get(padre) || 0; el.style.setProperty("--n", padre.id === "lista-talleres" ? n % 3 : n); grupos.set(padre, n + 1); });
  if (!("IntersectionObserver" in window) || quieto) { aparecen.forEach((el) => el.classList.add("visto")); return; }
  const vigiaAparece = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("visto");
      e.target.querySelectorAll("[data-cuenta]").forEach(contar);
      vigiaAparece.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
  aparecen.forEach((el) => vigiaAparece.observe(el));
})();

// --- Talleres, excursiones y próximas visitas: lo que hay en la app (si la app está publicada) ---
// Si no hay conexión con ella, la web enseña lo escrito a mano. Dirección sin barra al final. La app solo da datos públicos de talleres,
// visitas y excursiones: nada de socios ni pagos.
const APP_PUBLICA = "https://app.avtoledana.es";
// PROVISIONAL (hasta que la app esté en el servidor): dirección del script de Google que manda el formulario por
// correo (herramientas/formulario-provisional.gs). Vacío = el formulario no sale.
const FORM_PROVISIONAL = "https://script.google.com/macros/s/AKfycbwuSSIUtQ8teU9HTUyPTm8l8vfC_V5OgkwC6l1JLfquyBHisWWjWHQbARBZ_AvT9BJGhA/exec";
const fechaBien = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
const diasDe = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
const texto = (t) => { const s = document.createElement("span"); s.textContent = t; return s; };
// Las que ya han pasado salen un año en «ya realizadas» (Vanesa, 18/12/2026).
const ponerRealizadas = (id, lista) => {
  const caja = document.getElementById(id);
  if (!caja || !lista || !lista.length) return;
  caja.querySelector("ul").replaceChildren(...lista.map((v) => {
    const li = document.createElement("li"); const b = document.createElement("b"); b.textContent = v.titulo;
    li.append(b, texto(fechaBien(v.fecha) + " de " + v.fecha.slice(0, 4))); return li;
  }));
  caja.hidden = false;
};
// Las excursiones escritas a mano pasan solas a «ya realizadas» al día siguiente de la vuelta.
{
  const hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
  const haceUnAnio = (Number(hoy.slice(0, 4)) - 1) + hoy.slice(4);
  const pasadas = [...document.querySelectorAll(".excursion[data-hasta]")].filter((x) => x.dataset.hasta < hoy);
  ponerRealizadas("excursiones-realizadas", pasadas.filter((x) => x.dataset.hasta >= haceUnAnio).map((x) => ({ titulo: x.querySelector("h3").textContent, fecha: x.dataset.hasta })).reverse());
  pasadas.forEach((x) => x.remove());
}
// --- Talleres: la web pone la frase y el tipo; los días, las horas, el sitio y el precio salen de la app ---
// Cada tarjeta se busca por su título o por «data-app» (cómo se llama en la app). Un taller nuevo sale con lo que diga la app;
// uno que ya no está en la app deja de salir, salvo las tarjetas con «data-siempre».
const clave = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const crear = (etiqueta, clase, contenido) => { const x = document.createElement(etiqueta); if (clase) x.className = clase; if (contenido) x.textContent = contenido; return x; };
const cuandoGrupo = (g) => {
  if (!g.otro_dia) return `${g.dias}, de ${g.hora_inicio} a ${g.hora_fin}`;
  // «Martes y jueves» con el jueves a otra hora → «Martes, de … a …; jueves, de … a …»
  const resto = g.dias.split(/\s*,\s*|\s+y\s+/).filter((d) => clave(d) !== clave(g.otro_dia)).join(" y ");
  return `${resto ? `${resto[0].toUpperCase() + resto.slice(1)}, de ${g.hora_inicio} a ${g.hora_fin}; ` : ""}${g.otro_dia.toLowerCase()}, de ${g.otro_inicio} a ${g.otro_fin}`;
};
const ponerTalleres = (d) => {
  const lista = document.getElementById("lista-talleres");
  if (!lista || !d.talleres || !d.talleres.length) return;
  const porNombre = new Map(d.talleres.map((t) => [clave(t.nombre), t]));
  const rellenar = (li, t) => {
    li.querySelectorAll(".taller-lugar, .taller-gratis, .taller-precio, .taller-grupos").forEach((x) => x.remove());
    const precios = [...new Set(t.grupos.map((g) => g.precio))], salas = [...new Set(t.grupos.map((g) => g.sala).filter(Boolean))];
    if (precios.length === 1) li.append(precios[0] ? crear("p", "taller-precio", `${String(precios[0]).replace(".", ",")} € el cuatrimestre`) : crear("p", "taller-gratis", "Gratis con el carnet de socio"));
    const ul = crear("ul");
    ul.append(...t.grupos.map((g) => {
      const x = crear("li", "", cuandoGrupo(g));
      const mas = [salas.length > 1 ? g.sala : "", precios.length > 1 ? (g.precio ? `${String(g.precio).replace(".", ",")} €` : "gratis") : ""].filter(Boolean).join(" · ");
      if (mas) x.append(crear("small", "", mas));
      return x;
    }));
    // Con uno o dos grupos se ven directamente; con más, se despliegan.
    const caja = crear(t.grupos.length > 2 ? "details" : "div", "taller-grupos");
    if (t.grupos.length > 2) caja.append(crear("summary", "", `Ver los ${t.grupos.length} grupos`));
    caja.append(ul); li.append(caja);
    if (salas.length === 1) {
      const p = crear("p", "taller-lugar"); p.innerHTML = '<svg aria-hidden="true"><use href="#i-lugar"/></svg>'; p.append(salas[0]); li.append(p);
    }
    return li;
  };
  const tarjetas = [];
  for (const li of lista.querySelectorAll(".taller")) {
    const k = [li.dataset.app, li.querySelector("h3").textContent].filter(Boolean).map(clave).find((x) => porNombre.has(x));
    if (k) { tarjetas.push(rellenar(li, porNombre.get(k))); porNombre.delete(k); } else if ("siempre" in li.dataset) tarjetas.push(li);
  }
  for (const t of porNombre.values()) {
    const li = crear("li", "taller"); li.append(crear("span", "taller-tipo", "Taller"), crear("h3", "", t.nombre));
    tarjetas.push(rellenar(li, t));
  }
  lista.replaceChildren(...tarjetas);
  const nota = document.getElementById("nota-talleres");
  if (nota) nota.textContent = `${d.cuatrimestre ? `Horarios y precios de ${d.cuatrimestre.toLowerCase()}. ` : ""}Las plazas son limitadas: si un grupo está completo, quedas en lista de espera por orden de llegada.`;
  document.dispatchEvent(new Event("talleres-de-la-app"));
};
if (APP_PUBLICA) {
  fetch(APP_PUBLICA + "/api/toledana/publico", { cache: "no-store" })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then((d) => {
      ponerTalleres(d);
      if (d.excursiones && d.excursiones.length) {
        const lista = document.getElementById("lista-excursiones");
        lista.replaceChildren(...d.excursiones.map((x) => {
          const li = document.createElement("li"); li.className = "excursion";
          const cuando = x.fecha_fin && x.fecha_fin !== x.fecha ? `Del ${fechaBien(x.fecha)} al ${fechaBien(x.fecha_fin)}` : fechaBien(x.fecha);
          const dias = x.fecha_fin && x.fecha_fin !== x.fecha ? `${diasDe(x.fecha, x.fecha_fin)} días` : "1 día";
          const h3 = document.createElement("h3"); h3.textContent = x.titulo;
          const p1 = document.createElement("p"); p1.className = "excursion-cuando"; p1.textContent = cuando + (x.hora ? `, salida a las ${x.hora}` : "");
          const p2 = document.createElement("p"); p2.className = "excursion-destino"; p2.textContent = x.destino || "";
          const p3 = document.createElement("p"); p3.textContent = (x.descripcion || "") + (x.precio ? ` · ${x.precio} € por persona` : "") + (x.quedan_plazas ? "" : " · Completa, lista de espera");
          const esc = document.createElement("div"); esc.className = "excursion-escena escena-pueblo"; esc.setAttribute("aria-hidden", "true");
          const dd = document.createElement("span"); dd.className = "excursion-dias"; dd.textContent = dias; esc.append(dd);
          const cuerpo = document.createElement("div"); cuerpo.className = "excursion-cuerpo"; cuerpo.append(p1, h3, p2, p3);
          li.append(esc, cuerpo); return li;
        }));
      }
      if (d.visitas && d.visitas.length) {
        const caja = document.getElementById("proximas-visitas");
        const ul = caja.querySelector("ul");
        ul.replaceChildren(...d.visitas.map((v) => {
          const li = document.createElement("li"); const b = document.createElement("b"); b.textContent = v.titulo;
          li.append(b, texto(`${fechaBien(v.fecha)}${v.hora ? ", a las " + v.hora : ""}${v.punto ? " · " + v.punto : ""}${v.quedan_plazas ? "" : " · completa, lista de espera"}`));
          return li;
        }));
        caja.hidden = false;
        const v = d.visitas[0];
        document.getElementById("entrada-titulo").textContent = v.titulo;
        document.getElementById("entrada-detalle").textContent = `${fechaBien(v.fecha)}${v.hora ? ", a las " + v.hora : ""}${v.punto ? " · " + v.punto : ""}`;
      }
      ponerRealizadas("visitas-realizadas", d.visitas_realizadas);
      if (d.excursiones_realizadas) ponerRealizadas("excursiones-realizadas", d.excursiones_realizadas);
    })
    .catch(() => { /* sin conexión con la app: se queda lo escrito */ });
}

// --- «Quiero hacerme socio» ---
// Solo aparece si hay una app a la que enviarlo: la publicada o, probando en este ordenador, la local.
(() => {
  const api = APP_PUBLICA || (["localhost", "127.0.0.1"].includes(location.hostname) ? "http://127.0.0.1:8090" : "");
  const seccion = document.getElementById("solicitud");
  const provisional = FORM_PROVISIONAL; // mientras la app no mande correos, el formulario sigue llegando al correo
  if ((!api && !provisional) || !seccion) return;
  seccion.hidden = false;
  document.getElementById("ir-solicitud").hidden = false;
  const form = document.getElementById("form-socio");
  const error = document.getElementById("form-error");
  const boton = form.querySelector("button");
  const abierta = Date.now(); // desde que se abre la página (los robots envían al instante)
  const fallo = (texto) => { error.textContent = texto; error.hidden = !texto; };
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fallo("");
    const mal = [...form.elements].find((x) => x.willValidate && !x.checkValidity());
    if (mal) { mal.focus(); fallo(mal.name === "acepta" ? "Marca la casilla de privacidad." : "Falta un dato o hay que revisarlo."); return; }
    const d = Object.fromEntries(new FormData(form));
    d.ya_socio = form.ya_socio.checked;
    d.acepta = form.acepta.checked;
    d.personas = Number(d.personas);
    d.segundos = Math.round((Date.now() - abierta) / 1000);
    boton.disabled = true;
    try {
      if (provisional) {
        // Como texto plano, para que Google lo acepte desde otra dirección; contesta siempre 200 con «ok».
        const r = await fetch(provisional, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(d) });
        const j = await r.json();
        if (!j.ok) throw new Error(j.error || "");
      } else {
        const r = await fetch(api + "/api/toledana/solicitud", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
        if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(r.status === 400 || r.status === 429 ? j.message : ""); }
      }
      form.hidden = true;
      const bien = document.getElementById("form-bien");
      bien.hidden = false;
      bien.focus();
    } catch (e) {
      fallo((e instanceof TypeError || e instanceof SyntaxError ? "" : e.message) || "No se ha podido enviar. Llama al 920 21 13 00 o pásate por la sede.");
    } finally { boton.disabled = false; }
  });
})();
