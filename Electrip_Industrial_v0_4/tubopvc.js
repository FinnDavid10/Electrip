// Diámetro interior aproximado del tubo PVC rígido (mm) - ajustar a tu fabricante
const CP_TUBOS = { "Ø16": 12.4, "Ø20": 16.0, "Ø25": 20.9, "Ø32": 27.6, "Ø40": 35.0, "Ø50": 44.2, "Ø63": 56.8 };

// Diámetro exterior aproximado de mangueras (mm) - muy orientativo, mira la ficha de tu cable
const CP_MANGUERAS = {
  "2x1.5": 8.0, "3G1.5": 8.5, "4G1.5": 9.5, "5G1.5": 10.0,
  "3G2.5": 10.0, "4G2.5": 11.0, "5G2.5": 12.0,
  "3G4": 11.5, "5G4": 13.5, "5G6": 16.0
};

(function () {
  const selTubo = document.getElementById("cp-tubo");
  const selCable = document.getElementById("cp-cable");
  const inpNum = document.getElementById("cp-num");
  const inpOd = document.getElementById("cp-od");
  const boxOd = document.getElementById("cp-od-box");
  if (!selTubo || !selCable || !inpNum || !inpOd || !boxOd) return;

  const area = d => Math.PI * (d / 2) ** 2;

  Object.keys(CP_TUBOS).forEach(k => selTubo.add(new Option(k, k)));
  Object.keys(CP_MANGUERAS).forEach(k => selCable.add(new Option(k.replace(/\./g, ","), "m:" + k)));
  selCable.add(new Option("Otro (Ø exterior manual)", "otro"));

  selTubo.value = "Ø25";
  selCable.value = "m:3G2.5";

  function diametroCable() {
    const v = selCable.value;
    if (v === "otro") return parseFloat(inpOd.value) || 0;
    return CP_MANGUERAS[v.slice(2)];
  }

  function calcular() {
    boxOd.style.display = selCable.value === "otro" ? "" : "none";

    const dCable = diametroCable();
    const aTubo = area(CP_TUBOS[selTubo.value]);
    const n = parseInt(inpNum.value, 10) || 0;

    if (dCable <= 0) {
      document.getElementById("cp-max").textContent = "—";
      document.getElementById("cp-ocup").textContent = "—";
      document.getElementById("cp-estado").textContent = "Introduce el diámetro exterior";
      return;
    }

    const aCable = area(dCable);
    const max = Math.floor(aTubo / 3 / aCable);
    const ocup = (n * aCable / aTubo) * 100;
    const ok = ocup <= 33.3;

    document.getElementById("cp-max").textContent = max + " mangueras";
    document.getElementById("cp-ocup").textContent = ocup.toFixed(1).replace(".", ",") + " %";
    document.getElementById("cp-estado").textContent = ok ? "✅ Cumple (≤ 33 %)" : "❌ No cumple, usa un tubo mayor";
  }

  [selTubo, selCable, inpNum, inpOd].forEach(el => {
    el.addEventListener("input", calcular);
    el.addEventListener("change", calcular);
  });
  calcular();
})();