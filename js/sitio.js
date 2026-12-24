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
    const cifra = document.getElementById("cifra-talleres"); // «27 talleres cada curso»
    if (cifra) { cifra.dataset.cuenta = talleres.length; cifra.textContent = talleres.length; }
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
    // La portada se desvanece cuando ya se ha visto entera, no por lo bajado desde arriba del todo: encima puede haber
    // un anuncio de taller nuevo, y en el móvil es más alta que la pantalla (José Luis, 24/12/2026).
    const cab = cabecera.offsetHeight, rp = portada.getBoundingClientRect();
    const s = cab - rp.top - Math.max(0, rp.height - (innerHeight - cab));
    if (rp.bottom > -100) portada.style.setProperty("--s", Math.max(0, s).toFixed(1));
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
  const nivel = g.nivel ? ` (${g.nivel})` : "";
  if (!g.otro_dia) return `${g.dias}${nivel}, de ${g.hora_inicio} a ${g.hora_fin}`;
  // «Martes y jueves» con el jueves a otra hora → «Martes, de … a …; jueves, de … a …»
  const resto = g.dias.split(/\s*,\s*|\s+y\s+/).filter((d) => clave(d) !== clave(g.otro_dia)).join(" y ");
  return `${resto ? `${resto[0].toUpperCase() + resto.slice(1)}, de ${g.hora_inicio} a ${g.hora_fin}; ` : ""}${g.otro_dia.toLowerCase()}, de ${g.otro_inicio} a ${g.otro_fin}${nivel}`;
};
const ponerTalleres = (d) => {
  const lista = document.getElementById("lista-talleres");
  if (!lista || !d.talleres || !d.talleres.length) return;
  const porNombre = new Map(d.talleres.map((t) => [clave(t.nombre), t]));
  const rellenar = (li, t) => {
    li.dataset.nombre = clave(t.nombre);
    li.querySelectorAll(".taller-lugar, .taller-gratis, .taller-precio, .taller-grupos").forEach((x) => x.remove());
    // Los precios solo salen si en la app (Ajustes → Página web) se ha dicho que sí; lo gratis se dice siempre.
    const importe = (g) => (g.gratis ?? !g.precio ? 0 : d.precios_talleres === false ? null : g.precio);
    const euros = (n) => `${String(n).replace(".", ",")} €`;
    const precios = [...new Set(t.grupos.map(importe))], salas = [...new Set(t.grupos.map((g) => g.sala).filter(Boolean))];
    if (precios.length === 1 && precios[0] !== null) li.append(precios[0] ? crear("p", "taller-precio", `${euros(precios[0])} el cuatrimestre`) : crear("p", "taller-gratis", "Gratis con el carnet de socio"));
    const ul = crear("ul");
    ul.append(...t.grupos.map((g) => {
      const x = crear("li", "", cuandoGrupo(g));
      if (g.empieza) x.append(crear("strong", "taller-empieza", `Empieza en ${g.empieza}`));
      const mas = [salas.length > 1 ? g.sala : "", precios.length > 1 ? (importe(g) === 0 ? "gratis" : importe(g) ? euros(importe(g)) : "") : ""].filter(Boolean).join(" · ");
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
  if (nota) nota.textContent = `${d.cuatrimestre ? `Horarios${d.precios_talleres === false ? "" : " y precios"} de ${d.cuatrimestre.toLowerCase()}. ` : ""}Las plazas son limitadas: si un grupo está completo, quedas en lista de espera por orden de llegada.`;
  document.dispatchEvent(new Event("talleres-de-la-app"));
};
// --- Talleres nuevos, anunciados en grande al entrar (Vanesa, 21/12/2026) ---
const ponerAnuncios = (d) => {
  const caja = document.getElementById("anuncios");
  if (!caja || !d.anuncios || !d.anuncios.length) return;
  // Título enorme a un lado y los talleres en tarjetas al otro (lo eligió Vanesa, 23/12/2026).
  const dentro = crear("div", "envoltura anuncios-dentro"), lista = crear("div", "anuncios-lista");
  dentro.append(crear("h2", "anuncios-titulo", d.anuncios.length === 1 ? "¡Taller nuevo!" : "¡Talleres nuevos!"), lista);
  lista.append(...d.anuncios.map((a, n) => {
    const x = crear("article", "anuncio"), k = clave(a.nombre);
    const datos = crear("div", "anuncio-datos");
    datos.append(crear("h3", "", a.nombre));
    if (a.frase) datos.append(crear("p", "anuncio-frase", a.frase));
    const t = (d.talleres || []).find((y) => clave(y.nombre) === k), gs = t ? t.grupos : [];
    const cuando = crear("ul", "anuncio-cuando");
    if (!gs.length) cuando.append(crear("li", "", "Muy pronto. Pregunta en la sede."));
    gs.slice(0, 3).forEach((g) => cuando.append(crear("li", "", cuandoGrupo(g) + (g.empieza ? ` · empieza en ${g.empieza}` : ""))));
    if (gs.length > 3) cuando.append(crear("li", "", `y ${gs.length - 3} ${gs.length === 4 ? "grupo" : "grupos"} más`));
    datos.append(cuando);
    const botones = crear("div", "anuncio-botones");
    const apuntarse = crear("a", "boton boton-principal", "Cómo apuntarse"); apuntarse.href = "#apuntarse"; botones.append(apuntarse);
    const li = [...document.querySelectorAll("#lista-talleres .taller")].find((y) => y.dataset.nombre === k);
    if (li) { li.id = "taller-nuevo-" + (n + 1); const ver = crear("a", "boton boton-claro", "Ver el taller"); ver.href = "#" + li.id; botones.append(ver); }
    x.append(datos, botones);
    return x;
  }));
  caja.replaceChildren(dentro);
  caja.hidden = false;
};
// --- Datos fijos que se cambian en la app (Ajustes → Página web): cuota, contacto y aviso ---
// Solo se usan si no vienen vacíos; si no, se queda lo escrito en el HTML. Siempre como texto, nunca como HTML.
const ponerDatosFijos = (d) => {
  const lineas = (el, txt) => { el.replaceChildren(); txt.split("\n").forEach((l, i) => { if (i) el.append(document.createElement("br")); el.append(document.createTextNode(l.trim())); }); };
  if (d.cuota > 0) document.querySelectorAll("[data-cuota]").forEach((x) => { x.textContent = `${String(d.cuota).replace(".", ",")}\u00a0€`; });
  const w = d.web;
  if (!w) return;
  if (w.aviso) { const a = document.getElementById("aviso-web"); a.querySelector("p").textContent = w.aviso; a.hidden = false; }
  const digitos = (s) => String(s || "").replace(/\D/g, "");
  const tel = digitos(w.telefono);
  if (tel.length >= 9) { const a = document.getElementById("web-telefono"); a.textContent = w.telefono; a.href = "tel:+" + (tel.length === 9 ? "34" + tel : tel); }
  const horario = document.getElementById("web-horario"); if (horario && w.horario) lineas(horario, w.horario);
  const sede = document.getElementById("web-sede");
  if (sede && w.direccion) { lineas(sede, w.direccion); sede.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(w.direccion.replace(/\n/g, ", ")); }
  const correos = [w.correo1, w.correo2].filter((c) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(c || ""));
  const caja = document.getElementById("web-correos");
  if (caja && correos.length) { caja.replaceChildren(); correos.forEach((c, i) => { if (i) caja.append(document.createElement("br")); const a = document.createElement("a"); a.href = "mailto:" + c; a.textContent = c; caja.append(a); }); }
  const wa = digitos(w.whatsapp), num = wa.length === 9 ? "34" + wa : wa;
  if (num.length >= 11) document.querySelectorAll("#whatsapp, #wa-globo a").forEach((a) => { a.href = a.href.replace(/wa\.me\/\d+/, "wa.me/" + num); });
};
if (APP_PUBLICA) {
  fetch(APP_PUBLICA + "/api/toledana/publico", { cache: "no-store" })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then((d) => {
      ponerDatosFijos(d);
      ponerTalleres(d);
      ponerAnuncios(d);
      if (Array.isArray(d.excursiones)) {
        // Cuando la app responde, manda ella: salen solo las que están en «Sale» (Vanesa, 21/12/2026: marcó una y seguían las 4).
        // Las tarjetas escritas a mano solo se quedan si la app no responde, y prestan su dibujo.
        const lista = document.getElementById("lista-excursiones");
        const NS = "http://www.w3.org/2000/svg";
        const icono = (id) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("aria-hidden", "true"); const u = document.createElementNS(NS, "use"); u.setAttribute("href", "#" + id); s.append(u); return s; };
        const parte = (iso, o) => new Date(iso + "T12:00:00").toLocaleDateString("es-ES", o);
        const cuandoBien = (a, b) => {
          const sem = (i) => parte(i, { weekday: "long" }), dia = (i) => parte(i, { day: "numeric" }), mes = (i) => parte(i, { month: "long" });
          if (!b || b === a) { const s = sem(a); return `${s[0].toUpperCase() + s.slice(1)} ${dia(a)} de ${mes(a)} de ${a.slice(0, 4)}`; }
          return `Del ${sem(a)} ${dia(a)}${a.slice(0, 7) === b.slice(0, 7) ? "" : " de " + mes(a)} al ${sem(b)} ${dia(b)} de ${mes(b)} de ${b.slice(0, 4)}`;
        };
        const tarjeta = (x, escena) => {
          const li = document.createElement("li"); li.className = "excursion";
          const varios = x.fecha_fin && x.fecha_fin !== x.fecha;
          const esc = escena || (lista.querySelector(".escena-pueblo") && lista.querySelector(".escena-pueblo").cloneNode(true)) || document.createElement("div");
          if (!esc.className) { esc.className = "excursion-escena escena-pueblo"; esc.setAttribute("aria-hidden", "true"); }
          const dd = esc.querySelector(".excursion-dias") || document.createElement("span"); dd.className = "excursion-dias"; dd.textContent = varios ? `${diasDe(x.fecha, x.fecha_fin)} días` : "1 día"; if (!dd.parentElement) esc.append(dd);
          const cuerpo = document.createElement("div"); cuerpo.className = "excursion-cuerpo";
          const p1 = document.createElement("p"); p1.className = "excursion-cuando"; p1.append(icono("i-calendario"), document.createTextNode(cuandoBien(x.fecha, varios ? x.fecha_fin : "") + (x.hora ? `, salida a las ${x.hora}` : "")));
          const h3 = document.createElement("h3"); h3.textContent = x.titulo;
          cuerpo.append(p1, h3);
          if (x.destino) { const p2 = document.createElement("p"); p2.className = "excursion-destino"; p2.append(icono("i-lugar"), document.createTextNode(x.destino)); cuerpo.append(p2); }
          const t = [x.descripcion, x.precio ? `${x.precio} € por persona` : "", x.quedan_plazas ? "" : "Completa, lista de espera"].filter(Boolean).join(" · ");
          if (t) { const p3 = document.createElement("p"); p3.textContent = t; cuerpo.append(p3); }
          li.append(esc, cuerpo); return li;
        };
        const dibujos = [...lista.querySelectorAll(".excursion")].map((li) => [clave(li.querySelector("h3").textContent), li.querySelector(".excursion-escena")]);
        const nuevas = d.excursiones.map((x) => { const e = dibujos.find(([t]) => clave(x.titulo).startsWith(t)); return tarjeta(x, e && e[1]); });
        if (nuevas.length) lista.replaceChildren(...nuevas);
        else {
          const pronto = document.createElement("li"); pronto.className = "excursiones-pronto";
          pronto.textContent = "Estamos preparando las excursiones. Pregunta en la sede y te contamos.";
          lista.replaceChildren(pronto);
          const pista = document.querySelector(".pista-deslizar"); if (pista) pista.hidden = true;
        }
      }
      if (d.visitas && d.visitas.length) {
        const caja = document.getElementById("proximas-visitas");
        const ul = caja.querySelector("ul");
        ul.replaceChildren(...d.visitas.map((v) => {
          const li = document.createElement("li"); const b = document.createElement("b"); b.textContent = v.titulo;
          li.append(b, texto(`${fechaBien(v.fecha)}${v.hora ? ", a las " + v.hora : ""}${v.punto ? " · " + v.punto : ""}${v.quedan_plazas ? "" : " · completa, lista de espera"}`));
          if (v.descripcion) { const p = document.createElement("p"); p.className = "visita-frase"; p.textContent = v.descripcion; li.append(p); }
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

// --- Botón de WhatsApp ---
// Número con el 34 delante y sin espacios («34600000000»). Vacío = el botón no sale. Es un enlace normal: no carga nada de WhatsApp.
const WHATSAPP = "34669761236";
(() => {
  const boton = document.getElementById("whatsapp");
  if (!WHATSAPP || !boton) return;
  boton.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola, os escribo desde la web. Quería preguntar por ")}`;
  boton.hidden = false;
  document.body.classList.add("con-whatsapp");

  // Globo con un mensaje: sale una vez por visita, «escribe» un momento, se lee y se recoge solo.
  // En el móvil espera a que se baje un poco, para no tapar los botones de la portada.
  const globo = document.getElementById("wa-globo");
  const visto = () => { try { return sessionStorage.getItem("globo-whatsapp"); } catch { return null; } };
  if (!globo || visto()) return;
  const ESPERA = 2500, ESCRIBE = 1500, SE_LEE = 9000;
  globo.querySelector("a").href = boton.href;
  let cierre;
  const cerrar = () => { clearTimeout(cierre); globo.classList.remove("abierto"); boton.classList.remove("avisa"); setTimeout(() => { globo.hidden = true; }, 350); };
  const abrir = () => {
    try { sessionStorage.setItem("globo-whatsapp", "1"); } catch { /* sin almacenamiento: saldrá otra vez */ }
    globo.hidden = false;
    void globo.offsetWidth; // para que se anime al entrar
    globo.classList.add("abierto");
    setTimeout(() => { globo.classList.add("escrito"); boton.classList.add("avisa"); }, ESCRIBE);
    cierre = setTimeout(cerrar, ESCRIBE + SE_LEE);
  };
  globo.querySelector("button").addEventListener("click", cerrar);
  globo.querySelector("a").addEventListener("click", cerrar);
  boton.addEventListener("click", cerrar);
  setTimeout(() => {
    if (innerWidth >= 720 || scrollY > 300) { abrir(); return; }
    const alBajar = () => { if (scrollY > 300) { removeEventListener("scroll", alBajar); abrir(); } };
    addEventListener("scroll", alBajar, { passive: true });
  }, ESPERA);
})();

// --- «Quiero hacerme socio» ---
// Solo aparece si hay una app a la que enviarlo: la publicada o, probando en este ordenador, la local.
(() => {
  const api = APP_PUBLICA || (["localhost", "127.0.0.1"].includes(location.hostname) ? "http://127.0.0.1:8090" : "");
  const seccion = document.getElementById("solicitud");
  if (!api || !seccion) return;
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
    boton.textContent = "Enviando…";
    try {
      const r = await fetch(api + "/api/toledana/solicitud", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(r.status === 400 || r.status === 429 ? j.message : ""); }
      form.hidden = true;
      const bien = document.getElementById("form-bien");
      document.getElementById("form-bien-correo").hidden = !d.correo;
      bien.hidden = false;
      bien.focus();
    } catch (e) {
      fallo((e instanceof TypeError || e instanceof SyntaxError ? "" : e.message) || "No se ha podido enviar. Llama al 920 21 13 00 o pásate por la sede.");
    } finally { boton.disabled = false; boton.textContent = "Enviar solicitud"; }
  });
})();
