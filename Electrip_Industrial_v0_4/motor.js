(function () {
  const $ = id => document.getElementById(id);
  const nf = (n, d = 2) => Number.isFinite(n)
    ? n.toLocaleString('es-ES', { maximumFractionDigits: d }) : '—';

  // ---------- Conversor de potencia ----------
  const W_POR = { W: 1, kW: 1000, CV: 735.49875, HP: 745.69987 };
  const SALIDAS = { W: 'mc-w', kW: 'mc-kw', CV: 'mc-cv', HP: 'mc-hp' };
  const SIS = {
    mono:   { k: 1,            U: 230 },
    tri400: { k: Math.sqrt(3), U: 400 },
    tri230: { k: Math.sqrt(3), U: 230 }
  };

  function convPotencia() {
    const v = parseFloat($('mc-valor').value);
    const u = $('mc-unidad').value;
    const s = SIS[$('mc-sis').value];
    const cos = parseFloat($('mc-cos').value);
    const eta = parseFloat($('mc-eta').value);
    const kUce = (s && cos > 0 && eta > 0) ? s.k * s.U * cos * eta : NaN;

    let pW = NaN, I = NaN;
    if (v >= 0) {
      if (u === 'A') {
        I = v;
        pW = Number.isFinite(kUce) ? v * kUce : NaN;
      } else {
        pW = v * W_POR[u];
        I = Number.isFinite(kUce) ? pW / kUce : NaN;
      }
    }
    Object.keys(SALIDAS).forEach(k => {
      const out = $(SALIDAS[k]);
      if (out) out.textContent = Number.isFinite(pW) ? nf(pW / W_POR[k], 3) + ' ' + k : '—';
    });
    const outA = $('mc-a');
    if (outA) outA.textContent = Number.isFinite(I) ? nf(I, 2) + ' A' : '—';
  }
  // ---------- Par y velocidad ----------
  function parVelocidad() {
    const P = parseFloat($('mp-pot').value);
    const f = parseFloat($('mp-f').value);
    const p = parseFloat($('mp-polos').value);
    const n = parseFloat($('mp-n').value);
    const ns = (f > 0 && p > 0) ? 120 * f / p : NaN;
    const s = (ns > 0 && n >= 0) ? (ns - n) / ns * 100 : NaN;
    const par = (P > 0 && n > 0) ? 9550 * P / n : NaN;
    $('mp-ns').textContent = Number.isFinite(ns) ? nf(ns, 0) + ' rpm' : '—';
    $('mp-s').textContent  = Number.isFinite(s)  ? nf(s, 2) + ' %' : '—';
    $('mp-par').textContent = Number.isFinite(par) ? nf(par, 2) + ' N·m' : '—';
    const msg = $('mp-msg');
    if (msg) msg.textContent = (Number.isFinite(ns) && n > ns)
      ? 'La velocidad nominal no puede superar la síncrona: revisa polos, frecuencia o rpm.'
      : 'ns = 120 · f / polos · s = (ns − n) / ns · Par = 9550 · P(kW) / n(rpm).';
  }

    ['mc-valor', 'mc-unidad', 'mc-sis', 'mc-cos', 'mc-eta'].forEach(id => {
    const el = $(id);
    if (el) { el.addEventListener('input', convPotencia); el.addEventListener('change', convPotencia); }
  });
  ['mp-pot', 'mp-f', 'mp-polos', 'mp-n'].forEach(id => {
    const el = $(id);
    if (el) { el.addEventListener('input', parVelocidad); el.addEventListener('change', parVelocidad); }
  });
  convPotencia();
  parVelocidad();
    // ---------- Corriente de arranque ----------
  function arranque() {
    const P = parseFloat($('ma-pot').value);
    const sisKey = $('ma-sis').value;
    const s = SIS[sisKey];
    const cos = parseFloat($('ma-cos').value);
    const eta = parseFloat($('ma-eta').value);
    const kDir = parseFloat($('ma-k-dir').value);
    const kSuave = parseFloat($('ma-k-suave').value);
    const kVar = parseFloat($('ma-k-var').value);
    const In = (P > 0 && s && cos > 0 && eta > 0)
      ? (P * 1000) / (s.k * s.U * cos * eta) : NaN;
    const fila = (id, k) => {
      const el = $(id);
      if (!el) return;
      el.textContent = (Number.isFinite(In) && k > 0)
        ? nf(In * k, 2) + ' A (' + nf(k, 1) + ' × In)' : '—';
    };
    const inEl = $('ma-in');
    if (inEl) inEl.textContent = Number.isFinite(In) ? nf(In, 2) + ' A' : '—';
    fila('ma-dir', kDir);
    fila('ma-suave', kSuave);
    fila('ma-var', kVar);
    // Estrella-triángulo: 1/3 de la corriente del directo (solo trifásico)
    const yd = $('ma-yd');
    if (yd) yd.textContent = sisKey === 'mono'
      ? 'No aplica en monofásico'
      : (Number.isFinite(In) && kDir > 0
          ? nf(In * kDir / 3, 2) + ' A (' + nf(kDir / 3, 1) + ' × In)' : '—');
  }
  ['ma-pot', 'ma-sis', 'ma-cos', 'ma-eta', 'ma-k-dir', 'ma-k-suave', 'ma-k-var'].forEach(id => {
    const el = $(id);
    if (el) { el.addEventListener('input', arranque); el.addEventListener('change', arranque); }
  });
  arranque();
    // ---------- Protecciones ----------
  const RANGOS_RELE = [
    [0.1, 0.16], [0.16, 0.25], [0.25, 0.4], [0.4, 0.63], [0.63, 1], [1, 1.6],
    [1.6, 2.5], [2.5, 4], [4, 6], [5.5, 8], [7, 10], [9, 13], [12, 18],
    [17, 25], [23, 32], [30, 40], [37, 50], [48, 65], [55, 70], [63, 80]
  ];
  const CALIBRES_MAG = [0.5, 1, 2, 3, 4, 6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
  const CONTACTORES = [9, 12, 18, 25, 32, 40, 50, 65, 80, 95, 115, 150];
  // Umbral magnético mínimo (× calibre) de cada curva
  const CURVAS = [['C', 5], ['D', 10]];

  function protecciones() {
    const P = parseFloat($('mpr-pot').value);
    const s = SIS[$('mpr-sis').value];
    const cos = parseFloat($('mpr-cos').value);
    const eta = parseFloat($('mpr-eta').value);
    const k = parseFloat($('mpr-k').value);
    const In = (P > 0 && s && cos > 0 && eta > 0)
      ? (P * 1000) / (s.k * s.U * cos * eta) : NaN;
    const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
    if (!Number.isFinite(In)) {
      ['mpr-in', 'mpr-rele', 'mpr-mag', 'mpr-cont'].forEach(id => set(id, '—'));
      return;
    }
    set('mpr-in', nf(In, 2) + ' A');

    // Relé térmico: gama que contiene la In
    const rango = RANGOS_RELE.find(r => In >= r[0] && In <= r[1]);
    set('mpr-rele', rango
      ? nf(rango[0], 2) + ' – ' + nf(rango[1], 2) + ' A (ajustar a ' + nf(In, 2) + ' A)'
      : (In < 0.1 ? 'por debajo de las gamas habituales'
                  : 'por encima de 80 A: relé con transformadores de intensidad'));

    // Magnetotérmico: calibre ≥ 1,25 · In y curva que no dispare en el arranque
    const cal = CALIBRES_MAG.find(c => c >= 1.25 * In);
    if (!cal) {
      set('mpr-mag', 'por encima de 125 A: interruptor de caja moldeada');
    } else {
      const Ia = (k > 0 ? k : 6) * In;
      const r = 1.5 * Ia / cal;
      const curva = CURVAS.find(c => c[1] >= r);
      set('mpr-mag', curva
        ? nf(cal, 2) + ' A, curva ' + curva[0]
        : nf(cal, 2) + ' A: la curva D no basta; sube el calibre o usa guardamotor');
    }

    // Contactor AC-3
    const cont = CONTACTORES.find(c => c >= In);
    set('mpr-cont', cont ? nf(cont, 0) + ' A (AC-3)' : 'por encima de 150 A: consulta catálogo');
  }
  ['mpr-pot', 'mpr-sis', 'mpr-cos', 'mpr-eta', 'mpr-k'].forEach(id => {
    const el = $(id);
    if (el) { el.addEventListener('input', protecciones); el.addEventListener('change', protecciones); }
  });
  protecciones();
    // ---------- Compensación del factor de potencia ----------
  const BATERIAS_KVAR = [0.5, 1, 1.5, 2, 2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100];

  function compensacion() {
    const P = parseFloat($('mq-pot').value);
    const eta = parseFloat($('mq-eta').value);
    const sisKey = $('mq-sis').value;
    const s = SIS[sisKey];
    const cos1 = parseFloat($('mq-cos').value);
    const cos2 = parseFloat($('mq-cos-obj').value);
    const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
    const ids = ['mq-pabs', 'mq-qc', 'mq-bat', 'mq-c', 'mq-i1', 'mq-i2', 'mq-max'];
    const ok = P > 0 && eta > 0 && eta <= 1 && s &&
               cos1 > 0 && cos1 <= 1 && cos2 > 0 && cos2 <= 1;
    if (!ok) { ids.forEach(id => set(id, '—')); set('mq-msg', 'Revisa los datos.'); return; }

    const Pabs = P / eta;                                   // kW absorbidos de la red
    set('mq-pabs', nf(Pabs, 3) + ' kW');
    const I1 = (Pabs * 1000) / (s.k * s.U * cos1);
    set('mq-i1', nf(I1, 2) + ' A');

    if (cos2 <= cos1) {
      ['mq-qc', 'mq-bat', 'mq-c', 'mq-i2', 'mq-max'].forEach(id => set(id, '—'));
      set('mq-msg', 'El cos φ que buscas ya se cumple: no hace falta compensar.');
      return;
    }
    const tg = c => Math.tan(Math.acos(c));
    const Qc = Pabs * (tg(cos1) - tg(cos2));                // kVAr
    set('mq-qc', nf(Qc * 1000, 0) + ' var (' + nf(Qc, 3) + ' kVAr)');
    const bat = BATERIAS_KVAR.find(b => b >= Qc);
    set('mq-bat', bat ? nf(bat, 1) + ' kVAr' : 'más de 100 kVAr: batería a medida');

    const w = 2 * Math.PI * 50;
    const Qvar = Qc * 1000;
    if (sisKey === 'mono') {
      set('mq-c', nf(Qvar / (w * s.U * s.U) * 1e6, 2) + ' µF');
    } else {
      set('mq-c', nf(Qvar / (3 * w * s.U * s.U) * 1e6, 2) + ' µF en triángulo · ' +
                  nf(Qvar / (w * s.U * s.U) * 1e6, 2) + ' µF en estrella');
    }
    const I2 = (Pabs * 1000) / (s.k * s.U * cos2);
    set('mq-i2', nf(I2, 2) + ' A');

    // Límite orientativo en bornes: 0,9 · √3 · U · I0, con I0 ≈ 0,4 · In
    const Qmax = 0.9 * s.k * s.U * (0.4 * I1) / 1000;       // kVAr
    set('mq-max', nf(Qmax * 1000, 0) + ' var (' + nf(Qmax, 3) + ' kVAr)');
    set('mq-msg', Qc > Qmax
      ? 'Ojo: Qc supera el máximo orientativo en bornes del motor. Reduce el cos φ objetivo o compensa en cabecera.'
      : 'Qc dentro del máximo orientativo para compensar en bornes.');
  }
  ['mq-pot', 'mq-eta', 'mq-sis', 'mq-cos', 'mq-cos-obj'].forEach(id => {
    const el = $(id);
    if (el) { el.addEventListener('input', compensacion); el.addEventListener('change', compensacion); }
  });
  compensacion();
    // ---------- Coste energético IE1/IE2 frente a IE3/IE4 ----------
  // Rendimiento mínimo (%) a plena carga, 4 polos, 50 Hz (IEC 60034-30-1).
  // Fila: [kW, IE1, IE2, IE3, IE4]
  const RENDIMIENTOS = [
    [0.25, 61.5, 68.5, 73.5, 77.9],
    [0.37, 66.0, 72.7, 77.3, 81.1],
    [0.55, 70.0, 77.1, 80.8, 83.9],
    [0.75, 72.1, 79.6, 82.5, 85.7],
    [1.1,  75.0, 81.4, 84.1, 87.2],
    [1.5,  77.2, 82.8, 85.3, 88.2],
    [2.2,  79.7, 84.3, 86.7, 89.5],
    [3,    81.5, 85.5, 87.7, 90.4],
    [4,    83.1, 86.6, 88.6, 91.1],
    [5.5,  84.7, 87.7, 89.6, 91.9],
    [7.5,  86.0, 88.7, 90.4, 92.6],
    [11,   87.6, 89.8, 91.4, 93.3],
    [15,   88.7, 90.6, 92.1, 93.9],
    [18.5, 89.3, 91.2, 92.6, 94.2],
    [22,   89.9, 91.6, 93.0, 94.5],
    [30,   90.7, 92.3, 93.6, 94.9],
    [37,   91.2, 92.7, 93.9, 95.2],
    [45,   91.7, 93.1, 94.2, 95.4],
    [55,   92.1, 93.5, 94.6, 95.7],
    [75,   92.7, 94.0, 95.0, 96.0],
    [90,   93.0, 94.2, 95.2, 96.1]
  ];
  const COL_CLASE = { IE1: 1, IE2: 2, IE3: 3, IE4: 4 };

  // η de la clase para la fila de potencia normalizada inmediatamente inferior
  function etaClase(clase, P) {
    const col = COL_CLASE[clase];
    let fila = null;
    RENDIMIENTOS.forEach(r => { if (r[0] <= P) fila = r; });
    return (fila && col) ? fila[col] / 100 : NaN;
  }

  function autoEta() {
    const P = parseFloat($('me-pot').value);
    [['me-cl-act', 'me-eta-act'], ['me-cl-nue', 'me-eta-nue']].forEach(([c, e]) => {
      const el = $(e);
      if (!el || el.dataset.manual) return;
      const v = etaClase($(c).value, P);
      el.value = Number.isFinite(v) ? v.toFixed(3) : '';
    });
  }

  function costeEnergetico() {
    const P = parseFloat($('me-pot').value);
    const carga = parseFloat($('me-carga').value) / 100;
    const h = parseFloat($('me-horas').value);
    const precio = parseFloat($('me-precio').value);
    const anios = parseFloat($('me-anios').value);
    const sobre = parseFloat($('me-sobre').value) || 0;
    const e1 = parseFloat($('me-eta-act').value);
    const e2 = parseFloat($('me-eta-nue').value);
    const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
    const ids = ['me-e1', 'me-e2', 'me-dk', 'me-de', 'me-vida', 'me-amort'];
    const ok = P > 0 && carga > 0 && carga <= 1 && h > 0 && precio >= 0 && anios > 0 &&
               e1 > 0 && e1 <= 1 && e2 > 0 && e2 <= 1;
    if (!ok) {
      ids.forEach(id => set(id, '—'));
      set('me-msg', (P > 0 && !(e1 > 0 && e2 > 0))
        ? 'Introduce el rendimiento (η) de los dos motores: por debajo de 0,75 kW no hay valor automático.'
        : 'Revisa los datos.');
      return;
    }
    const kwh1 = P * carga / e1 * h;
    const kwh2 = P * carga / e2 * h;
    const dk = kwh1 - kwh2;
    const de = dk * precio;
    set('me-e1', nf(kwh1, 0) + ' kWh · ' + nf(kwh1 * precio, 0) + ' €');
    set('me-e2', nf(kwh2, 0) + ' kWh · ' + nf(kwh2 * precio, 0) + ' €');
    set('me-dk', nf(dk, 0) + ' kWh');
    set('me-de', nf(de, 0) + ' €');
    set('me-vida', nf(de * anios - sobre, 0) + ' € en ' + nf(anios, 0) + ' años' + (sobre > 0 ? ' (ya descontado el sobrecoste)' : ''));
    set('me-amort', sobre > 0
      ? (de > 0 ? nf(sobre / de, 1) + ' años' : 'no se amortiza')
      : 'sin sobrecoste indicado');
    set('me-msg', e2 <= e1
      ? 'El motor nuevo no es más eficiente que el actual: revisa las clases o los rendimientos.'
      : 'Orientativo: consumo con η a plena carga y precio constante.');
  }

  // Si el usuario escribe el η a mano, dejamos de pisarlo con el de la tabla
  ['me-eta-act', 'me-eta-nue'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('input', e => { if (e.isTrusted) el.dataset.manual = '1'; });
  });
  // Cambiar la clase o la potencia vuelve a rellenar el η desde la tabla
  [['me-cl-act', 'me-eta-act'], ['me-cl-nue', 'me-eta-nue']].forEach(([c, e]) => {
    const el = $(c);
    if (el) el.addEventListener('change', () => { const t = $(e); if (t) delete t.dataset.manual; autoEta(); costeEnergetico(); });
  });
  const mePot = $('me-pot');
  if (mePot) mePot.addEventListener('input', () => { autoEta(); costeEnergetico(); });
  ['me-carga', 'me-horas', 'me-precio', 'me-anios', 'me-sobre', 'me-eta-act', 'me-eta-nue'].forEach(id => {
    const el = $(id);
    if (el) { el.addEventListener('input', costeEnergetico); el.addEventListener('change', costeEnergetico); }
  });
  costeEnergetico();
})();