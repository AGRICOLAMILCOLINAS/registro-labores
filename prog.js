/* =====================================================================
   PROGRAMACIÓN SEMANAL — solo líderes (se ve después de abrir el candado).
   Se programa la semana completa (lunes a sábado) con labores en orden de
   prioridad, y se genera una imagen por finca para enviar por WhatsApp.
   ===================================================================== */
(function(){
const PKEY = KEY + ".prog";                       // copia local en el celular
const JORNADA = CONFIG.JORNADA_H || 8.5;          // horas de un jornal
const DIAS_SEM = CONFIG.DIAS_SEMANA || 6;         // lunes a sábado
const MES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
let items = [], cargando = false;
const DIAS_N = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
// El día fijo se guarda en la hoja al inicio de las indicaciones: "[Lunes] ..."
/* --- Paltacs: programación conjunta aguacate + arándano --- */
const MIX = "Paltacs (aguacate + arándano)";
const OTRO = CONFIG.OTRO_CULTIVO || null;
const PROPIO = (CONFIG.FINCAS[0] || {}).cultivo;
const EMOJI = c => /arándano/i.test(c) ? "🫐" : "🥑";
const labP = c => laborObj(c) || (OTRO ? OTRO.labores.find(l => l.c === c) : null);
const cultivoDe = c => (OTRO && !laborObj(c) && OTRO.labores.some(l => l.c === c)) ? OTRO.cultivo : PROPIO;
function fincaP(n){
  if (n !== MIX) return fincaObj(n);
  const p = fincaObj("Paltacs") || {operarios:[], lotes:[]};
  return {nombre:"Paltacs", mixto:true, cultivo:[PROPIO, OTRO.cultivo].sort().join(" + "), lider:"",
          operarios:[...new Set([...(p.operarios||[]), ...OTRO.paltacs.operarios])]};
}
// Lotes de una labor: en Paltacs conjunto dependen del cultivo de la labor
function lotesDe(f, it){
  if (!f.mixto) return f.lotes || [];
  if (!it.cod) return [];
  return cultivoDe(it.cod) === PROPIO ? ((fincaObj("Paltacs") || {}).lotes || []) : OTRO.paltacs.lotes;
}
const nombreLabor = (it, f) => { const l = labP(it.cod); return l ? ((f && f.mixto) ? EMOJI(cultivoDe(it.cod)) + " " + l.n : l.n) : "(sin labor)"; };
const codificar = (it, orden) => ({...it, ind: (orden ? `[orden ${orden}] ` : "") + (it.dia ? `[${it.dia}] ` : "") + (it.ind || "")});
const decodificar = it => {
  let ind = String(it.ind || ""), dia = it.dia || "", orden = null, m;
  if ((m = ind.match(/^\[orden (\d+)\]\s*/))) { orden = Number(m[1]); ind = ind.slice(m[0].length); }
  if ((m = ind.match(/^\[(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado)\]\s*/))) { dia = m[1]; ind = ind.slice(m[0].length); }
  return {...it, ind, dia, orden};
};

const iso = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0,10); };
const lunesDe = s => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
const masDias = (s,n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const fCorta = s => { const d = new Date(s + "T12:00:00"); return d.getDate() + " " + MES[d.getMonth()]; };
const rotSemana = s => `${fCorta(s)} al ${fCorta(masDias(s, DIAS_SEM - 1))} ${s.slice(0,4)}`;
const pkey = () => $("pSemana").value + "|" + $("pFinca").value;
const locales = () => getLS(PKEY, {});

/* ---------- Rendimiento histórico (para estimar jornales) ---------- */
function rendHist(finca, laborNom, unidad){
  const rs = (typeof datos === "function" ? datos() : []).filter(r => r.labor === laborNom && r.unidad === unidad && Number(r.horas) > 0 && r.cantidad !== "" && Number(r.cantidad) > 0);
  const suma = a => { const q = a.reduce((s,r)=>s+Number(r.cantidad),0), h = a.reduce((s,r)=>s+Number(r.horas),0); return h > 0 ? {rh: q/h, n: a.length} : null; };
  const propia = rs.filter(r => r.finca === finca);
  return (propia.length >= 2 && suma(propia)) ? {...suma(propia), donde:"esta finca"} : (rs.length ? {...suma(rs), donde:"todas las fincas"} : null);
}
function jornales(it){
  if (cultivoDe(it.cod) !== PROPIO) return null;
  const l = laborObj(it.cod); if (!l || !(Number(it.meta) > 0) || !it.unidad) return null;
  const r = rendHist(fincaP($("pFinca").value).nombre, l.n, it.unidad); if (!r || !(r.rh > 0)) return null;
  return {j: Number(it.meta) / (r.rh * JORNADA), rh: r.rh, donde: r.donde};
}

/* ---------- Pantalla ---------- */
function initProg(){
  optList($("pFinca"), CONFIG.FINCAS.map(f => f.nombre).map(n => (OTRO && n === "Paltacs") ? MIX : n), "Seleccione la finca");
  const f = pref("progFinca"); if (f && fincaP(f)) $("pFinca").value = f;
  const hoyL = lunesDe(hoy()), ops = [];
  for (let i = -4; i <= 3; i++){ const s = masDias(hoyL, 7*i); ops.push(`<option value="${s}">${i===0?"Esta semana":i===1?"Próxima semana":i<0?"Hace "+(-i)+" sem.":"En "+i+" semanas"} · ${rotSemana(s)}</option>`); }
  $("pSemana").innerHTML = ops.join(""); $("pSemana").value = masDias(hoyL, 7);
  $("pFinca").addEventListener("change", () => { pref("progFinca", $("pFinca").value); cargar(); });
  $("pSemana").addEventListener("change", cargar);
  $("pAgregar").addEventListener("click", () => { items.push({cod:"", lotes:[], resp:[], meta:"", unidad:"", ind:"", dia:""}); pintar(); guardarLocal(); const c = $("pItems").lastElementChild; if (c){ c.scrollIntoView({behavior:"smooth", block:"start"}); } });
  $("pCopiar").addEventListener("click", copiarAnterior);
  $("pGuardar").addEventListener("click", guardar);
  $("pImagen").addEventListener("click", compartirImagen);
  $("pLider").addEventListener("input", guardarLocal);
}

async function cargar(){
  const fi = $("pFinca").value; items = []; $("pLider").value = "";
  if (!fi){ pintar(); return; }
  const f = fincaP(fi); $("pLider").value = (f && f.lider) || "";
  const loc = locales()[pkey()];
  if (loc){ items = loc.items || []; $("pLider").value = loc.lider || $("pLider").value; }
  pintar();
  const r = await leerRemoto($("pSemana").value, fi);
  if (r && r.items && r.items.length && !(loc && loc.pendiente)){ items = r.items; if (r.lider) $("pLider").value = r.lider; guardarLocal(false); pintar(); }
  estado(r ? (r.items.length ? "Programación descargada de la hoja ✓" : (items.length ? "Esta semana aún no está guardada en la hoja." : "Semana sin programar. Agregue labores o copie la semana anterior.")) : (CONFIG.PROG_URL ? "Sin conexión con la hoja: mostrando lo guardado en este celular." : "Se guarda en este celular (falta conectar la hoja de programación)."));
}
async function leerUno(semana, cultivo, finca){
  const u = CONFIG.PROG_URL + "?accion=leer&clave=" + encodeURIComponent(claveSup) + "&cultivo=" + encodeURIComponent(cultivo) + "&finca=" + encodeURIComponent(finca) + "&semana=" + semana + "&t=" + Date.now();
  const j = await (await fetch(u)).json();
  if (!j.ok) throw new Error(j.error || "error");
  return {items: (j.items || []).map(decodificar), lider: j.lider || ""};
}
async function leerRemoto(semana, fincaNombre){
  if (!CONFIG.PROG_URL || !navigator.onLine) return null;
  try{
    const f = fincaP(fincaNombre);
    if (!f.mixto) return await leerUno(semana, f.cultivo, f.nombre);
    const [a, b] = await Promise.all([leerUno(semana, PROPIO, "Paltacs"), leerUno(semana, OTRO.cultivo, "Paltacs")]);
    const todos = [...a.items.map((it, k) => ({...it, _o: it.orden ?? 1000 + k})), ...b.items.map((it, k) => ({...it, _o: it.orden ?? 2000 + k}))]
      .sort((x, y) => x._o - y._o).map(({_o, orden, ...it}) => it);
    return {items: todos, lider: a.lider || b.lider || ""};
  }catch(e){ return null; }
}
function guardarLocal(pendiente = true){
  if (!$("pFinca").value) return;
  const d = locales(); d[pkey()] = {items, lider: $("pLider").value, pendiente}; setLS(PKEY, d);
}
function estado(t, cls){ const e = $("pEstado"); e.textContent = t; e.className = "note" + (cls ? " " + cls : ""); }

function chips(lista, marcados, k){
  return lista.map(v => `<label><input type="checkbox" data-k="${k}" value="${esc(v)}" ${marcados.includes(v) ? "checked" : ""}> ${esc(v)}</label>`).join("");
}
function pintar(){
  const f = fincaP($("pFinca").value);
  $("pCuerpo").classList.toggle("hide", !f);
  if (!f){ $("pItems").innerHTML = ""; resumen(); return; }
  const ordenar = a => [...a].sort((x,y)=>x.n.localeCompare(y.n,"es"));
  const opcLab = it => f.mixto
    ? `<optgroup label="${EMOJI(PROPIO)} ${esc(PROPIO)}">${ordenar(CONFIG.LABORES[PROPIO]||[]).map(l=>`<option value="${l.c}" ${l.c===it.cod?"selected":""}>${esc(l.n)}</option>`).join("")}</optgroup>`
    + `<optgroup label="${EMOJI(OTRO.cultivo)} ${esc(OTRO.cultivo)}">${ordenar(OTRO.labores).map(l=>`<option value="${l.c}" ${l.c===it.cod?"selected":""}>${esc(l.n)}</option>`).join("")}</optgroup>`
    : ordenar(CONFIG.LABORES[f.cultivo]||[]).map(l=>`<option value="${l.c}" ${l.c===it.cod?"selected":""}>${esc(l.n)}</option>`).join("");
  const gente = [...f.operarios, "Contratista"];
  $("pItems").innerHTML = items.map((it, i) => `
    <div class="tarea pItem" data-i="${i}" style="border-left:6px solid ${colorP(i)}">
      <div class="tareaHead"><b style="background:${colorP(i)};color:#fff;padding:3px 10px;border-radius:99px;font-size:13px">PRIORIDAD ${i+1}</b>
        <span><button type="button" class="quitar" data-a="sube" ${i===0?"disabled":""} title="Subir">▲</button>
        <button type="button" class="quitar" data-a="baja" ${i===items.length-1?"disabled":""} title="Bajar">▼</button>
        <button type="button" class="quitar" data-a="quita" title="Quitar">✕</button></span></div>
      <label>Labor</label>
      <select data-k="cod"><option value="">Seleccione la labor</option>${opcLab(it)}</select>
      <label>${/Arándano/.test(f.mixto ? cultivoDe(it.cod) : f.cultivo) ? "Lotes / válvulas" : "Lotes"}</label>
      ${(lotes => `<div class="chk">${lotes.length ? `<label><input type="checkbox" data-k="todos" ${lotes.every(l=>it.lotes.includes(l))?"checked":""}> <b>Todos</b></label>` + chips(lotes, it.lotes, "lote") : `<span class="note">${f.mixto && !it.cod ? "Primero elija la labor" : "Sin lotes cargados"}</span>`}</div>`)(lotesDe(f, it))}
      <label>Responsables</label>
      <div class="chk">${chips(gente, it.resp, "resp")}</div>
      <div class="row">
        <div><label>Meta de la semana</label><input type="number" data-k="meta" min="0" step="any" inputmode="decimal" value="${esc(it.meta)}" placeholder="Ej: 1200"></div>
        <div><label>Unidad</label><select data-k="unidad"><option value="">—</option>${CONFIG.UNIDADES.map(u=>`<option ${u===it.unidad?"selected":""}>${u}</option>`).join("")}</select></div>
      </div>
      <div class="hint" data-k="jor"></div>
      <label>Día fijo (opcional)</label>
      <select data-k="dia"><option value="">Sin día fijo — sigue el orden de prioridad</option>${DIAS_N.map(d=>`<option ${d===it.dia?"selected":""}>${d}</option>`).join("")}</select>
      <label>Indicaciones (opcional)</label>
      <textarea data-k="ind" placeholder="Ej: empezar por el lote 3; dosis 980 g por árbol">${esc(it.ind)}</textarea>
    </div>`).join("") || `<p class="note" style="margin-top:12px">Todavía no hay labores en esta semana.</p>`;
  document.querySelectorAll(".pItem").forEach(c => {
    const i = Number(c.dataset.i), it = items[i];
    c.querySelectorAll("button[data-a]").forEach(b => b.addEventListener("click", () => {
      const a = b.dataset.a;
      if (a === "quita"){ if (!confirmar(`¿Quitar la prioridad ${i+1}?`)) return; items.splice(i,1); }
      else { const j = a === "sube" ? i-1 : i+1; [items[i], items[j]] = [items[j], items[i]]; }
      pintar(); guardarLocal();
    }));
    c.querySelector('[data-k="cod"]').addEventListener("change", e => { const antes = cultivoDe(it.cod); it.cod = e.target.value; if (f.mixto && cultivoDe(it.cod) !== antes) it.lotes = []; const l = labP(it.cod); if (l && l.u) it.unidad = l.u; pintar(); guardarLocal(); });
    ["meta","ind"].forEach(k => c.querySelector(`[data-k="${k}"]`).addEventListener("input", e => { it[k] = e.target.value; jorTxt(c, it); resumen(); guardarLocal(); }));
    c.querySelector('[data-k="dia"]').addEventListener("change", e => { it.dia = e.target.value; resumen(); guardarLocal(); });
    c.querySelector('[data-k="unidad"]').addEventListener("change", e => { it.unidad = e.target.value; jorTxt(c, it); resumen(); guardarLocal(); });
    const todos = c.querySelector('[data-k="todos"]');
    const leer = () => { it.lotes = [...c.querySelectorAll('[data-k="lote"]:checked')].map(x=>x.value); it.resp = [...c.querySelectorAll('[data-k="resp"]:checked')].map(x=>x.value); guardarLocal(); };
    if (todos) todos.addEventListener("change", () => { c.querySelectorAll('[data-k="lote"]').forEach(x => x.checked = todos.checked); leer(); });
    c.querySelectorAll('[data-k="lote"]').forEach(x => x.addEventListener("change", () => { if (todos) todos.checked = [...c.querySelectorAll('[data-k="lote"]')].every(y=>y.checked); leer(); }));
    c.querySelectorAll('[data-k="resp"]').forEach(x => x.addEventListener("change", () => { leer(); resumen(); }));
    jorTxt(c, it);
  });
  resumen();
}
function confirmar(t){ try{ return window.confirm(t); }catch(e){ return true; } }
function jorTxt(c, it){
  const j = jornales(it), el = c.querySelector('[data-k="jor"]');
  el.textContent = j ? `≈ ${fmt(j.j,1)} jornales (rendimiento histórico ${fmt(j.rh,1)} ${it.unidad}/h, ${j.donde}; jornal de ${fmt(JORNADA,1)} h)` : (it.cod && Number(it.meta) > 0 ? "Sin rendimiento histórico en esa unidad para estimar jornales." : "");
}
function resumen(){
  const f = fincaP($("pFinca").value);
  if (!f || !items.length){ $("pResumen").innerHTML = ""; return; }
  let tot = 0, sin = 0; items.forEach(it => { const j = jornales(it); if (j) tot += j.j; else if (it.cod) sin++; });
  const gente = new Set(items.flatMap(it => it.resp).filter(r => r !== "Contratista"));
  const disp = (gente.size || f.operarios.length) * DIAS_SEM;
  const cls = tot > disp ? "bad" : tot > disp * 0.9 ? "mid" : "ok";
  $("pResumen").innerHTML = `<div class="calc">
    <div class="kpi"><b>${items.length}</b><span>labores</span></div>
    <div class="kpi ${tot?cls:""}"><b>${tot?fmt(tot,1):"—"}</b><span>jornales estimados</span></div>
    <div class="kpi"><b>${fmt(disp,0)}</b><span>jornales disponibles</span></div></div>
    <p class="note">${gente.size ? gente.size : f.operarios.length} personas × ${DIAS_SEM} días.${sin ? ` ${sin} labor${sin>1?"es":""} sin estimación (falta meta o historial).` : ""}${tot > disp ? " <b>La programación supera los jornales disponibles.</b>" : ""}</p>` + vistaOperarios();
}

/* ---------- Plan por operario ---------- */
// Cada operario ve sus labores: primero las de día fijo (por día), después las demás en el orden de prioridad.
function planPorOperario(){
  const conResp = items.filter(it => it.cod && it.resp.length), sinResp = items.filter(it => it.cod && !it.resp.length);
  const nombres = [...new Set(conResp.flatMap(it => it.resp))];
  const grupos = (nombres.length ? nombres : ["Todo el equipo"]).map(n => {
    const mias = items.filter(it => it.cod && (!it.resp.length || it.resp.includes(n)));
    return {n, fijas: mias.filter(it => it.dia).sort((a,b) => DIAS_N.indexOf(a.dia) - DIAS_N.indexOf(b.dia)), prio: mias.filter(it => !it.dia)};
  });
  return grupos;
}
function vistaOperarios(){
  const g = planPorOperario(); if (!items.some(it => it.cod)) return "";
  return `<p class="sub" style="margin-top:14px">Orden de cada operario</p>` + g.map(x => `<p class="note" style="margin:4px 0"><b>${esc(x.n)}:</b> ${
    [...x.fijas.map(it => `📅 ${it.dia}: ${esc(nombreLabor(it, fincaP($("pFinca").value)))}`), ...x.prio.map((it,k) => `${k+1}. ${esc(nombreLabor(it, fincaP($("pFinca").value)))}`)].join(" → ")}</p>`).join("");
}

/* ---------- Copiar, guardar ---------- */
async function copiarAnterior(){
  const fi = $("pFinca").value; if (!fi) return estado("Primero elija la finca.", "bad");
  if (items.length && !confirmar("Esto reemplaza lo que hay en esta semana por la programación de la semana anterior. ¿Continuar?")) return;
  const ant = masDias($("pSemana").value, -7);
  const b = $("pCopiar"); b.disabled = true;
  const r = await leerRemoto(ant, fi);
  b.disabled = false;
  const src = (r && r.items.length) ? r.items : ((locales()[ant + "|" + fi] || {}).items || []);
  if (!src.length) return estado(`No hay programación guardada para la semana del ${rotSemana(ant)}.`, "bad");
  items = JSON.parse(JSON.stringify(src)); pintar(); guardarLocal();
  estado(`Copiada la semana del ${rotSemana(ant)}. Ajuste y toque Guardar.`, "ok");
}
function validar(){
  if (!$("pFinca").value) return "Elija la finca.";
  if (!items.length) return "Agregue al menos una labor.";
  const i = items.findIndex(it => !it.cod); if (i >= 0) return `Prioridad ${i+1}: elija la labor.`;
  return "";
}
async function guardar(){
  const err = validar(); if (err) return estado(err, "bad");
  guardarLocal(true);
  if (!CONFIG.PROG_URL) return estado("Guardado en este celular ✓ (la hoja de programación aún no está conectada).", "ok");
  if (!navigator.onLine) return estado("Guardado en este celular ✓. Sin señal: toque Guardar otra vez cuando haya internet.", "mid");
  const b = $("pGuardar"); b.disabled = true; b.textContent = "Guardando…";
  try{
    const f = fincaP($("pFinca").value);
    const fila = (it, i) => ({...codificar(it, f.mixto ? i+1 : 0), prioridad: i+1, labor: (labP(it.cod)||{}).n || "", jornales: (jornales(it)||{}).j ? +jornales(it).j.toFixed(1) : ""});
    const envios = f.mixto
      ? [PROPIO, OTRO.cultivo].map(c => ({cultivo: c, items: items.map(fila).filter(x => cultivoDe(x.cod) === c)}))
      : [{cultivo: f.cultivo, items: items.map(fila)}];
    for (const e of envios){
      const body = {accion:"guardar", clave: claveSup, cultivo: e.cultivo, finca: f.nombre, semana: $("pSemana").value, lider: $("pLider").value, items: e.items};
      const j = await (await fetch(CONFIG.PROG_URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify(body)})).json();
      if (!j.ok) throw new Error(j.error || "error");
    }
    guardarLocal(false); estado(fincaP($("pFinca").value).mixto ? `Guardado ✓ ${items.filter(it=>cultivoDe(it.cod)===PROPIO).length} de ${PROPIO.toLowerCase()} en su hoja y ${items.filter(it=>cultivoDe(it.cod)!==PROPIO).length} de ${OTRO.cultivo.toLowerCase()} en la suya.` : `Guardado en la hoja ✓ (${items.length} labores).`, "ok");
  }catch(e){ estado(e.message === "clave" ? "La hoja de programación no reconoce la clave del candado." : "No se pudo guardar en la hoja. Quedó guardado en este celular; intente otra vez.", "bad"); }
  finally{ b.disabled = false; b.textContent = "Guardar programación"; }
}

