  function esMotor() {
    const d = panel.closest('details[data-tipo]');
    return !!d && d.dataset.tipo === 'motor';
  }
  const GAMMA = { Cobre: { PVC: 48, XLPE: 44 }, Aluminio: { PVC: 30, XLPE: 28 } };

  function pintarIndustria() {
    const top = $('ind-tabla-pura'), det = $('ind-detalle'), resTop = $('res-top'), resBottom = $('res-bottom');
    if (!top || !det) return;
    const ind = esIndustria(), mot = esMotor(), on = ind || mot;
    top.style.display = det.style.display = on ? '' : 'none';
    if (resTop) resTop.style.display = on ? 'none' : '';
    if (resBottom) resBottom.style.display = on ? 'none' : '';
    if (!on) return;

    try {
      const material = $('section-material').value;
      const method   = $('section-method').value;
      const ins      = $('section-insulation').value;
      const loaded   = Number($('section-loaded').value);
      const Ib       = Number($('section-current').value);   // en Motores es la In
      const cos      = $('section-cos') ? $('section-cos').value : '';
      const kM       = $('section-motor') && $('section-motor').checked ? 1.25 : 1;
      const rows = sectionsData
        .filter(x => x.material === material && x.method === method &&
                     x.insulation === ins && x.loaded === loaded && x.ampacity != null)
        .sort((a, b) => a.section - b.section);
      const buscar = req => rows.find(r => r.ampacity >= req) || null;

      // ---- ARRIBA: a raja tabla ----
      const base = (Ib > 0) ? buscar(Ib) : null;
      top.innerHTML = `<div class="results">
        <div><span>Sección mínima de tabla que cumple</span><strong>${base ? nf(base.section) + ' mm²' : '—'}</strong></div>
        <div><span>Intensidad admisible tabulada</span><strong>${base ? nf(base.ampacity) + ' A' : '—'}</strong></div>
        <div><span>Columna aplicada</span><strong>${method} · ${ins} · ${loaded} conductores</strong></div>
      </div>`;

      // ---- ABAJO ----
      if (!(Ib > 0) || !rows.length) {
        det.innerHTML = '<p class="hint">Introduce la intensidad (o la potencia) para ver el cálculo.</p>';
        return;
      }
      const F = getCorrectionFactors();
      const kT = F.kTemp, kG = F.kGroup, kTot = kT * kG;
      if (!(kTot > 0)) {
        det.innerHTML = '<p class="hint">No se pueden calcular los factores de corrección.</p>';
        return;
      }

      const Iprot  = Ib * kM;                              // con el ×1,25 si es motor
      const Iequiv = Iprot / kTot;                         // lo que hay que cubrir en la tabla
      const Imarg  = (mot ? Iprot : Iprot * 1.10) / kTot;  // Industria: +10 %; Motores: el ×1,25 ya es el margen
      const sMot   = buscar(Iprot);
      const sTemp  = buscar(Iprot / kT);
      const sCorr  = buscar(Iequiv);
      const sRec   = buscar(Imarg);

      // metros: sección mínima por caída de tensión en régimen (la calcula caida.js.js)
      const vdmin = numTxt('vd-smin');
      const sVD = Number.isFinite(vdmin) ? (rows.find(r => r.section >= vdmin) || null) : null;

      // arranque del motor: caída con Ia = (Ia/In) · In y cos φ de arranque
      const L = parseFloat($('vd-length').value);
      const tri = loaded === 3;
      const kV = tri ? Math.sqrt(3) : 2;
      const U = tri ? 400 : 230;
      const g = GAMMA[material] && GAMMA[material][ins];
      let ia = NaN, Ia = NaN, cosA = NaN, maxA = NaN, sArr = null;
      if (mot) {
        ia = parseFloat($('mot-ia').value);
        cosA = parseFloat($('mot-cos-arr').value);
        maxA = parseFloat($('mot-vd-arr').value);
        Ia = ia * Ib;
        if (L > 0 && Ia > 0 && cosA > 0 && maxA > 0 && g) {
          const sMinA = (kV * L * Ia * cosA) / (g * (maxA / 100) * U);
          sArr = rows.find(r => r.section >= sMinA) || null;
        }
      }

      let total = sRec;
      [sVD, sArr].forEach(c => { if (c && (!total || c.section > total.section)) total = c; });

      // caída real en el arranque con la sección total
      const pctArr = (mot && total && L > 0 && Ia > 0 && g)
        ? (kV * L * Ia * cosA) / (g * total.section) / U * 100 : NaN;

      // PE (ITC-BT-19): S ≤ 16 → S · 16 < S ≤ 35 → 16 · S > 35 → S/2 (comercial superior)
      const COMERCIALES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
      let pe = null;
      if (total) {
        const s = total.section;
        pe = s <= 16 ? s : (s <= 35 ? 16 : (COMERCIALES.find(c => c >= s / 2) || s / 2));
      }

      // por qué sube
      const cadena = [
        ['Tabla', base], ['Motor ×1,25', sMot], ['Temperatura', sTemp],
        ['Circuitos agrupados', sCorr], ['Margen 10 %', sRec]
      ];
      const motivos = [];
      for (let i = 1; i < cadena.length; i++) {
        const a = cadena[i - 1][1], b = cadena[i][1];
        if (a && b && b.section > a.section)
          motivos.push(`${cadena[i][0]}: ${nf(a.section)} → ${nf(b.section)} mm²`);
      }
      if (sVD && sRec && sVD.section > sRec.section)
        motivos.push(`Metros (caída de tensión): ${nf(sRec.section)} → ${nf(sVD.section)} mm²`);
      if (sArr && sRec) {
        const previa = Math.max(sRec.section, sVD ? sVD.section : 0);
        if (sArr.section > previa)
          motivos.push(`Arranque (caída): ${nf(previa)} → ${nf(sArr.section)} mm²`);
      }

      const filasMotor = mot ? `
          <div><span>Motor (ITC-BT-47)</span><strong>×${nf(kM, 2)} → ${nf(Iprot, 2)} A</strong></div>` : '';
      const filasArranque = mot ? `
          <div><span>Intensidad de arranque Ia (${nf(ia, 1)} × In)</span><strong>${nf(Ia, 1)} A</strong></div>
          <div><span>Por caída en el arranque (máx. ${nf(maxA, 1)} %, cos φ ${nf(cosA, 2)})</span><strong>${sArr ? nf(sArr.section) + ' mm²' : (L > 0 ? 'fuera de tabla' : 'introduce la longitud')}</strong></div>` : '';
      const filaCaidaArr = (mot && Number.isFinite(pctArr)) ? `
          <div><span>Caída real en el arranque con la sección total</span><strong>${nf(pctArr, 2)} %</strong></div>` : '';
      const filaRecom = mot ? '' : `
          <div><span>Recomendación</span><strong>${nf(Imarg, 2)} A → ${sRec ? nf(sRec.section) + ' mm²' : '—'}</strong></div>`;

      det.innerHTML = `
        <h3 class="subhead">Cálculo con correcciones</h3>
        <div class="results">
          <div><span>${mot ? 'Intensidad nominal In' : 'Intensidad de diseño Ib'}${cos ? ' (cos φ ' + cos + ')' : ''}</span><strong>${nf(Ib, 2)} A</strong></div>${filasMotor}
          <div><span>Factor temperatura × agrupados</span><strong>${nf(kTot, 2)} (${nf(kT, 2)} × ${nf(kG, 2)})</strong></div>
          <div><span>Intensidad a cubrir en tabla (${mot ? 'In × 1,25' : 'Ib'} ÷ factor)</span><strong>${nf(Iequiv, 2)} A → ${sCorr ? nf(sCorr.section) + ' mm²' : '—'}</strong></div>${filaRecom}
          <div><span>Por caída de tensión en régimen (metros)</span><strong>${sVD ? nf(sVD.section) + ' mm²' : 'introduce la longitud'}</strong></div>${filasArranque}
          <div><span>Sección total</span><strong>${total ? nf(total.section) + ' mm²' : 'fuera de tabla'}</strong></div>${filaCaidaArr}
          <div><span>PE</span><strong>${pe ? nf(pe) + ' mm²' : '—'}</strong></div>
        </div>
        <p class="hint">${motivos.length ? 'La sección sube por → ' + motivos.join(' · ') : 'No sube: la tabla ya cumple con todo.'}</p>`;
    } catch (e) {
      det.innerHTML = '<p class="hint">Error en el cálculo: ' + e.message + '</p>';
    }
  }
