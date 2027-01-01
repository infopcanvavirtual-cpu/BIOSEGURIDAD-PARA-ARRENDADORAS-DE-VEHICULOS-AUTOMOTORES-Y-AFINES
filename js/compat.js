/* Compatibilidad: completa funciones que faltan en navegadores de hace unos años y avisa si el
   navegador es demasiado antiguo. Cargar ANTES que los demás scripts. Escrito en JavaScript básico a propósito. */
(function () {
  function agregar(proto) {
    if (!proto || proto.replaceChildren) return;
    proto.replaceChildren = function () {
      while (this.firstChild) this.removeChild(this.firstChild);
      this.append.apply(this, arguments);
    };
  }
  agregar(window.Element && Element.prototype);
  agregar(window.DocumentFragment && DocumentFragment.prototype);
  var moderno = true;
  try { new Function("var a = {}; return a?.b ?? 1;")(); } catch (e) { moderno = !(e instanceof SyntaxError); }
  if (moderno && window.ResizeObserver && window.IntersectionObserver) return;
  document.addEventListener("DOMContentLoaded", function () {
    var p = document.createElement("p");
    p.setAttribute("role", "alert");
    p.style.cssText = "margin:0;padding:16px;background:#f2cf6b;color:#0b1f3a;font:bold 16px/1.5 Arial,sans-serif;text-align:center";
    p.appendChild(document.createTextNode("Tu navegador es muy antiguo para este curso. Actualízalo o abre el curso en otro teléfono o computadora."));
    document.body.insertBefore(p, document.body.firstChild);
  });
})();