/* ---------- Imagen para WhatsApp ---------- */
function envolver(ctx, txt, ancho){
  const out = []; String(txt).split("\n").forEach(par => { let lin = ""; par.split(" ").forEach(w => { const t = lin ? lin + " " + w : w; if (ctx.measureText(t).width > ancho && lin){ out.push(lin); lin = w; } else lin = t; }); out.push(lin); });
  return out;
}
const COLORES_P = ["#C62828","#EF6C00","#F9A825","#2E7D32","#1565C0","#6A1B9A","#546E7A"];
const colorP = i => COLORES_P[Math.min(i, COLORES_P.length - 1)];
function rrect(ctx, x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x+r, y); ctx.arcTo(x+w, y, x+w, y+h, r); ctx.arcTo(x+w, y+h, x, y+h, r); ctx.arcTo(x, y+h, x, y, r); ctx.arcTo(x, y, x+w, y, r); ctx.closePath(); }
function dibujar(){
  const f = fincaP($("pFinca").value), sem = $("pSemana").value;
  const W = 1080, M = 56, PAD = 44, color = getComputedStyle(document.documentElement).getPropertyValue("--green").trim() || "#2f6b3a";
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d");
  const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  const ANCHO = W - M*2 - PAD - 30, GAP = 66, FIJO = "#6A1B9A";
  // 1) armar la lista de elementos a dibujar
  const tarjeta = (it, badge, bcolor, nota) => {
    ctx.font = `700 38px ${FONT}`; const tit = envolver(ctx, nombreLabor(it, f), ANCHO);
    ctx.font = `400 28px ${FONT}`;
    const det = [];
    const lt = lotesDe(f, it); if (it.lotes.length) det.push("📍 " + ((lt.length && it.lotes.length === lt.length) ? "Todos los lotes" : it.lotes.join(", ")));
    if (Number(it.meta) > 0) det.push("🎯 Meta semana: " + fmt(Number(it.meta), Number(it.meta) % 1 ? 1 : 0) + " " + (it.unidad || ""));
    const otros = it.resp.filter(r => r !== nota); if (otros.length) det.push("🤝 Con: " + otros.join(", "));
    if (it.ind) det.push("📝 " + it.ind);
    const lineas = det.map(t => envolver(ctx, t, ANCHO));
    return {t:"card", tit, lineas, badge, bcolor, h: 24 + 48 + 14 + tit.length * 46 + lineas.reduce((s, a) => s + a.length * 38, 0) + 22};
  };
  const els = [];
  planPorOperario().forEach((g, gi) => {
    els.push({t:"op", n:g.n, h:(gi ? 96 : 70)});
    g.fijas.forEach(it => els.push(tarjeta(it, `📅 ${it.dia.toUpperCase()} — PRIMERO ESE DÍA`, FIJO, g.n)));
    if (g.fijas.length && g.prio.length) els.push({t:"txt", s:"Los demás días, y al terminar la labor del día fijo:", h:58});
    g.prio.forEach((it, k) => {
      const c = tarjeta(it, `PRIORIDAD ${k+1}`, colorP(k), g.n); c.start = k === 0; els.push(c);
      if (k < g.prio.length - 1) els.push({t:"arrow", s:`Al terminar la prioridad ${k+1}, seguir con la ${k+2}`, h:GAP});
    });
  });
  const HEAD = 290, FOOT = 170, H = HEAD + els.reduce((s, e) => s + e.h, 0) + FOOT;
  cv.width = W; cv.height = H;
  // 2) pintar
  ctx.fillStyle = "#f4f6f2"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = color; ctx.fillRect(0, 0, W, 210);
  ctx.fillStyle = "#fff"; ctx.font = `600 30px ${FONT}`; ctx.fillText(`${CONFIG.EMPRESA || ""} · ${f.cultivo}`.toUpperCase(), M, 62);
  ctx.font = `800 60px ${FONT}`; ctx.fillText(f.nombre, M, 132);
  ctx.font = `500 32px ${FONT}`; ctx.fillText(`Programación semana del ${rotSemana(sem)}` + ($("pLider").value ? ` · Líder: ${$("pLider").value}` : ""), M, 182);
  ctx.fillStyle = "#1d2a1f"; ctx.font = `700 28px ${FONT}`;
  ctx.fillText("Cada operario sigue su orden: termina una labor y sigue con la otra.", M, 258);
  let y = HEAD;
  els.forEach(e => {
    if (e.t === "op"){
      const yy = y + e.h - 62;
      ctx.fillStyle = "#1d2a1f"; rrect(ctx, M, yy, W - M*2, 54, 14); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = `800 32px ${FONT}`; ctx.fillText("👤 " + e.n.toUpperCase(), M + 22, yy + 39);
    } else if (e.t === "card"){
      const c = e.bcolor, yy = y + 8;
      ctx.fillStyle = "#fff"; ctx.strokeStyle = c; ctx.lineWidth = 4; rrect(ctx, M, yy, W - M*2, e.h - 8, 22); ctx.fill(); ctx.stroke();
      ctx.save(); rrect(ctx, M, yy, W - M*2, e.h - 8, 22); ctx.clip(); ctx.fillStyle = c; ctx.fillRect(M, yy, 22, e.h); ctx.restore();
      const x0 = M + PAD;
      ctx.font = `800 28px ${FONT}`; const tw = ctx.measureText(e.badge).width + 40;
      ctx.fillStyle = c; rrect(ctx, x0, yy + 20, tw, 48, 24); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(e.badge, x0 + 20, yy + 54);
      if (e.start){ ctx.fillStyle = c; ctx.font = `700 25px ${FONT}`; ctx.fillText("◀ EMPEZAR AQUÍ", x0 + tw + 16, yy + 53); }
      let ty = yy + 20 + 48 + 14 + 36;
      ctx.fillStyle = "#1d2a1f"; ctx.font = `700 38px ${FONT}`; e.tit.forEach(t => { ctx.fillText(t, x0, ty); ty += 46; });
      ctx.fillStyle = "#3d4a3f"; ctx.font = `400 28px ${FONT}`; e.lineas.forEach(a => a.forEach(t => { ctx.fillText(t, x0, ty); ty += 38; }));
    } else if (e.t === "arrow"){
      const cx = M + 70;
      ctx.strokeStyle = "#8a958b"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, y + 12); ctx.lineTo(cx, y + e.h - 18); ctx.stroke();
      ctx.fillStyle = "#8a958b"; ctx.beginPath(); ctx.moveTo(cx - 15, y + e.h - 22); ctx.lineTo(cx + 15, y + e.h - 22); ctx.lineTo(cx, y + e.h - 2); ctx.closePath(); ctx.fill();
      ctx.font = `600 26px ${FONT}`; ctx.fillStyle = "#5f6d61"; ctx.fillText(e.s, cx + 32, y + e.h/2 + 12);
    } else if (e.t === "txt"){
      ctx.font = `700 27px ${FONT}`; ctx.fillStyle = "#5f6d61"; ctx.fillText(e.s, M + 4, y + 42);
    }
    y += e.h;
  });
  ctx.fillStyle = "#5f6d61"; ctx.font = `500 26px ${FONT}`;
  envolver(ctx, "No se empieza una prioridad nueva hasta terminar la anterior, salvo que el líder indique otra cosa. Las labores con día fijo se hacen primero ese día. Registre cada día en la app lo que hizo.", W - M*2).forEach((t, k) => ctx.fillText(t, M, y + 56 + k*36));
  return cv;
}
async function compartirImagen(){
  const err = validar(); if (err) return estado(err, "bad");
  guardarLocal();
  const cv = dibujar(), f = $("pFinca").value, sem = $("pSemana").value;
  const nombre = `Programacion_${f.replace(/\s+/g,"_")}_${sem}.png`;
  const blob = await new Promise(r => cv.toBlob(r, "image/png"));
  const file = new File([blob], nombre, {type:"image/png"});
  try{
    if (navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:`Programación ${f}`}); return estado("Imagen lista ✓", "ok"); }
  }catch(e){ if (e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  $("pVista").innerHTML = `<p class="note">Si no se descargó, mantenga presionada la imagen → Guardar o Compartir.</p><img src="${a.href}" style="width:100%;border-radius:12px;border:1px solid var(--line)">`;
  estado("Imagen descargada ✓. Envíela por WhatsApp desde la galería o descargas.", "ok");
}

window.progMostrar = () => { if (!cargando && $("pFinca").value){ cargando = true; cargar().finally(() => cargando = false); } };
initProg();
})();
