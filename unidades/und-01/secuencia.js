"use strict";
const steps = document.getElementById("game-steps") ? JSON.parse(document.getElementById("game-steps").textContent) : ["Mojar las manos", "Aplicar jabón", "Frotar todas las superficies de las manos", "Enjuagar", "Secar con un medio limpio"];
const tiles = document.getElementById("tiles");
const sequence = document.getElementById("sequence");
const feedback = document.getElementById("feedback");
const check = document.getElementById("check");
const undo = document.getElementById("undo");
let selected = [];
let solved = false;
function render() {
  sequence.replaceChildren(...selected.map(i => {
    const li = document.createElement("li");
    li.textContent = steps[i];
    return li;
  }));
  Array.from(tiles.children).forEach(b => { b.disabled = selected.includes(Number(b.value)); });
  check.disabled = solved || selected.length !== steps.length;
  undo.disabled = solved || !selected.length;
}
function restart() {
  selected = [];
  solved = false;
  const order = steps.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((v,i) => v === i)) order.reverse();
  tiles.replaceChildren(...order.map(i => {
    const b = document.createElement("button");
    b.textContent = steps[i];
    b.value = i;
    b.onclick = () => {
      selected.push(i);
      render();
      feedback.textContent = "Paso " + selected.length + " de 5: " + steps[i];
      (tiles.querySelector("button:enabled") || check).focus();
    };
    return b;
  }));
  feedback.textContent = "Elige el primer paso.";
  render();
}
undo.onclick = () => {
  const i = selected.pop();
  render();
  tiles.querySelector('[value="' + i + '"]').focus();
  feedback.textContent = "Último paso retirado.";
};
check.onclick = () => {
  const wrong = selected.findIndex((step, index) => step !== index);
  if (wrong < 0) {
    solved = true;
    INFOPProgress.complete("juego");
    feedback.textContent = "Secuencia completada. Ya puedes pasar a la evaluación.";
  } else {
    selected = selected.slice(0, wrong);
    feedback.textContent = "Revisa el paso " + (wrong + 1) + ". Conservamos los pasos anteriores. Vuelve a colocar las fichas restantes.";
  }
  render();
  (tiles.querySelector("button:enabled") || document.getElementById("restart")).focus();
};
document.getElementById("restart").onclick = restart;
restart();
