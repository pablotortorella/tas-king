import { createCsrfToken } from "../csrf.js";
import { PROFILE_CLIENT_SCRIPT, renderProfileForm } from "../profile-ui.js";
import { readOwnProfile } from "../profiles.js";
import { page, sessionSecret, signedInUser } from "../route-kit.js";
import { ensureLocalUser } from "../groups.js";
import { renderSignInNotice, signInHref } from "../legal-ui.js";
import { renderTools } from "../tools.js";
import { escapeHtml } from "../ui-parts.js";

import { exportableGroups } from "../account-export.js";
import { renderOwnExports } from "../export-ui.js";

const html = escapeHtml;
const TOOLS = renderTools();

// Comportamiento común del encabezado: si la foto del avatar no carga se muestra la inicial, y el menú se cierra con
// Escape, al tocar afuera o al elegir una opción que sólo cambia de lugar dentro de la misma página.
export const SHELL_SCRIPT = `document.querySelectorAll('.avatar img').forEach((image) => { image.addEventListener('error', () => image.remove()); if (image.complete && !image.naturalWidth) image.remove(); });
const menu = document.querySelector('details.menu');
if (menu) {
  const close = () => { menu.open = false; };
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && menu.open) { close(); menu.querySelector('summary').focus(); } });
  document.addEventListener('click', (event) => { if (menu.open && !menu.contains(event.target)) close(); });
  menu.addEventListener('click', (event) => { if (event.target.closest('nav a[href*="#"]')) close(); });
}`;

// Inicio de HomeSuite, las otras herramientas y «Mi perfil». El encabezado con la cuenta lo pone renderPage.
export function registerShellRoutes(app, { authConfig, localUser }) {
  app.get("/", async (c) => {
    const session = await signedInUser(c);
    if (session) {
      const profile = await readOwnProfile(c.env.DB, session.user_id);
      return c.html(page("Inicio", `<p class="eyebrow">HomeSuite</p><h1>Hola, ${html(profile.displayName)}.</h1><p>Elegí una herramienta para empezar.</p>${TOOLS}`));
    }
    const action = authConfig(c.env) ? `${renderSignInNotice(new URL(c.req.url).hostname)}<a class="button" href="${signInHref("/")}">Continuar con Google</a>` : '<p class="notice">El acceso de este ambiente todavía no está configurado.</p>';
    return c.html(page("Inicio", `<p class="eyebrow">HomeSuite</p><h1>Organizá, cuidá y disfrutá tu hogar.</h1><p>Elegí una herramienta para empezar.</p>${TOOLS}<section class="card"><h2>Tu cuenta</h2><p>Entrá con Google para guardar tu perfil y continuar en la suite.</p>${action}</section>`));
  });


  app.get("/perfil", async (c) => {
    const host = new URL(c.req.url).hostname;
    const session = await signedInUser(c);
    const localEmail = !session && (host === "localhost" || host === "127.0.0.1") ? localUser(c) : null;
    if (localEmail) {
      const user = await ensureLocalUser(c.env.DB, localEmail);
      const profile = await readOwnProfile(c.env.DB, user.id);
      return c.html(page("Mi perfil", renderProfileForm(profile, "", c.req.query("guardado") === "1")));
    }
    const secret = sessionSecret(c.env);
    if (!session || !secret) return c.redirect("/auth/google?returnTo=%2Fperfil", 302);
    const profile = await readOwnProfile(c.env.DB, session.user_id);
    const csrfToken = await createCsrfToken({ sessionId: session.id, secret });
    return c.html(page("Mi perfil", renderProfileForm(profile, csrfToken, c.req.query("guardado") === "1") + renderOwnExports(await exportableGroups(c.env.DB, session.user_id))));
  });

  app.get("/profile.js", (c) => c.body(PROFILE_CLIENT_SCRIPT, 200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600" }));
  app.get("/shell.js", (c) => c.body(SHELL_SCRIPT, 200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=3600" }));
}
