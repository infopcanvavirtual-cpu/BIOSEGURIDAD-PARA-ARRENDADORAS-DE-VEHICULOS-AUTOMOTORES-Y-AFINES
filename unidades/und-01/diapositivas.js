"use strict";
const slides = Array.from(document.querySelectorAll(".slide"));
const readings = document.querySelectorAll(".transcript");
const prev = document.getElementById("prev");
const next = document.getElementById("next");
const player = document.getElementById("player");
const full = document.getElementById("full");
let current = 0;
// Navegadores sin unidades de contenedor (iOS 15 o anterior): el tamaño de letra se calcula aquí.
if (!window.CSS?.supports?.("width", "1cqw")) {
  const stage = document.querySelector(".stage");
  const medir = () => stage.style.setProperty("--cq", stage.clientWidth / 100 + "px");
  medir();
  new ResizeObserver(medir).observe(stage);
}
function show(index) {
  slides[current].hidden = readings[current].hidden = true;
  current = Math.max(0, Math.min(slides.length - 1, index));
  slides[current].hidden = readings[current].hidden = false;
  prev.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  document.getElementById("counter").textContent = (current + 1) + " / " + slides.length;
  if (next.disabled) {
    INFOPProgress.complete("presentacion");
    document.getElementById("notice").textContent = "Presentación completada.";
  }
}
prev.onclick = () => show(current - 1);
next.onclick = () => show(current + 1);
document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowLeft") show(current - 1);
  if (event.key === "ArrowRight") show(current + 1);
});
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await player.requestFullscreen();
  } catch { document.getElementById("notice").textContent = "La vista actual restringe la pantalla completa."; }
};
document.addEventListener("fullscreenchange", () => {
  full.textContent = document.fullscreenElement ? "Salir de pantalla completa" : "Pantalla completa";
});
show(0);
