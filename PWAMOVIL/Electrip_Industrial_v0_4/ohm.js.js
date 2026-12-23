window.addEventListener("load", function () {
  const UNIT = { v: "V", i: "A", r: "Ω", p: "W" };
  const SYM = { v: "V", i: "I", r: "R", p: "P" };
  const LABEL = {
    v: "tensión (V)",
    i: "intensidad (A)",
    r: "resistencia (Ω)",
    p: "potencia (W)"
  };

  // out = lo que se calcula; a y b = los dos datos; op = operación
  const OPS = {
    "V=IR":  { out: "v", a: "i", b: "r", op: "×" },
    "I=V/R": { out: "i", a: "v", b: "r", op: "/" },
    "R=V/I": { out: "r", a: "v", b: "i", op: "/" },
    "P=VI":  { out: "p", a: "v", b: "i", op: "×" },
    "I=P/V": { out: "i", a: "p", b: "v", op: "/" },
    "V=P/I": { out: "v", a: "p", b: "i", op: "/" }
  };

  const select = document.getElementById("ohm-operation");
  const inputs = {
    v: document.getElementById("ohm-v"),
    i: document.getElementById("ohm-i"),
    r: document.getElementById("ohm-r"),
    p: document.getElementById("ohm-p")
  };
  const resultEl = document.getElementById("ohm-result");
  const formulaEl = document.getElementById("ohm-formula");
  const messageEl = document.getElementById("ohm-message");
  const stepsEl = document.getElementById("ohm-steps");

  if (!select || !stepsEl) return;

  const DECIMALES = 2; // cambia este número para ver más o menos decimales

  // Para el resultado: redondeado
  function fmt(n) {
    let d = DECIMALES;
    // Si el valor es muy pequeño, damos más decimales para que no salga 0
    if (n !== 0 && Math.abs(n) < 0.01) d = 4;
    return n.toLocaleString("es-ES", { maximumFractionDigits: d });
  }

  // Para los datos que has escrito: se muestran tal cual
  function fmtIn(n) {
    return n.toLocaleString("es-ES", { maximumFractionDigits: 6 });
  }

  function li(texto) {
    return "<li>" + texto + "</li>";
  }

  function update() {
    const o = OPS[select.value];
    if (!o) return;

    // Mostrar solo los dos campos necesarios
    Object.keys(inputs).forEach(function (k) {
      const caja = inputs[k].parentElement;
      caja.style.display = (k === o.a || k === o.b) ? "" : "none";
    });

    const formula = SYM[o.out] + " = " + SYM[o.a] + " " + o.op + " " + SYM[o.b];
    formulaEl.textContent = formula;
    stepsEl.innerHTML = "";

    const rawA = inputs[o.a].value;
    const rawB = inputs[o.b].value;
    const A = Number(rawA);
    const B = Number(rawB);

    if (rawA === "" || rawB === "" || !isFinite(A) || !isFinite(B)) {
      resultEl.textContent = "—";
      messageEl.textContent = "Introduce los dos valores conocidos.";
      return;
    }

    if (o.op === "/" && B === 0) {
      resultEl.textContent = "—";
      messageEl.textContent = "No se puede dividir entre 0: revisa la " + LABEL[o.b] + ".";
      return;
    }

    const R = o.op === "×" ? A * B : A / B;

    resultEl.textContent = fmt(R) + " " + UNIT[o.out];
    messageEl.textContent = "Calculando " + LABEL[o.out] + ".";

    stepsEl.innerHTML =
      li("<strong>Fórmula:</strong> " + formula) +
      li("<strong>Sustituimos:</strong> " + SYM[o.out] + " = " +
         fmtIn(A) + " " + UNIT[o.a] + " " + o.op + " " + fmtIn(B) + " " + UNIT[o.b]) +
      li("<strong>Resultado:</strong> " + SYM[o.out] + " = " +
         fmt(R) + " " + UNIT[o.out]);
  }

  select.addEventListener("change", update);
  Object.keys(inputs).forEach(function (k) {
    inputs[k].addEventListener("input", update);
  });

  update();
});