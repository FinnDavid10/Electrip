(function () {
  'use strict';

  // true = además de palabras clave y título, busca dentro del texto del bloque (más resultados, más ruido)
  var BUSCAR_EN_TEXTO = false;

  // Búsquedas sugeridas bajo la caja. Solo salen las que dan resultados.
  var SUGERENCIAS = ['motores', 'guardamotor', 'estrella-triángulo', 'cables', 'ohm', '4-20 mA'];

  var raiz = document.getElementById('buscador');
  if (!raiz) return;
  var input = raiz.querySelector('.bus-input');
  var lista = raiz.querySelector('.bus-resultados');
  var estado = raiz.querySelector('.bus-estado');
  var temas = raiz.querySelector('.bus-temas');
  var chips = raiz.querySelector('.bus-chips');

  var PALABRAS_VACIAS = ['de', 'del', 'la', 'el', 'los', 'las', 'en', 'un', 'una', 'y', 'o', 'con', 'por', 'para', 'que', 'se'];

  // minúsculas, sin tildes, sin símbolos
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function limpiar(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function hijoDeDetails(el) { return el.parentElement ? el.parentElement.closest('details') : null; }

  function tituloDe(el) {
    var t = el.getAttribute('data-titulo');
    if (t) return limpiar(t);
    var h = el.matches('h1,h2,h3,h4,summary') ? el : el.querySelector('summary,h3,h2,h4');
    return h ? limpiar(h.textContent) : 'Sin título';
  }
  function vistaDe(el) {
    var v = el.closest('.view');
    return v ? v.id.replace(/^view-/, '') : '';
  }
  // "Información › Motores": dónde está el resultado
  function rutaDe(el) {
    var tab = document.querySelector('.tab[data-view="' + vistaDe(el) + '"]');
    var partes = [tab ? limpiar(tab.textContent) : 'Inicio'];
    var extra = [];
    var d = hijoDeDetails(el);
    while (d) {
      var s = d.querySelector(':scope > summary');
      if (s) extra.unshift(limpiar(s.textContent));
      d = hijoDeDetails(d);
    }
    return partes.concat(extra).join(' › ');
  }

  // Recoge todos los bloques con data-buscar
  function construir() {
    var salida = [];
    document.querySelectorAll('[data-buscar]').forEach(function (el, i) {
      var titulo = tituloDe(el);
      var kws = [];
      el.getAttribute('data-buscar').split(',').forEach(function (k) {
        var n = norm(k);
        if (!n) return;
        kws.push(n);
      });
      salida.push({ el: el, orden: i, titulo: titulo, tNorm: norm(titulo), kws: kws, ruta: rutaDe(el) });
    });
    return salida;
  }

  var indice = construir();

  // "motores" -> prueba "motores", "motore" y "motor"
  function candidatos(t) {
    var c = [t];
    if (t.length > 3 && t.slice(-1) === 's') c.push(t.slice(0, -1));
    if (t.length > 4 && t.slice(-2) === 'es') c.push(t.slice(0, -2));
    return c;
  }

  // Puntos de un bloque para UNA palabra: palabra clave exacta 10, empieza por 7, contiene 5, título +3
  function puntosDe(ent, q) {
    var exacto = q.length < 2;
    var mejor = 0;
    ent.kws.forEach(function (k) {
      var ws = k.split(' ');
      var s = 0;
      if (k === q || ws.indexOf(q) !== -1) s = 10;
      else if (!exacto) {
        if (ws.some(function (w) { return w.indexOf(q) === 0; })) s = 7;
        else if (k.indexOf(q) !== -1) s = 5;
      }
      if (s > mejor) mejor = s;
    });
    var enTitulo = exacto ? ent.tNorm.split(' ').indexOf(q) !== -1 : ent.tNorm.indexOf(q) !== -1;
    if (enTitulo) mejor = mejor ? mejor + 3 : 4;
    if (!mejor && BUSCAR_EN_TEXTO && !exacto) {
      if (ent.texto === undefined) ent.texto = norm(ent.el.textContent);
      if (ent.texto.indexOf(q) !== -1) mejor = 1;
    }
    return mejor;
  }

  // Suma los puntos de todas las palabras escritas; si alguna no aparece, el bloque se descarta
  function puntuar(ent, tokens) {
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var cands = candidatos(tokens[i]);
      var p = 0;
      for (var c = 0; c < cands.length && !p; c++) p = puntosDe(ent, cands[c]);
      if (!p) return 0;
      total += p;
    }
    return total;
  }

  function buscar(texto) {
    var tokens = norm(texto).split(' ').filter(function (t) { return t && PALABRAS_VACIAS.indexOf(t) === -1; });
    if (!tokens.length) return null;
    return indice
      .map(function (e) { return { e: e, p: puntuar(e, tokens) }; })
      .filter(function (r) { return r.p > 0; })
      .sort(function (a, b) { return b.p - a.p || a.e.orden - b.e.orden; })
      .map(function (r) { return r.e; });
  }

  // Al pulsar un resultado: cambia de pestaña, abre los desplegables, baja y resalta
  function ir(el) {
    var vista = vistaDe(el);
    var tab = document.querySelector('.tab[data-view="' + vista + '"]');
    if (tab) {
      tab.click();
    } else {
      document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('hidden', v.id !== 'view-' + vista); });
    }
    var d = el.closest('details');
    while (d) { d.open = true; d = hijoDeDetails(d); }
    setTimeout(function () {
      var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
      el.classList.remove('bus-destino');
      el.classList.add('bus-destino');
      setTimeout(function () { el.classList.remove('bus-destino'); }, 2600);
    }, 80);
  }

  function pintar() {
    var texto = input.value;
    var res = buscar(texto);
    lista.textContent = '';
    if (res === null) {
      estado.textContent = '';
      temas.hidden = false;
      return;
    }
    temas.hidden = true;
    if (!res.length) {
      estado.textContent = 'Sin resultados para «' + limpiar(texto) + '». Prueba con otra palabra.';
      return;
    }
    estado.textContent = res.length === 1 ? '1 resultado' : res.length + ' resultados';
    res.forEach(function (e) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bus-res';
      var t = document.createElement('strong');
      t.textContent = e.titulo;
      var r = document.createElement('small');
      r.textContent = e.ruta;
      b.appendChild(t);
      b.appendChild(r);
      b.addEventListener('click', function () { ir(e.el); });
      lista.appendChild(b);
    });
  }

  function pintarTemas() {
    chips.textContent = '';
    SUGERENCIAS.forEach(function (txt) {
      var r = buscar(txt);
      if (!r || !r.length) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bus-chip';
      b.textContent = txt;
      b.addEventListener('click', function () {
        input.value = txt;
        pintar();
        input.focus();
      });
      chips.appendChild(b);
    });
    if (!chips.children.length) temas.hidden = true;
  }

  input.addEventListener('input', pintar);
  input.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') {
      var primero = lista.querySelector('.bus-res');
      if (primero) { ev.preventDefault(); primero.click(); }
    } else if (ev.key === 'Escape') {
      input.value = '';
      pintar();
    }
  });

  pintarTemas();
  pintar();
})();