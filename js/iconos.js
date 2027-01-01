"use strict";
/* Iconos e ilustraciones del curso: un solo sprite SVG para todas las páginas, sin dependencias externas.
   Cargar al final del <body> (o con defer) y antes de plantilla.js. */
(() => {
  if (document.getElementById("infop-iconos")) return;
  const caja = document.createElement("div");
  caja.innerHTML = `<svg id="infop-iconos" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">
<symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12.2 2.4 2.4 4.2-4.6"/></symbol>
<symbol id="i-home" viewBox="0 0 24 24"><path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1v-8.8Z"/></symbol>
<symbol id="i-hand" viewBox="0 0 24 24"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7-2.6 0-4-1.2-5.4-3.4L3 14.3a1.5 1.5 0 0 1 2.5-1.6L8 15"/></symbol>
<symbol id="i-book" viewBox="0 0 24 24"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13ZM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5v-13Z"/></symbol>
<symbol id="i-chart" viewBox="0 0 24 24"><path d="M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6"/></symbol>
<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14m-5-5 5 5-5 5"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></symbol>
<symbol id="i-slides" viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="11" rx="1.5"/><path d="M12 15.5V20m-4 0h8"/></symbol>
<symbol id="i-game" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="5"/><path d="M8 10v4m-2-2h4m5-1v.01M17 13v.01"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="m9 12.5 2 2 4-4.5M9.5 4V3h5v1"/></symbol>
<symbol id="i-layers" viewBox="0 0 24 24"><path d="m12 3.5 9 4.7-9 4.8-9-4.8 9-4.7ZM3 12.5l9 4.8 9-4.8M3 16.8l9 4.7 9-4.7"/></symbol>
<symbol id="i-play" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5v-7Z"/></symbol>
<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>
<symbol id="i-key" viewBox="0 0 24 24"><circle cx="8" cy="8" r="4.5"/><path d="m11.3 11.3 8.2 8.2m-3-3 2-2m-4.5-.5 1.5-1.5"/></symbol>
<symbol id="i-hammer" viewBox="0 0 24 24"><path d="m13 9-8.500 8.500a1.800 1.800 0 0 0 2.500 2.500L15.500 11.500M10.500 6.500 14 3l7 7-3.500 3.500-2-2-2.500 0-2-2.500 0-2Z"/></symbol>
<symbol id="i-flag" viewBox="0 0 24 24"><path d="M6 21V4m0 1h11l-2.5 4L17 13H6"/></symbol>
<symbol id="i-ok" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
<symbol id="i-compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/></symbol>
<symbol id="i-award" viewBox="0 0 24 24"><circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5 7 21l5-2.5L17 21l-1.500-7.500M9.800 9l1.600 1.600 2.900-3"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
<symbol id="il-manos" viewBox="0 0 320 150"><path class="t2" d="M0 128h320"/><path d="M196 128V62c0-16-10-26-26-26h-22c-9 0-14 6-14 14v10h16v-6h16c7 0 11 4 11 11v63M186 36V24m-16 0h32"/><path class="t2" d="M142 72v8m0 8v7m0 9v6"/><path d="M108 128c0-10 14-18 34-18s34 8 34 18"/><path d="M62 128V76c0-5 4-9 9-9h20c5 0 9 4 9 9v52M74 67v-9h14v9m-7-9V46H66"/><path class="t2" d="M70 90h22v20H70zM81 95v10m-5-5h10"/><circle class="t2" cx="232" cy="92" r="11"/><circle class="t2" cx="254" cy="66" r="7"/><circle class="t2" cx="226" cy="56" r="5"/><circle class="t2" cx="262" cy="104" r="5"/></symbol>
<symbol id="il-vehiculo" viewBox="0 0 320 150"><path class="t2" d="M0 128h320"/><path d="M70 112H52c-5 0-8-3-8-8V88c0-7 4-11 11-13l29-7 24-25c5-5 10-7 17-7h48c8 0 14 3 19 9l20 23 32 6c9 2 14 8 14 16v14c0 5-3 8-8 8h-14M104 112h104"/><circle cx="87" cy="112" r="16"/><circle cx="87" cy="112" r="5"/><circle cx="227" cy="112" r="16"/><circle cx="227" cy="112" r="5"/><path d="M104 68h88l-15-18c-2-3-5-4-9-4h-22v22M134 46h-6c-4 0-7 1-10 4l-14 18m52 12h10"/><path class="t2" d="M282 30v14m-7-7h14M30 44v12m-6-6h12M262 60v8m-4-4h8"/></symbol>
<symbol id="il-mostrador" viewBox="0 0 320 150"><path class="t2" d="M0 128h320"/><path d="M92 128V84h136v44M82 84h156M120 84V58h40v26m-28-26v-4h16v4"/><path class="t2" d="M108 98h104v16H108z"/><path d="M188 84V66h14v18m-7-18v-8h8"/><circle cx="52" cy="66" r="11"/><path d="M34 128V98c0-10 7-17 18-17s18 7 18 17v30"/><circle cx="270" cy="66" r="11"/><path d="M252 128V98c0-10 7-17 18-17s18 7 18 17v30"/></symbol>
</svg>`;
  document.body.prepend(caja.firstChild);
})();
