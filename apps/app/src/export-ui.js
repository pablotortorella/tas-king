import { escapeHtml as html, groupPath } from "./ui-parts.js";

export function renderGroupExport(group) {
  const path = `${groupPath(group.slug)}/ledger/export`;
  return `<a class="back-link" href="${groupPath(group.slug)}">← Volver al grupo</a>
<p class="eyebrow">Cuentas Claras</p><h1>Exportar ${html(group.name)}</h1>
<section class="card"><h2>Llevate tus cuentas</h2>
<p>El JSON incluye los datos compartidos del grupo, los movimientos, comentarios, su historial y los saldos. Si sos titular, también incluye invitaciones sin sus emails y auditoría del grupo.</p>
<p>El CSV es una tabla para leer y analizar los movimientos: tiene una fila por persona afectada y no incluye comentarios ni todo el historial.</p>
<div class="form-actions"><a class="button" href="${path}.json" download>Descargar todo (JSON)</a><a class="button secondary" href="${path}.csv" download>Descargar movimientos (CSV)</a></div>
<p class="hint">La exportación no sustituye las copias de seguridad. Este archivo no se puede importar desde la aplicación.</p></section>`;
}

export function renderOwnExports(groups) {
  const links = groups.map(group => `<li><a class="button secondary" href="${groupPath(group.slug)}/ledger/export">${html(group.name)}</a></li>`).join("");
  return `<section class="card" id="mis-datos"><h2>Mis datos</h2>
<p>Descargá los datos de tu cuenta y perfil de HomeSuite, tus grupos y roles, invitaciones recibidas, aceptaciones y actividad de la cuenta.</p>
<div class="form-actions"><a class="button" href="/perfil/mis-datos.json" download>Descargar mis datos (JSON)</a></div>
<h3>Cuentas Claras</h3><p>Los movimientos y comentarios se descargan desde cada grupo.</p>
${links ? `<ul class="plain-list">${links}</ul>` : "<p>No tenés grupos para exportar.</p>"}
<p class="hint">Esta descarga de cuenta no incluye el contenido de otras herramientas. Para llevarte tus tableros de Fun TasKing, usá su opción de exportación dentro de Tareas.</p>
<a class="button secondary" href="/tareas">Ir a Tareas</a></section>`;
}
