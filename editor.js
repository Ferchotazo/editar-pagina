(() => {
  // Si ya estaba activo, se apaga
  if (window.__editarPagina) { window.__editarPagina.salir(); return; }

  const doc = document;
  const prevEditable = doc.designMode;
  doc.designMode = 'on';
  let modoBorrar = false;
  const borrados = [];

  const host = doc.createElement('div');
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;bottom:18px;left:50%;transform:translateX(-50%);';
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = `
    <style>
      .bar { display:flex; gap:4px; align-items:center; background:#1d1f27; color:#eee; padding:6px 8px; border-radius:12px; box-shadow:0 6px 24px rgba(0,0,0,.35); font:13px system-ui, sans-serif; cursor:move; user-select:none; white-space:nowrap; }
      button { background:#2c2f3a; color:#eee; border:none; border-radius:7px; min-width:30px; height:30px; padding:0 8px; cursor:pointer; font:inherit; }
      button:hover { background:#3a3e4c; } button.on { background:#9b59d0; }
      .sep { width:1px; height:20px; background:#444; margin:0 3px; }
      .tit { padding:0 6px; font-weight:600; }
      input[type=color] { width:30px; height:30px; border:none; background:none; padding:0; cursor:pointer; }
    </style>
    <div class="bar" part="bar">
      <span class="tit">✏️ Editando</span>
      <button data-c="bold" title="Negrita (Ctrl+B)"><b>B</b></button>
      <button data-c="italic" title="Cursiva (Ctrl+I)"><i>I</i></button>
      <button data-c="underline" title="Subrayado (Ctrl+U)"><u>U</u></button>
      <button data-c="strikeThrough" title="Tachado"><s>S</s></button>
      <input type="color" id="color" value="#fff176" title="Resaltar con color">
      <button data-c="undo" title="Deshacer (Ctrl+Z)">↶</button>
      <span class="sep"></span>
      <button id="borrar" title="Hacé clic en cualquier parte de la página para borrarla">🗑 Borrar partes</button>
      <span class="sep"></span>
      <button id="captura" title="Guardar captura">📷</button>
      <button id="pdf" title="Imprimir o guardar como PDF">🖨</button>
      <button id="html" title="Descargar la página como HTML">💾</button>
      <span class="sep"></span>
      <button id="salir" title="Dejar de editar (Alt+Shift+E)">✕</button>
    </div>`;
  doc.documentElement.appendChild(host);
  const $ = (s) => sh.querySelector(s);

  sh.querySelectorAll('[data-c]').forEach(b => b.onmousedown = (e) => { e.preventDefault(); doc.execCommand(b.dataset.c); });
  $('#color').oninput = (e) => doc.execCommand('hiliteColor', false, e.target.value);

  // Modo borrar: resalta lo que está debajo del mouse y lo saca al hacer clic
  let marcado = null;
  const marcar = (el) => { if (marcado) marcado.style.outline = marcado.__o || ''; marcado = el; if (el) { el.__o = el.style.outline; el.style.outline = '2px dashed #ff5b5b'; } };
  const mover = (e) => { if (modoBorrar && e.target !== host) marcar(e.target); };
  const clic = (e) => {
    if (!modoBorrar || e.composedPath().includes(host)) return;
    e.preventDefault(); e.stopPropagation();
    const el = e.target; marcar(null);
    borrados.push({ el, padre: el.parentNode, sig: el.nextSibling }); el.remove();
  };
  const teclas = (e) => {
    if (modoBorrar && (e.ctrlKey || e.metaKey) && e.key === 'z' && borrados.length) {
      e.preventDefault(); const b = borrados.pop(); b.padre.insertBefore(b.el, b.sig);
    }
    if (e.key === 'Escape' && modoBorrar) $('#borrar').click();
  };
  doc.addEventListener('mouseover', mover, true);
  doc.addEventListener('click', clic, true);
  doc.addEventListener('keydown', teclas, true);
  $('#borrar').onclick = () => {
    modoBorrar = !modoBorrar; $('#borrar').classList.toggle('on', modoBorrar);
    doc.designMode = modoBorrar ? 'off' : 'on'; if (!modoBorrar) marcar(null);
  };

  const ocultarBarra = async (fn) => { host.style.display = 'none'; await new Promise(r => setTimeout(r, 120)); await fn(); host.style.display = ''; };
  $('#captura').onclick = () => ocultarBarra(() => chrome.runtime.sendMessage({ tipo: 'captura' }));
  $('#pdf').onclick = () => ocultarBarra(() => window.print());
  $('#html').onclick = () => {
    host.remove();
    const html = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML.replace(/ contenteditable="true"/g, '');
    doc.documentElement.appendChild(host);
    const a = doc.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    a.download = (doc.title || 'pagina').replace(/[\\/:*?"<>|]/g, '') + ' (editada).html';
    a.click();
  };

  // Arrastrar la barra
  const bar = $('.bar'); let drag = null;
  bar.addEventListener('mousedown', (e) => { if (e.target === bar || e.target.classList.contains('tit')) drag = [e.clientX - host.offsetLeft, e.clientY - host.offsetTop]; });
  const arrastrar = (e) => { if (drag) { host.style.left = (e.clientX - drag[0]) + 'px'; host.style.top = (e.clientY - drag[1]) + 'px'; host.style.bottom = 'auto'; host.style.transform = 'none'; } };
  const soltar = () => drag = null;
  doc.addEventListener('mousemove', arrastrar, true);
  doc.addEventListener('mouseup', soltar, true);

  window.__editarPagina = {
    salir() {
      doc.designMode = prevEditable === 'on' ? 'on' : 'off';
      marcar(null); host.remove();
      doc.removeEventListener('mouseover', mover, true); doc.removeEventListener('click', clic, true);
      doc.removeEventListener('keydown', teclas, true); doc.removeEventListener('mousemove', arrastrar, true); doc.removeEventListener('mouseup', soltar, true);
      delete window.__editarPagina;
    }
  };
  $('#salir').onclick = () => window.__editarPagina.salir();
})();
