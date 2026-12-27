(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iso = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
  const date = (s) => new Date(s + 'T12:00:00');
  const add = (s, n) => { const f = date(s); f.setDate(f.getDate() + n); return iso(f); };
  const dow = (s) => (date(s).getDay() + 6) % 7;
  const monday = (s) => add(s, -dow(s));
  const diff = (a, b) => Math.round((date(b) - date(a)) / 864e5);
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
  const { dots, line, bars, fmt } = Charts;

  let today = iso(new Date());
  let view = 'hoy', gymDay = dow(today), dietDate = today, progEx = 'mar-2', progTab = 'cuerpo', editing = null;

  /* ---------- cálculos ---------- */
  const metas = () => Object.assign({}, METAS, Store.get('metas') || {});
  const weekNo = (d = today) => Math.floor(diff(INICIO_PLAN, d) / 7) + 1;
  const phase = (w) => (w < 1 ? 'Antes de empezar' : (FASES.find((f) => w >= f[0] && w <= f[1]) || [0, 0, 'Camino'])[2]);
  const plannedRun = (d) => { const w = weekNo(d), k = { 2: 0, 4: 1, 5: 2, 6: 3 }[dow(d)]; return w >= 1 && w <= 25 && k !== undefined ? RUN[w - 1][k] : null; };
  const gymNote = (d) => {
    if (d >= '2027-06-14' && d < CAMINO) return 'Semana previa al Camino: solo torso suave.';
    if (d >= '2027-05-31' && d < '2027-06-14') return 'Descarga de pierna: la mitad de series y sin fallo.';
    if (d >= '2027-04-26' && d < '2027-05-31') return 'Quita una serie a los ejercicios grandes de pierna.';
    return 'Deja 1 a 3 repeticiones en reserva. Cuando llegues al tope de reps, sube peso.';
  };
  const gymId = (d, ex) => `g:${d}:${ex}`;
  const setsOf = (d, ex) => (Store.get(gymId(d, ex)) || {}).sets || [];
  const lastSets = (ex, before) => Store.list('gym').map((r) => r.data).filter((x) => x.ex === ex && x.date < before && x.sets.some((s) => s && s.done))
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const meals = (d) => (Store.get('m:' + d) || {}).done || {};
  const menuFor = (i) => MENU[i].map((m, k) => Object.assign({}, m, Store.get(`menu:${i}:${COMIDAS[k][0]}`) || {}));

  // Sesión de gym = al menos la mitad de las series de una rutina ese día. Cada carrera o caminata también cuenta.
  function sessions() {
    const out = [], byDate = {};
    Store.list('gym').forEach((r) => {
      const { date: d, ex, sets } = r.data, i = RUTINA.findIndex((x) => x.ex.some((e) => e.id === ex));
      if (i < 0) return;
      const k = d + '|' + i;
      byDate[k] = (byDate[k] || 0) + sets.filter((s) => s && s.done).length;
    });
    Object.entries(byDate).forEach(([k, n]) => { const [d, i] = k.split('|'); if (n * 2 >= RUTINA[i].ex.reduce((s, e) => s + e.sets, 0)) out.push({ d, tipo: 'gym' }); });
    Store.list('run').forEach((r) => out.push({ d: r.data.date, tipo: 'run' }));
    return out;
  }
  function weekCounts() { const c = {}; sessions().forEach((s) => { const w = monday(s.d); c[w] = (c[w] || 0) + 1; }); return c; }
  function streak() {
    const c = weekCounts(); let w = monday(today), n = (c[w] || 0) >= 3 ? 1 : 0;
    for (w = add(w, -7); (c[w] || 0) >= 3; w = add(w, -7)) n++;
    return { weeks: n, now: c[monday(today)] || 0 };
  }

  /* ---------- vistas ---------- */
  const card = (cls, html) => `<section class="card ${cls}">${html}</section>`;
  const statusText = () => {
    const s = Store.state.status, p = Store.pending();
    if (!Store.configured()) return ['Solo en este dispositivo', 'off'];
    if (!Store.user()) return ['Sin iniciar sesión', 'off'];
    if (!navigator.onLine || s === 'offline') return [`Sin internet · ${p} por subir`, 'off'];
    if (s === 'error') return ['Error al sincronizar', 'bad'];
    return p ? [`${p} por subir`, 'off'] : ['Sincronizado', 'ok'];
  };

  function vHoy() {
    const d = today, i = dow(d), r = RUTINA[i], st = streak(), w = weekNo(), run = plannedRun(d);
    const total = r.ex.reduce((s, e) => s + e.sets, 0), done = r.ex.reduce((s, e) => s + setsOf(d, e.id).filter((x) => x && x.done).length, 0);
    const md = meals(d), menu = menuFor(i), eaten = menu.filter((_, k) => md[COMIDAS[k][0]]);
    const left = Math.max(0, diff(today, CAMINO));
    return card('hero', `<p class="eyebrow">Camino de Santiago · 157 km</p><div class="big">${dots(left, 66)}<span>días para salir</span></div>
        <p>${w < 1 ? `El plan de running empieza el ${fmt(INICIO_PLAN)}` : w > 25 ? 'Buen Camino' : `Semana ${w} de 25 · ${phase(w)}`}</p>
        <div class="progress" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, w - 1) * 4)}%"></i></div>`) +
      card('stat', `<p class="eyebrow">Racha</p>${dots(st.weeks, 36)}<p>${st.weeks === 1 ? 'semana' : 'semanas'} · ${Math.min(st.now, 3)}/3 sesiones esta semana</p>`) +
      card('gym tap', `<button class="cover" data-go="gym" data-today="1"><p class="eyebrow">Gym de hoy</p><h2>${r.titulo}</h2><p>${total ? `${done} de ${total} series` : 'Recupera y duerme 7 a 9 horas'}</p></button>`) +
      card('run tap', `<button class="cover" data-go="running"><p class="eyebrow">Running</p><h2>${run || 'Sin salida hoy'}</h2><p>${Store.list('run').some((x) => x.data.date === d) ? 'Registrado ✓' : run ? 'Toca para registrar' : 'Puedes registrar una extra'}</p></button>`) +
      card('diet tap', `<button class="cover" data-go="dieta"><p class="eyebrow">Comidas de hoy</p><h2>${eaten.length} de 5</h2><p>${eaten.reduce((s, m) => s + m.kcal, 0)} de ${menu.reduce((s, m) => s + m.kcal, 0)} kcal</p></button>`) +
      card('tap', `<button class="cover" data-go="progreso"><p class="eyebrow">Progreso · peso</p>${line(bodyPoints('kg'), { unit: 'kg' })}</button>`);
  }

  function vGym() {
    const r = RUTINA[gymDay], d = today;
    const chips = `<nav class="chips">${RUTINA.map((x, i) => `<button data-gymday="${i}" aria-pressed="${i === gymDay}">${x.dia.slice(0, 3)}</button>`).join('')}</nav>`;
    if (!r.ex.length) return chips + card('gym', `<h2>Descanso</h2><p>Hoy toca recuperar. Elige otro día arriba si vas a entrenar.</p>`);
    const mov = !!(Store.get(`mov:${d}:${gymDay}`) || {}).done;
    return chips + card('gym head', `<p class="eyebrow">${fmt(d)}</p><h2>${r.titulo}</h2><p>${gymNote(d)}</p>
      <label class="check"><input type="checkbox" data-mov ${mov ? 'checked' : ''}> ${r.mov}, 5 a 8 min</label>`) +
      r.ex.map((e) => {
        const cur = setsOf(d, e.id), prev = lastSets(e.id, d);
        const rows = Array.from({ length: e.sets }, (_, k) => {
          const c = cur[k] || {}, p = prev ? prev.sets[k] || prev.sets.filter(Boolean).slice(-1)[0] : null;
          const kg = c.kg ?? p?.kg ?? PESOS_INICIALES[e.id] ?? '', reps = c.reps ?? p?.reps ?? '';
          return `<div class="set ${c.done ? 'done' : ''}" data-ex="${e.id}" data-set="${k}"><b>${k + 1}</b>
            <input inputmode="decimal" aria-label="Peso serie ${k + 1}" data-f="kg" value="${esc(kg)}" placeholder="kg">
            <input inputmode="numeric" aria-label="Repeticiones serie ${k + 1}" data-f="reps" value="${esc(reps)}" placeholder="reps">
            <button data-done aria-pressed="${!!c.done}" aria-label="Serie ${k + 1} hecha">✓</button></div>`;
        }).join('');
        const before = prev ? `Última vez (${fmt(prev.date)}): ` + prev.sets.filter((s) => s && s.done).map((s) => `${s.kg ?? '—'}×${s.reps ?? '—'}`).join(' · ') : 'Primer registro';
        return card('gym ex', `<h3>${e.name}</h3><p class="sub">${e.sets} × ${e.reps} · ${e.unit}</p><p class="sub">${before}</p>${rows}`);
      }).join('') + `<button class="fab" data-timer>⏱ Descanso 3 min</button>`;
  }

  const pace = (min, km) => { if (!km || !min) return '—'; const s = Math.round(min * 60 / km); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /km`; };
  const clock = (min) => { const s = Math.round(min * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  function vRunning() {
    const w = Math.min(25, Math.max(1, weekNo())), plan = RUN[w - 1], start = add(INICIO_PLAN, (w - 1) * 7);
    const logs = Store.list('run').sort((a, b) => b.data.date.localeCompare(a.data.date));
    return card('run head', `<p class="eyebrow">Semana ${w} · ${phase(w)} · desde ${fmt(start)}</p>
        ${['Miércoles', 'Viernes', 'Sábado', 'Domingo'].map((n, k) => plan[k] ? `<div class="row"><span>${n}</span><strong>${plan[k]}</strong></div>` : '').join('')}
        <details><summary>Ritmos y reglas</summary><p>Suave: ritmo de tu 5 km + 60 a 90 s/km. Tempo: + 20 a 30 s/km. Series: ritmo de 5 km. Caminata: 4,5 a 5 km/h. No alargues una carrera más de 10 % sobre la más larga de los últimos 30 días.</p></details>
        <details><summary>Ver las 25 semanas</summary>${RUN.map((p, i) => `<p><b>${i + 1} · ${fmt(add(INICIO_PLAN, i * 7))}</b><br>${p.join(' · ')}</p>`).join('')}</details>`) +
      card('run', `<h3>Registrar salida</h3><form id="f-run">
        <label>Fecha<input type="date" name="date" value="${today}" max="${today}" required></label>
        <label>Tipo<select name="type"><option value="correr">Correr</option><option value="caminar">Caminar</option><option value="prueba">Prueba 5 km</option></select></label>
        <label>Distancia (km)<input name="km" inputmode="decimal" required></label>
        <label>Tiempo (min:seg o minutos)<input name="time" placeholder="31:40" required></label>
        <label>Esfuerzo<select name="effort"><option value="1">1 · Muy fácil</option><option value="2">2 · Fácil</option><option value="3" selected>3 · Medio</option><option value="4">4 · Duro</option><option value="5">5 · Máximo</option></select></label>
        <label>Nota<input name="note" maxlength="200"></label>
        <button class="primary">Guardar salida</button></form>`) +
      card('run', `<h3>Historial</h3>${logs.length ? logs.map(({ id, data: x }) => `<div class="row log"><span><b>${fmt(x.date)}</b> · ${esc(x.type)} · esfuerzo ${esc(x.effort)}<br>${esc(x.km)} km · ${clock(x.min)} · ${pace(x.min, x.km)}${x.note ? `<br><em>${esc(x.note)}</em>` : ''}</span><button data-del="${esc(id)}" aria-label="Borrar salida del ${fmt(x.date)}">✕</button></div>`).join('') : '<p class="vacio">Todavía no hay salidas registradas.</p>'}`);
  }

  function vDieta() {
    const i = dow(dietDate), menu = menuFor(i), md = meals(dietDate), mon = monday(dietDate);
    const sum = (k, only) => menu.reduce((s, m, j) => s + (!only || md[COMIDAS[j][0]] ? Number(m[k]) || 0 : 0), 0);
    return `<nav class="chips">${RUTINA.map((x, k) => `<button data-diet="${add(mon, k)}" aria-pressed="${add(mon, k) === dietDate}">${x.dia.slice(0, 3)}<b>${date(add(mon, k)).getDate()}</b></button>`).join('')}</nav>` +
      card('diet head', `<p class="eyebrow">${RUTINA[i].dia} ${fmt(dietDate)}</p><div class="big">${dots(sum('kcal', true), 46)}<span>de ${sum('kcal')} kcal</span></div><p>Proteína ${sum('prot', true)} de ${sum('prot')} g · valores aproximados</p>
        <div class="progress" aria-hidden="true"><i style="width:${sum('kcal', true) / (sum('kcal') || 1) * 100}%"></i></div>`) +
      menu.map((m, k) => {
        const [key, name] = COMIDAS[k], ed = editing === `${i}:${key}`;
        return card(`diet meal ${md[key] ? 'done' : ''}`, ed ? `<form class="f-menu" data-key="${i}:${key}"><h3>${name} de los ${RUTINA[i].dia.toLowerCase()}</h3>
            <label>Comida<textarea name="txt" rows="3" required>${esc(m.txt)}</textarea></label>
            <label>Calorías<input name="kcal" inputmode="numeric" value="${m.kcal}" required></label>
            <label>Proteína (g)<input name="prot" inputmode="numeric" value="${m.prot}" required></label>
            <button class="primary">Guardar comida</button> <button type="button" data-cancel>Cancelar</button></form>`
          : `<div class="mealrow"><button class="mealcheck" data-meal="${key}" aria-pressed="${!!md[key]}" aria-label="${name} comido">✓</button>
            <div><h3>${name} <small>${m.kcal} kcal · ${m.prot} g</small></h3><p>${esc(m.txt)}</p></div>
            <button data-edit="${i}:${key}" aria-label="Editar ${name}">✎</button></div>`);
      }).join('');
  }

  const bodyPoints = (f) => Store.list('body').map((r) => ({ d: r.data.date, v: r.data[f] })).filter((p) => p.v != null).sort((a, b) => a.d.localeCompare(b.d));
  const goalLine = (from, to) => [{ d: '2026-12-26', v: from }, { d: metas().fecha, v: to }];

  function vProgreso() {
    const tabs = `<nav class="chips">${[['cuerpo', 'Cuerpo'], ['cargas', 'Cargas'], ['run', 'Running'], ['habito', 'Constancia']].map(([k, n]) => `<button data-prog="${k}" aria-pressed="${progTab === k}">${n}</button>`).join('')}</nav>`;
    const g = metas();
    if (progTab === 'cuerpo') {
      const t = Store.get('w:' + today) || {};
      return tabs + card('', `<h3>Registrar medidas</h3><form id="f-body">
          <label>Fecha<input type="date" name="date" value="${today}" max="${today}" required></label>
          <label>Peso (kg)<input name="kg" inputmode="decimal" value="${t.kg ?? ''}"></label>
          <label>Cintura (cm)<input name="cintura" inputmode="decimal" value="${t.cintura ?? ''}"></label>
          <button class="primary">Guardar medidas</button></form>`) +
        card('gym', `<h3>Peso corporal</h3>${line(bodyPoints('kg'), { unit: 'kg', goal: goalLine(57, g.peso) })}`) +
        card('run', `<h3>Cintura</h3>${line(bodyPoints('cintura'), { unit: 'cm' })}`) +
        card('', `<h3>Medidas guardadas</h3>${Store.list('body').sort((a, b) => b.data.date.localeCompare(a.data.date)).slice(0, 12).map(({ id, data: x }) => `<div class="row log"><span>${fmt(x.date)} · ${x.kg ?? '—'} kg · ${x.cintura ?? '—'} cm</span><button data-del="${id}" aria-label="Borrar medida del ${fmt(x.date)}">✕</button></div>`).join('') || '<p class="vacio">Sin medidas todavía.</p>'}`);
    }
    if (progTab === 'cargas') {
      const all = RUTINA.flatMap((r) => r.ex.map((e) => [e, r.dia]));
      const ex = all.find(([e]) => e.id === progEx)[0];
      const hist = Store.list('gym').map((r) => r.data).filter((x) => x.ex === progEx).sort((a, b) => a.date.localeCompare(b.date))
        .map((x) => ({ d: x.date, s: x.sets.filter((s) => s && s.done && s.kg != null) })).filter((x) => x.s.length);
      const top = hist.map((x) => ({ d: x.d, v: Math.max(...x.s.map((s) => s.kg)) }));
      const rm = hist.map((x) => ({ d: x.d, v: Math.max(...x.s.map((s) => s.reps ? s.kg * (1 + s.reps / 30) : 0)) })).filter((p) => p.v);
      const meta = METAS_EJ[progEx];
      return tabs + card('gym', `<label>Ejercicio<select id="sel-ex">${all.map(([e, d]) => `<option value="${e.id}" ${e.id === progEx ? 'selected' : ''}>${e.name} (${d})</option>`).join('')}</select></label>
          <h3>Peso máximo por sesión</h3>${line(top, { unit: ex.unit, goal: meta ? goalLine(meta[1], g[meta[0]]) : null })}`) +
        (ex.unit === 'kg de ayuda' ? card('gym', '<p>En fondos asistidos, menos ayuda significa que estás más fuerte.</p>')
          : card('gym', `<h3>1RM estimado</h3>${line(rm, { unit: 'kg' })}<p class="sub">Fórmula de Epley. Es una estimación, menos fiable por encima de 10 reps.</p>`));
    }
    if (progTab === 'run') {
      const runs = Store.list('run').map((r) => r.data).sort((a, b) => a.date.localeCompare(b.date));
      const weeks = Array.from({ length: 8 }, (_, k) => add(monday(today), (k - 7) * 7));
      const km = weeks.map((w) => ({ label: fmt(w).replace('.', ''), v: runs.filter((x) => monday(x.date) === w).reduce((s, x) => s + x.km, 0) }));
      const five = runs.filter((x) => x.type === 'prueba').map((x) => ({ d: x.date, v: x.min }));
      const walk = runs.filter((x) => x.type === 'caminar').map((x) => ({ d: x.date, v: x.km }));
      return tabs + card('run', `<h3>Km por semana</h3>${bars(km, { unit: 'km' })}`) +
        card('run', `<h3>Ritmo al correr</h3>${line(runs.filter((x) => x.type !== 'caminar').map((x) => ({ d: x.date, v: x.min / x.km })), { unit: 'min/km (decimal)' })}<p class="sub">Más bajo es más rápido.</p>`) +
        card('run', `<h3>Prueba de 5 km</h3>${line(five, { unit: 'min', goal: five.length ? [five[0], { d: g.fecha, v: five[0].v * (1 - g.cinco / 100) }] : null })}<p class="sub">Meta: ${g.cinco} % menos que tu primera prueba.</p>`) +
        card('run', `<h3>Caminatas</h3>${line(walk, { unit: 'km' })}<p class="sub">Meta: ${g.caminata} km en un día.</p>`);
    }
    const c = weekCounts(), st = streak();
    const weeks = Array.from({ length: 8 }, (_, k) => add(monday(today), (k - 7) * 7));
    const comidas = weeks.map((w) => ({ label: fmt(w).replace('.', ''), v: Array.from({ length: 7 }, (_, k) => Object.values(meals(add(w, k))).filter(Boolean).length).reduce((a, b) => a + b, 0) }));
    return tabs + card('hero', `<p class="eyebrow">Racha actual</p><div class="big">${dots(st.weeks, 60)}<span>semanas con 3 o más sesiones</span></div>`) +
      card('gym', `<h3>Sesiones por semana</h3>${bars(weeks.map((w) => ({ label: fmt(w).replace('.', ''), v: c[w] || 0 })), { max: 9, unit: 'sesiones' })}<p class="sub">Gym cuenta al completar la mitad de las series. Cada salida también suma.</p>`) +
      card('diet', `<h3>Comidas cumplidas por semana</h3>${bars(comidas, { max: 35, unit: 'comidas' })}<p class="sub">De 35 posibles.</p>`);
  }

  function vAjustes() {
    const g = metas(), u = Store.user();
    const field = (k, n) => `<label>${n}<input name="${k}" inputmode="decimal" value="${g[k]}" required></label>`;
    return card('', `<h3>Cuenta y sincronización</h3>${!Store.configured() ? '<p>Falta conectar la base de datos. Sigue los pasos del archivo README. Mientras tanto, todo se guarda en este dispositivo.</p>'
        : u ? `<p>Sesión: ${esc(u.email)}</p><button class="primary" data-sync>Sincronizar ahora</button> <button data-logout>Cerrar sesión</button>${Store.state.error ? `<p class="sub">Detalle: ${esc(Store.state.error)}</p>` : ''}`
        : '<p>Entra para ver tus datos en el teléfono y el computador.</p><button class="primary" data-login>Entrar con Google</button>'}${Store.state.problem ? `<p role="alert"><b>${esc(Store.state.problem)}</b></p>` : ''}`) +
      card('', `<h3>Metas de junio</h3><form id="f-goals"><label>Fecha meta<input type="date" name="fecha" value="${g.fecha}" required></label>
        ${field('peso', 'Peso corporal (kg)')}${field('banca', 'Press de banca (kg)')}${field('rumano', 'Peso muerto rumano (kg)')}${field('laterales', 'Vuelos laterales (kg)')}${field('curl', 'Curl por mancuerna (kg)')}${field('cinco', 'Mejora en 5 km (%)')}${field('caminata', 'Caminata más larga (km)')}
        <button class="primary">Guardar metas</button></form>`) +
      card('', `<h3>Alarma de descanso en iPhone</h3><p>Crea en la app Atajos un atajo llamado <b>Descanso</b> con la acción <b>Iniciar temporizador</b> de 3 minutos. El botón de descanso lo ejecuta y suena aunque salgas de la web.</p><button data-timer>Probar descanso</button>`) +
      card('', `<h3>Copia de seguridad</h3><button data-export>Descargar copia</button><label>Restaurar copia<input type="file" id="f-import" accept="application/json"></label>`);
  }

  const VIEWS = { hoy: [vHoy, 'Hoy'], gym: [vGym, 'Gym'], running: [vRunning, 'Running'], dieta: [vDieta, 'Dieta'], progreso: [vProgreso, 'Progreso'], ajustes: [vAjustes, 'Ajustes'] };
  function status() { const [t, c] = statusText(); const el = $('#sync'); el.textContent = t; el.className = 'sync ' + c; }
  function render() {
    const open = [...document.querySelectorAll('main details')].map((d) => d.open);
    $('main').innerHTML = VIEWS[view][0]();
    document.querySelectorAll('main details').forEach((d, i) => { d.open = !!open[i]; });
    $('main').dataset.view = view;
    $('#title').textContent = VIEWS[view][1];
    document.body.dataset.area = { gym: 'gym', running: 'run', dieta: 'diet' }[view] || '';
    document.querySelectorAll('[data-nav]').forEach((b) => b.setAttribute('aria-current', b.dataset.nav === view ? 'page' : 'false'));
    status();
  }
  const go = (v) => { view = v; editing = null; render(); scrollTo(0, 0); };
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }

  /* ---------- cronómetro ---------- */
  let end = 0, tick = null, audio = null, wake = null;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  function beep() {
    if (!audio) return;
    [0, .35, .7, 1.05].forEach((t) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; g.gain.value = .5; o.connect(g); g.connect(audio.destination);
      o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .22);
    });
    navigator.vibrate?.([300, 100, 300]);
  }
  function stopTimer() { clearInterval(tick); tick = null; end = 0; $('#timer').hidden = true; wake?.release().catch(() => {}); wake = null; }
  function paintTimer() {
    const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    $('#timer-time').innerHTML = dots(`${Math.floor(s / 60)}.${String(s % 60).padStart(2, '0')}`, 38);
    if (!s && tick) { clearInterval(tick); tick = null; $('#timer-label').textContent = 'Siguiente serie'; beep(); }
  }
  function startTimer() {
    clearInterval(tick); end = Date.now() + 180000; $('#timer').hidden = false; $('#timer-label').textContent = 'Descanso';
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
    tick = setInterval(paintTimer, 250); paintTimer();
    navigator.wakeLock?.request('screen').then((w) => { wake = w; }).catch(() => {});
    if (isIOS) location.href = 'shortcuts://run-shortcut?name=Descanso';
  }

  /* ---------- eventos ---------- */
  function saveSet(row, toggle) {
    const ex = row.dataset.ex, k = +row.dataset.set, d = today;
    const sets = setsOf(d, ex).slice();
    for (let i = 0; i <= k; i++) sets[i] = sets[i] || null;
    const kg = num(row.querySelector('[data-f=kg]').value), reps = num(row.querySelector('[data-f=reps]').value);
    const done = toggle ? !(sets[k] && sets[k].done) : !!(sets[k] && sets[k].done);
    sets[k] = { kg, reps, done };
    Store.put(gymId(d, ex), 'gym', { date: d, ex, sets });
    row.classList.toggle('done', done); row.querySelector('[data-done]').setAttribute('aria-pressed', done);
    status();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.nav) { if (d.nav === 'gym') gymDay = dow(today); if (d.nav === 'dieta') dietDate = today; go(d.nav); }
    else if (d.go) { if (d.today) gymDay = dow(today); dietDate = today; go(d.go); }
    else if (d.gymday !== undefined) { gymDay = +d.gymday; render(); }
    else if (d.done !== undefined) saveSet(b.closest('.set'), true);
    else if (d.diet) { dietDate = d.diet; editing = null; render(); }
    else if (d.meal) {
      if (dietDate > today) return toast('Ese día aún no ha llegado');
      const done = Object.assign({}, meals(dietDate)); done[d.meal] = !done[d.meal];
      Store.put('m:' + dietDate, 'meal', { date: dietDate, done }); render();
    }
    else if (d.edit) { editing = d.edit; render(); }
    else if (d.cancel !== undefined) { editing = null; render(); }
    else if (d.prog) { progTab = d.prog; render(); }
    else if (d.del) { if (confirm('¿Borrar este registro?')) { Store.del(d.del); render(); } }
    else if (d.timer !== undefined) startTimer();
    else if (d.stop !== undefined) stopTimer();
    else if (d.login !== undefined) Store.login().then((m) => m && toast(m)).catch((x) => toast(x.message));
    else if (d.logout !== undefined) Store.logout();
    else if (d.sync !== undefined) Store.sync().then(() => { render(); toast(Store.state.error || 'Listo'); });
    else if (d.export !== undefined) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([Store.backup()], { type: 'application/json' }));
      a.download = `ruta157-${today}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.closest('.set')) saveSet(t.closest('.set'), false);
    else if (t.dataset.mov !== undefined) Store.put(`mov:${today}:${gymDay}`, 'mov', { date: today, done: t.checked });
    else if (t.id === 'sel-ex') { progEx = t.value; render(); }
    else if (t.id === 'f-import' && t.files[0]) t.files[0].text().then((x) => { Store.restore(x); toast('Copia restaurada'); }).catch(() => toast('Ese archivo no es una copia válida'));
    else if (t.name === 'date' && t.form.id === 'f-body') { const x = Store.get('w:' + t.value) || {}; t.form.kg.value = x.kg ?? ''; t.form.cintura.value = x.cintura ?? ''; }
  });

  document.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, v = Object.fromEntries(new FormData(f));
    if (f.id === 'f-run') {
      const parts = v.time.trim().split(':').map(num);
      let min = null;
      if (!parts.includes(null)) min = parts.length === 1 ? parts[0] : parts.length === 2 ? parts[0] + parts[1] / 60 : parts.length === 3 ? parts[0] * 60 + parts[1] + parts[2] / 60 : null;
      const km = num(v.km);
      if (!km || !min) return toast('Revisa la distancia y el tiempo');
      const id = 'r:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      Store.put(id, 'run', { date: v.date, type: v.type, km, min, effort: +v.effort, note: v.note.trim() });
      render(); toast('Salida guardada');
    } else if (f.id === 'f-body') {
      const kg = num(v.kg), cintura = num(v.cintura);
      if (!kg && !cintura) return toast('Escribe el peso o la cintura');
      Store.put('w:' + v.date, 'body', { date: v.date, kg: kg || null, cintura: cintura || null });
      render(); toast('Medidas guardadas');
    } else if (f.id === 'f-goals') {
      const o = { fecha: v.fecha };
      for (const k of Object.keys(METAS)) if (k !== 'fecha') { o[k] = num(v[k]); if (o[k] === null) return toast('Revisa los números'); }
      Store.put('metas', 'goals', o); toast('Metas guardadas');
    } else if (f.classList.contains('f-menu')) {
      const kcal = num(v.kcal), prot = num(v.prot);
      if (kcal === null || prot === null) return toast('Revisa calorías y proteína');
      Store.put('menu:' + f.dataset.key, 'menu', { txt: v.txt.trim(), kcal, prot });
      editing = null; render(); toast('Comida guardada');
    }
  });

  // No se redibuja mientras se escribe, para no perder lo escrito
  let stale = false;
  const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && document.activeElement.type !== 'checkbox';
  Store.onChange((kind) => { if (kind === 'status') return status(); if (typing() || editing) { stale = true; status(); } else render(); });
  document.addEventListener('focusout', () => setTimeout(() => { if (stale && !typing() && !editing) { stale = false; render(); } }, 300));
  window.addEventListener('offline', status);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (end) paintTimer();
    if (iso(new Date()) !== today) { today = iso(new Date()); dietDate = today; gymDay = dow(today); render(); }
  });

  render();
  Store.init();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
