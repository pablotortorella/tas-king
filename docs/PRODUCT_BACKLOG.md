# 📋 PRODUCT BACKLOG — FUN TasKing!

## ⭐ Prioridades de Pablo (orden del 2026-11-19)

Orden fijado por Pablo. Cada una abre su exploración (`/opsx:explore`) antes del change.

1. **Aceptación explícita de los textos legales y aviso de cambios.**
   - **Qué pidió Pablo:** que la primera vez (al crear la cuenta o al primer ingreso) se acepten de forma explícita la política de privacidad y los términos, con los enlaces a la vista y una casilla «Acepto» antes de continuar. Que, cuando cambie cualquiera de los dos textos, la gente se entere y pueda aceptar la versión nueva o dejar de usar la suite.
   - **Qué hay hoy en `main`** (change `politica-y-aceptacion`, sin publicar; ver D3 a D5 de su [design](../openspec/changes/politica-y-aceptacion/design.md)):
     - un aviso «Al continuar aceptás los Términos y condiciones y la Política de privacidad…» junto a cada «Continuar con Google»;
     - el registro de las versiones aceptadas en `legal_acceptances`;
     - la pantalla `/aceptar` («Aceptar y continuar» o «No acepto: cerrar sesión») cuando falta aceptar una versión;
     - una franja de aviso previo dentro de la aplicación cuando se anuncia una versión nueva (15 días por defecto);
     - la puerta `LEGAL_GATE`, apagada.
   - **Qué falta:** la aceptación es por conducta inequívoca (oprimir «Continuar con Google»), **sin casilla**. Y el aviso de cambios sólo se ve dentro de la app: quien no entra no se entera.
   - **Decidido por Pablo (2026-11-20):** quien vuelve a entrar con «Continuar con Google» después de un cambio de versión también ve la pantalla que avisa que los textos cambiaron («Cambió») y los acepta ahí. Hoy no pasa: el ingreso registra la aceptación de la versión nueva (método `login`, D3) sin mostrar el cambio. Lo comprobó Pablo con su cuenta de Kleer el 2026-11-20. Sólo quien ya tenía sesión pasa por `/aceptar` (método `gate`).
   - **A decidir al explorar:**
     - dónde va la casilla: antes de «Continuar con Google» (botón inactivo hasta marcarla) o en `/aceptar` la primera vez, después de volver de Google;
     - si `/aceptar` también lleva casilla cuando cambia una versión;
     - cómo se avisa fuera de la app (por correo, depende de la prioridad 3);
     - cómo se ajustan D3 de `politica-y-aceptacion`, sus pruebas (`legal-notice.test.js`) y el texto «Al continuar con Google declarás…» de los términos.
   - **Aceptación:**
     - una cuenta nueva no se crea, o no entra a la app, sin la casilla marcada;
     - la fila de `legal_acceptances` registra la versión que se mostró;
     - con una versión nueva anunciada, la franja aparece y la puerta la exige desde la fecha de vigencia;
     - «No acepto» cierra la sesión;
     - pruebas unitarias y E2E de los tres casos, y revisión con teclado y lector de pantalla.

2. **Notificaciones** (asignación o vencimiento de una tarjeta, invitaciones, cambios de los textos legales, avisos operativos).
   - **Qué hay hoy:** la idea de Tareas y la de Web Push, en «Notificaciones» y «HomeSuite App: notificaciones push» (más abajo).
   - **A decidir al explorar:**
     - qué avisos valen la pena y con qué canal: un centro de avisos dentro de la app, Web Push o correo (prioridad 3);
     - preferencias por persona y cómo darse de baja;
     - qué datos viajan sin revelar contenido de un grupo o un tablero;
     - límites de envío y cómo se prueba sin mandar avisos reales.
   - **Aceptación:** exploración con Pablo y change con spec y pruebas.
   - **Aviso rápido de caída de la app** (Pablo, 2026-11-21; explorar junto con esta prioridad).
     - **Problema:** el chequeo de `/healthz` en GitHub Actions corrió 25 de las 336 veces programadas del 14 al 20 de noviembre ([vigilancia](HOMESUITE_VIGILANCIA.md#registro-de-horas-de-salida-y-ajustes)). Una caída puede pasar hasta medio día sin aviso. Pablo lo aceptó por ahora; los términos ya dicen que no prometemos disponibilidad continua y no cambian.
     - **Opción recomendada, un Worker vigía en Cloudflare:**
       - un Worker propio con un disparador programado cada 5 minutos consulta `/healthz` y, si falla, manda un correo a Pablo con `send_email`;
       - mandar correo a direcciones verificadas de la cuenta es gratis en todos los planes, no consume cuota y no depende del proveedor de la prioridad 3;
       - requiere activar Email Routing en `homesuite.info`, que hoy no tiene registros MX;
       - guarda si ya avisó, para no repetir el correo cada 5 minutos;
       - mantiene la decisión del 2026-11-02 de usar sólo GitHub y Cloudflare;
       - límite: si se cae Cloudflare entero, se cae también el vigía, y para eso están los avisos de incidentes del panel.
     - **Alternativa sin código:** un monitor externo gratuito.
       - UptimeRobot: 50 monitores cada 5 minutos; el uso comercial en el plan gratuito no está confirmado en su página.
       - Better Stack: 10 monitores cada 3 minutos.
       - Mira desde afuera de Cloudflare, pero suma una cuenta de terceros.
     - **Descartado por ahora:** las notificaciones del panel de Cloudflare. En el plan gratuito sólo mandan correo y no vigilan la app; los webhooks y PagerDuty piden planes pagos.
     - **No verificado:** si los Health Checks de Cloudflare exigen el plan Pro.
     - **Fuentes consultadas el 2026-11-21:** [envío desde Workers](https://developers.cloudflare.com/email-routing/email-workers/send-email-workers), [límites de Email Routing](https://developers.cloudflare.com/email-routing/limits/), [notificaciones de Cloudflare](https://developers.cloudflare.com/notifications/), [precios de UptimeRobot](https://uptimerobot.com/pricing) y [frecuencia de Better Stack](https://betterstack.com/docs/uptime/check-frequency/).
     - **Aceptación:** exploración con Pablo; change con spec, pruebas del aviso y su no duplicación, y ensayo de una caída simulada en staging.

3. **Correo electrónico** (invitaciones, avisos de cambios legales y otras notificaciones).
   - **Qué hay hoy:** el pedido de Cuentas Claras en «Cuentas Claras: envío de correo electrónico» (más abajo).
   - **Primera decisión, el proveedor** (pendiente; Pablo se inclina por un plan gratuito). Análisis de Brevo y Resend: [correo](HOMESUITE_CORREO_PROVEEDORES.md). Gmail queda descartado porque el remitente no puede ser `homesuite.info` y su contraseña de aplicación da acceso a toda la casilla. Datos oficiales de Cloudflare leídos ese día: el envío a cualquier destinatario exige el plan Workers Paid (US$5 por mes), que incluye 3.000 correos por mes. Está en beta.
   - **Después:**
     - dominio remitente con SPF, DKIM y DMARC;
     - el proveedor como encargado en [encargados](HOMESUITE_ENCARGADOS.md) y en la política de privacidad;
     - rebotes, reintentos y límites;
     - pruebas sin enviar correos reales en local y staging.
   - **Aceptación:** proveedor elegido por Pablo; change con spec y pruebas; textos legales actualizados si se suma un encargado.


## Base común: controles por completar (2026-10-24)

Seguimiento de la [matriz de cumplimiento](homesuite/README.md#cumplimiento-conocido-al-adoptar-la-base).
Responsable de priorización/revisión: Pablo; implementación a asignar al abrir cada cambio.
Los ítems restantes no quedan cerrados por el despliegue de staging.

- **Consola de administración para la persona dueña de HomeSuite** (pedido de Pablo, 2026-10-28, ya en producción; prioridad por confirmar). Quiere ver, como dueño, cuántas personas usan HomeSuite, cuántas están activas (último uso), cuántos grupos y movimientos hay y qué uso se le da a Remanso, entre otras cosas. Puntos a explorar y decidir: (1) **quién entra:** sólo cuentas de una lista de titulares definida fuera del código (variable o secreto), en una ruta propia que responda 404 al resto, de sólo lectura y con registro de accesos; (2) **qué se mide y con qué privacidad:** conteos agregados, sin ver contenido financiero ni datos personales de terceros salvo necesidad (el marco de identidad pide privacidad por defecto y bienestar sin presión de rendimiento); (3) **«último uso»:** hoy no se registra de forma explícita; se deriva de las sesiones y la actividad existentes o se agrega un campo (migración, y qué cuenta como uso); (4) **Remanso hoy no envía nada al servidor** (la sesión corre en el navegador y el estado de ánimo no se guarda ni se envía), así que medir su uso exige decidir si se cuentan sesiones de forma anónima y agregada, sin estado de ánimo, y entonces actualizar el spec («sin enviar»), los términos y la política de privacidad, y evaluar si hace falta consentimiento; (5) **Fun TasKing** es otra app con su propia base y ya tiene un panel de estadísticas (usuarios, tableros y tarjetas): decidir si la consola lo incluye o se mantienen separados; (6) costo de las consultas sobre la base de producción (sólo lectura) y cómo evitar que la consola afecte a las personas usuarias. Aceptación: exploración con Pablo (`/opsx:explore`) de las métricas y la privacidad; change con spec, pruebas de autorización (sólo la persona dueña; las demás reciben 404) y de que no se filtra contenido; textos legales revisados si se mide algo nuevo.
- **Prioridad alta antes de cargar datos reales — textos legales y aceptación (change `politica-y-aceptacion`, 2026-11-04).** Publicado el 2026-11-19 con la puerta encendida ([STATUS](STATUS.md)); Pablo aprobó los textos (versión `2026-11-19`) y decidió no pedir la lectura de una persona abogada, quizás la de otra IA. Falta que Pablo acepte los DPA de Cloudflare y GitHub ([encargados](HOMESUITE_ENCARGADOS.md)), cree la planilla privada de solicitudes ([procedimiento](HOMESUITE_SOLICITUDES_DATOS.md)) y revise los festivos. Aceptación: textos publicados en el sitio antes que la app, puerta encendida y las dos cuentas existentes aceptan en su primera visita. Los textos sobre baja de cuenta y eliminación de grupos los completan sus changes.
- **Eliminar la copia congelada del Fun TasKing original** (Pablo, 2026-11-19; sin fecha). Desde el traslado del 2026-11-10, la base D1 y los adjuntos R2 del Fun TasKing original siguen en la cuenta de Cloudflare como respaldo, sin acceso desde la aplicación. La política de privacidad (sección «Fun TasKing (Tareas)», último párrafo) dice «la vamos a eliminar cuando dejemos de necesitarla». Antes de borrar, decidir cuándo deja de hacer falta y comprobar que los respaldos de HomeSuite cubren lo trasladado (manifiesto del traslado en [migración](tasking/MIGRACION-HOMESUITE.md)). Aceptación: base y bucket originales eliminados con orden explícita de Pablo, por nombre confirmado; **en el mismo PR, actualizar ese párrafo de `privacidad.html` con la fecha de eliminación, una versión nueva de la política (fecha de «Última actualización», frase «entra en vigor» y `apps/app/src/legal.js`)** y la fila de Cloudflare en [encargados](HOMESUITE_ENCARGADOS.md) si cambia lo que se aloja.
- **Analizar la política de respaldo frente a la promesa de supresión** (Pablo, 2026-11-19). La política de privacidad (sección «Conservación, copias de seguridad y vigencia») promete: «Los datos que suprimimos por una solicitud no se vuelven a incorporar a la aplicación: si hubiera que restaurar una copia, antes de usarla se aplica de nuevo cada supresión». Pablo duda de que se pueda cumplir: al volver a una copia no se puede adivinar qué borró cada persona. A analizar:
  - la promesa cubre sólo las **supresiones por solicitud**, que quedan en la planilla de [solicitudes](HOMESUITE_SOLICITUDES_DATOS.md); ver si ese registro alcanza para volver a aplicarlas (qué se anota: persona, tablas, identificadores, fecha) o si hace falta un registro de supresiones dentro de la base o junto a los respaldos;
  - lo que cada persona borra por su cuenta (una tarjeta, un movimiento, un adjunto) no está prometido, pero también vuelve con una restauración: decidir si se acepta, se avisa o se registra;
  - qué restaura un respaldo hoy (D1 completo, Time Travel, adjuntos R2) y con qué RPO, según [recuperación](HOMESUITE_RECOVERY.md);
  - si conviene cambiar el texto de la política en vez del procedimiento.
  Aceptación: exploración con Pablo; procedimiento de restauración que incluya volver a aplicar las supresiones, ensayado sobre una base descartable, o una versión nueva de la política con un compromiso que se pueda cumplir. Se relaciona con «Exportación y eliminación administrada de un grupo» y con los changes `eliminacion-de-grupos` y `baja-de-cuenta-homesuite`.
- **Prioridad alta — Exportación y eliminación administrada de un grupo (bloquea aceptar datos financieros reales en producción).** Hoy el export de infraestructura da un SQL de recuperación, no una exportación entendible, y no hay borrado de un grupo. Debe existir, según [ciclo de vida de datos](HOMESUITE_DATA_LIFECYCLE.md): (1) exportación de un grupo con miembros, movimientos, componentes, moneda, revisiones y eventos en un formato documentado; (2) eliminación administrada del grupo completo, con confirmación reforzada y autorización exclusiva de quien corresponda; (3) exportación previa a la eliminación y comprobación de que no quedan filas financieras huérfanas; (4) política para solicitudes de eliminación de cuenta cuando la identidad siga siendo necesaria en libros compartidos o auditoría. Anular o editar un movimiento sigue creando una revisión, no reescribe el pasado. Aceptación: exploración con Pablo (`/opsx:explore`), change con pruebas de autorización y de integridad, y el ensayo de exportar, eliminar y restaurar sobre una base descartable. Decidido el 2026-10-28: se hace después del primer deploy, antes de abrir producción a datos reales.
- Automatizar la verificación previa al deploy de HomeSuite App y sitio. Las suites específicas entraron a CI el 2026-10-25; el comando de deploy aún no las encadena. Aceptación: fallos de cada suite bloquean la publicación.
- Hacer verificable la correspondencia entre SHA revisado, staging y producción; coordinar el uso compartido de staging. Aceptación: rechazo o detección explícita de una versión distinta antes de publicar. Avance 2026-11-17: cada publicación guarda el SHA en el mensaje de versión; falta rechazar o detectar una versión distinta antes de publicar.
- Revisar la detección de secretos de `verify-ready` y definir control efectivo. Aceptación: un fixture sintético demuestra detección sin exponer secretos reales.
- Corregir el aislamiento de `scripts/db-restore.sh` local: hoy elimina `.wrangler/state` completo. Aceptación: restaurar en estado descartable sin borrar D1/R2 ajenos al ensayo.
- Ensayar restauración aislada completa de TasKing y definir/comprobar recuperación y ciclo de vida de datos de HomeSuite antes de información irreemplazable. Incluir índices, triggers y archivos aplicables; registrar RPO/RTO y resultados.
- Seguir el respaldo diario de HomeSuite, comprobar la notificación de fallos y acordar RPO/RTO. La primera ejecución programada corrió el 2026-10-28 11:19 UTC y terminó con éxito (run #40679091382); falta la notificación de fallos y el RPO/RTO. Actualización 2026-11-03: la corrida programada 41638511964 (12:46 UTC) dio success; la alerta por fallos (job `notify-failure`), el chequeo de `/healthz`, el control de antigüedad y la revisión semanal están implementados (change `alertas-minimas-homesuite`), **sin verificar**: el pendiente de «alerta por fallos» sigue abierto hasta el checklist de [vigilancia](HOMESUITE_VIGILANCIA.md); el RPO/RTO propuesto lo confirma Pablo. El ensayo manual del workflow del 2026-10-27 verificó exportación, carga en R2, descarga y restauración de la base vacía; no prueba aún el cron ni el comportamiento con datos reales. Actualización 2026-11-02: la subida a R2 falló del 31/10 al 02/11 por un permiso faltante y quedó resuelta (corrida manual 41545757501 en success; ver la fila siguiente y [recuperación](HOMESUITE_RECOVERY.md)). El cron programado se confirmó el 2026-11-03: corrida 41638511964 (schedule) en success, `production/20261103T124638Z`.
- **Prioridad alta antes de cargar datos reales — dejar funcionando el respaldo diario con el token nuevo.** Verificado el 2026-10-28 (panel de Cloudflare): el token anterior era **de usuario, de todas las cuentas y sin caducidad**, y `D1` no admite alcance por base (sólo dominios, Workers, apps y buckets de R2). Se creó `homesuite-token`, **de cuenta**: D1 Write de cuenta completa (alcanza a todas las bases de la cuenta, incluidas las de TasKing) y R2 Item Read/Write sólo en `homesuite-app-backups`; **sin caducidad por decisión de Pablo** (riesgo aceptado, su razón: probabilidad mínima de filtración). Resuelto el 2026-11-02: al token le faltaba el permiso de cuenta «Workers R2 Storage Write»; Pablo lo agregó y la corrida manual 41545757501 dio success (subida y verificación desde R2 de `production/20261102T232917Z`). Pablo informó que borró los dos tokens de usuario que sobraban (`homesuite-production-backup` y `Cloudflare Agent Token - 2026-06-24`). Permisos actuales: D1 Write de toda la cuenta, Workers R2 Storage Write de toda la cuenta (alcanza a todos los buckets; la alternativa de subir por S3 con credencial limitada al bucket quedó descartada por ahora) y R2 Bucket Item Read/Write de `homesuite-app-backups`; sin caducidad por decisión de Pablo. Confirmado el 2026-11-03: la corrida programada 41638511964 terminó en success (40 s), con subida y verificación desde R2 de `production/20261103T124638Z`. Falta: evaluar la alternativa de una cuenta de Cloudflare propia para producción. Detalle en [recuperación](HOMESUITE_RECOVERY.md). Responsable de revisión: Pablo.
- Automatizar enlaces internos de documentación en CI. Aceptación: un enlace local roto falla y los enlaces válidos pasan sin consultar red.

## 🧘 Remanso: decisiones y riesgos pendientes (2026-10-26)

Ficha: [Remanso](productos/REMANSO.md). Primer corte en la rama `feature/remanso`
(ver [STATUS](STATUS.md)). Nada de lo siguiente está decidido ni resuelto; los ítems
marcados **investigar** requieren una investigación a fondo en internet (qué
conviene y cómo) antes de elegir, y su resultado se registra aquí.

- **Prioridad alta — Sonidos reales (grabaciones) para Remanso** (Pablo, 2026-10-28). Pablo reunió grabaciones reales que reemplazarían el sonido sintetizado del motor (fondos y, si corresponde, gongs). Hoy todo se sintetiza en el dispositivo y el spec dice «sin descargar audio»; esto lo cambia. Puntos a resolver: (1) **peso y carga:** órdenes de magnitud por minuto de audio, WAV estéreo 44,1 kHz ≈ 10,6 MB, MP3 a 128 kbps ≈ 1 MB, Opus a 64 kbps ≈ 0,5 MB; un fondo se resuelve con un **bucle** de 1 a 3 minutos (no la sesión entera), de modo que cada fondo pesaría del orden de 0,5 a 2 MB comprimido y habría que bajar **solo el elegido**, con caché; los pesos reales se miden con los archivos de Pablo; (2) **bucles sin corte audible** y volumen parejo entre fondos; (3) **licencia y atribución de cada archivo**, verificadas antes de usarlas y registradas en el repositorio (fuente, autor, licencia); (4) **el nivel con cuenta pasa a ser una restricción de servidor** si los archivos del nivel con cuenta no deben ser públicos: hoy los archivos son estáticos y cualquiera podría pedirlos; (5) el audio en iPhone y con la pantalla bloqueada cambia con archivos (un `<audio>` no se comporta como Web Audio); (6) cambios de spec («Fondos sonoros»), de la política de contenido, de las pruebas y del motor (huella fijada). Aceptación: Pablo reúne los archivos con fuente, licencia, duración y peso; exploración con Pablo (`/opsx:explore`) de formato, bucles y carga; change con spec modificada y prueba de carga en conexión lenta; escucha de los seis fondos seguidos en el teléfono. Sustituye al ítem «fondos sintetizados vs. grabados» de más abajo. Actualización 2026-11-02: el kit CC0 está en `/home/pablo/Dropbox/dev/remanso-audios/`: 6 Opus de Freesound con su manifiesto y sus SHA-256 verificadas. **Propuesta:** change `remanso-sonidos-naturales` (sin implementar; después de los changes de Cuentas Claras). Decisiones de Pablo tras escuchar el prototipo (2026-11-02): kit CC0 de Freesound con créditos como buena práctica, los cinco fondos a la vez, Natural por defecto para todas las personas (los niveles no cambian), convivencia con el sintetizado por preferencia «Natural / Sintetizado» del dispositivo y respaldo automático; los gongs siguen sintetizados; lluvia larga (316 s) sin cruce, agua sin cruce, noche con cruce de 4 s, bosque y fuego con dos capas. La lluvia larga no entra en el presupuesto de memoria de un buffer: el change propone reproducir en flujo los fondos largos. Quedan abiertas en el change: la prueba en iPhone (flujo de la lluvia y Ogg Opus), AAC para iPhones sin Ogg Opus y la repetición de bosque y fuego en 30 min.
- **Remanso: sonido de mar (olas en la orilla)** (Pablo, 2026-11-02). Con la versión natural de «agua» (un arroyo, Nox_Sound) se pierde el mar que tenía el fondo sintetizado. Pablo va a buscar una grabación real de olas en la orilla (CC0 o con otra licencia compatible, verificada en la ficha de origen) para retomarlo más adelante. Aceptación: archivo con fuente, autor, licencia, duración y peso; decidir si es un fondo nuevo o una variante de «agua» (nivel de acceso y entrada en el manifiesto de sonidos incluidos); empalme, nivel y presupuesto de memoria según el change `remanso-sonidos-naturales`. Depende de que ese change esté implementado.
- **Historial de sesiones** `{ fecha, minutos, fondo, ánimo }`: persona u hogar, para qué, sin rachas ni presión. Hoy el ánimo no se guarda ni se envía. Aceptación: exploración con Pablo; si se guarda, migración, privacidad y export definidos.
- **Publicar Remanso en producción** (app y sitio público). La placa y la landing existen y funcionan en staging; el sitio de producción dice «en preparación». Aceptación: aprobación explícita de Pablo, publicación de la app y el sitio por separado según [operación](homesuite/OPERACION.md), y la landing de producción con enlace real a la app.
- **Elección del gong en el perfil** para que siga a la persona entre dispositivos (hoy vive en el dispositivo). Aceptación: exploración con Pablo; si se guarda en el servidor, migración compatible, API con CSRF y qué pasa sin cuenta.
- **Más sonidos de gong o campanas** si hace falta; hoy son tres (brillante, profundo, cuenco) y los dos últimos requieren cuenta.
- **Modo oscuro para todo el shell de la app.** Hoy sólo Remanso adapta el encabezado. Aceptación: tokens compartidos y snapshots de las demás rutas actualizados con revisión visual.
- **Investigar: iPhone en modo silencio.** Web Audio probablemente no suene con el interruptor activado. Hallazgo de la búsqueda del 2026-10-28 (fuentes: boletines de WebKit y guías de desarrollo, no documentación oficial): iOS trata Web Audio como sonido «ambiente», que obedece el interruptor, mientras que los elementos de medios lo ignoran; desde iOS 17 se puede pedir `navigator.audioSession.type = "playback"` (con detección de la función; evitar los tipos «transient»), y antes se usaba un `<audio>` silencioso de un segundo (con el efecto lateral de mostrar controles de medios en la pantalla de bloqueo). No hay API para leer el estado del interruptor; un botón propio de silencio es un respaldo. Nadie en el equipo tiene iPhone (decisión de Pablo): opciones para probarlo son una persona con iPhone con una lista de pasos, un servicio de dispositivos reales en la nube (BrowserStack o similar; precios sin verificar) o Playwright con WebKit, que no reproduce el interruptor ni el bloqueo. Aceptación: prueba en un dispositivo real en ambas posiciones y solución o aviso decidido; la línea de `audioSession` ya está implementada (2026-10-28, `ensureCtx()` en `SuiteEngine`) pero **sin verificar en un iPhone**: queda sin aceptar hasta esa prueba.
- **Investigar: pantalla bloqueada o app en segundo plano.** El audio puede cortarse; el Wake Lock no se renueva al volver a la pestaña. Evaluar PWA/app nativa con reproducción en segundo plano. Aceptación: opciones comparadas con fuentes y decisión.
- **Investigar: arranque suspendido del audio.** En Firefox headless ~1 de cada 8 inicios queda «En pausa» hasta pulsar «Reanudar». Aceptación: reproducir en iOS/Android reales y decidir si la interfaz debe reintentar.
- **Volumen relativo entre fondos:** calibrado a mano. Aceptación: escuchar los seis seguidos en el teléfono y ajustar.
- *(Superado por el ítem de prioridad alta «Sonidos reales», 2026-10-28.)* **Investigar: fondos sintetizados vs. grabados.** Sintetizados no tienen licencias ni peso pero suenan menos reales; si se pasa a grabaciones, verificar la licencia de cada archivo (p. ej. CC0). Si el nivel con cuenta llegara a incluir grabaciones, mover la restricción de nivel al servidor.
- **Segundo motor de navegador (WebKit/Safari)** para las pruebas automáticas de Remanso; hoy Chromium y, de forma opcional e intermitente, Firefox.

**Reemplaza a**: `PROJECT_BACKLOG.md` (raíz) y `docs/backlog.txt` — unificados y borrados el 2026-07-04.

Este es el documento madre de prioridades del producto: qué falta, por qué importa, y con qué nivel de detalle ya está pensado. Para el historial de qué se implementó y cómo, ver [`docs/STATUS.md`](STATUS.md).

---

## Identidad de marca: aplicación pendiente (2026-10-26)

Origen: [Identidad y visión](HOMESUITE_IDENTIDAD_Y_VISION.md), §11. Son tareas de
exploración y revisión, no un roadmap comprometido; ninguna autoriza cambios de código,
logo ni paleta por sí sola. Priorización y aprobación: Pablo.

- Explorar el alcance individual de Cuentas Claras (registro sin grupo, estructura mínima, privacidad, paso a compartido) antes de reflejarlo en landing o app.
- Definir el alcance individual de TasKing y Compras y su comunicación.
- Revisar la identidad visual actual (emblema y favicon) antes de proponer cambios. El acento por producto ya se aplicó (2026-10-27, `acentos-y-catalogo-publico`); el azul verdoso de Compras queda definido y sin uso.
- Reponer Compras (sitio y app) cuando la herramienta exista: recuperar su landing del historial de git (`apps/site/public/compras.html` hasta el commit `da8626c`), reponer las tarjetas, la ruta, su entrada en `apps/app/src/tools.js` y su clase de acento, y quitarla de la lista de retiradas de `scripts/homesuite-coherencia.mjs`.
- Decidir si y cómo comunicar productos en exploración (Rituales, Momentos, Bitácora) y sus nombres definitivos. «Pausa» salió el 2026-10-27: Remanso, la herramienta de meditación ya integrada, ocupa su lugar.
- Definir estrategia de idioma/localización y privacidad/modelo de datos para herramientas de bienestar.

---

## 🔄 Cómo mantener este documento actualizado

- **Fuente única**: toda idea nueva, pedido de Pablo, o feature pendiente se agrega acá — no se crean archivos de backlog paralelos.
- **Al completar algo**: mover el ítem a "✅ Completado", con la fecha. El detalle técnico de la implementación va en `docs/STATUS.md`, no acá — acá solo queda la referencia.
- **Al surgir una idea nueva**: agregarla en la sección de prioridad que corresponda (🔴 Prioritario, 🟠 Alta, 🟡 Media, 🟢 Baja/futuro), con esfuerzo estimado si se conoce (🟢 chico · 🟡 medio · 🔴 grande).
- **Al re-priorizar**: mover el ítem entre secciones — no hace falta pedir permiso para reordenar, solo para decidir qué se hace *ahora*.
- **División de responsabilidades**:
  - `docs/PRODUCT_BACKLOG.md` (este archivo) → **qué falta y por qué** (prioridades, visión, ideas).
  - `docs/STATUS.md` → **qué existe y cómo** (implementación, tests, fecha de cada sesión).
  - `docs/ADRs.md` → **por qué se decidió así** (decisiones de arquitectura).

---

## 🏠 Horizonte de producto: HomeSuite

- **Migrar TasKing a la app de HomeSuite y retirar su autorización global**
  (decisiones de Pablo, 2026-11-09). Propuesta en
  [OpenSpec: migrar-tasking-homesuite](../openspec/changes/archive/2026-11-20-migrar-tasking-homesuite/proposal.md),
  integrada en `main` y activa en staging y producción desde 2026-11-10
  ([evidencia](tasking/VERIFICACION.md)). Corte completado: se conservaron funciones y permisos por
  tablero, independientes de los grupos de Cuentas Claras. Cualquier cuenta
  HomeSuite puede entrar y disponer de su tablero personal; quienes ya usaban
  TasKing recuperan sus tableros con la misma cuenta de Google, incluso si crean
  su cuenta HomeSuite después del traslado. La autorización del origen se mantuvo
  hasta el corte. La lista global, su gestión y solicitudes ya no tienen rutas ni
  controles activos; los secretos independientes se retiraron de ambos puentes.
  Staging confirmado con dos cuentas Google; recuperación sin personal duplicado
  corroborada en la primera. Invitación, revocación y aislamiento cuentan con
  cobertura automatizada; producción pasó 30/30
  comprobaciones de coherencia y backups pre/post restaurados. **Seguimiento:**
  smoke real de producción confirmado por Pablo el 2026-11-10 (aviso, Google,
  tableros, edición, adjunto y salida/reingreso); los cinco secretos heredados de
  cada puente ya fueron retirados. El change OpenSpec conserva criterios abiertos
  y no se considera archivado. TasKing ya está incorporado al HomeSuite; ensayos
  físicos de la PWA siguen en el trabajo PWA de Claude, fuera del cierre de esta
  migración. El dock continúa como idea separada, sin diseño ni prioridad acordados.

- **Navegación entre aplicaciones de la suite, tipo dock** (pedido de Pablo,
  2026-11-09). Explorar una forma sencilla de moverse entre las aplicaciones de
  HomeSuite. El dock es una idea de interacción, todavía sin diseño decidido.
  Queda fuera del alcance de la migración de TasKing: no es requisito ni bloqueo
  para incorporarlo a la app. Prioridad y alcance por definir con Pablo.

**Estado:** visión y MVP documentados; landing pública en producción desde el
2026-09-21 en `https://homesuite.info/`, con `www` redirigido al apex. La suite
autenticada funciona en staging; el núcleo cotidiano de Cuentas Claras está en
una rama de revisión y Compras aún no está implementada. Esto no reemplaza
automáticamente el foco vigente de TasKing.

HomeSuite será la marca paraguas en `homesuite.info` para herramientas de la vida
cotidiana del hogar (ver [identidad](HOMESUITE_IDENTIDAD_Y_VISION.md)). La dirección acordada es reutilizar Cloudflare, autenticación y
operación mediante un monorepo. El sitio público tendrá un Worker sin datos ni
sesión; la aplicación autenticada será un monolito modular con staging aislado,
manteniendo separados los dominios de Tareas, Cuentas Claras y Compras.

Orden estratégico inicial:

1. plataforma mínima: identidad estable, sesión, grupos e invitaciones;
2. **Cuentas Claras**, con el objetivo concreto de reemplazar Splitwise;
3. migración gradual de TasKing a `/tareas`, sin big bang;
4. **HomeSuite Compras**, reutilizando la plataforma colaborativa.

Los ingresos compartidos que afectan el saldo neto sí forman parte del MVP.
Presupuesto, análisis global de ingresos del hogar y flujo de caja son una evolución
prevista, no parte del primer producto financiero. Antes de implementar cada etapa
se seguirá el ciclo OpenSpec completo y se incorporarán sus tareas concretas a las
prioridades de este backlog.

Documentación fuente:

- [Visión de HomeSuite](HOMESUITE_VISION.md)
- [Infraestructura, dominios y repositorio](HOMESUITE_INFRASTRUCTURE.md)
- [MVP de Cuentas Claras](HOMESUITE_CUENTAS_CLARAS_MVP.md)
- [Brief de exploración de Cuentas Claras y referencia de Tricount](HOMESUITE_CUENTAS_CLARAS_EXPLORACION.md)
- [User Journey de entrada y migración de Cuentas Claras](HOMESUITE_CUENTAS_CLARAS_JOURNEY.md)
- [User Story Map de Cuentas Claras](HOMESUITE_CUENTAS_CLARAS_STORY_MAP.md)
- [ADR-018: HomeSuite como suite modular](ADRs/ADR-018-homesuite-suite-modular.md)

### Corte activo: plataforma mínima de Cuentas Claras (A)

Estas son User Stories candidatas. Están ordenadas por dependencia de producto,
no son tareas técnicas ni un change OpenSpec activo. Cada propuesta se dividirá
en un change pequeño al llegar a `propose`.

#### Capacidad transversal posterior: perfil de HomeSuite

Una vez que la identidad Google y la sesión real estén resueltas, HomeSuite debe
ofrecer un perfil único para la suite: nombre visible, avatar emoji y color. El
perfil base se identifica por el mismo usuario interno vinculado al `sub` de
Google y puede mostrarse en Cuentas Claras, TasKing y futuros productos.

No se copiarán datos entre productos ni se compartirán sus preferencias: cada
producto conservará su configuración propia. Antes de leer el perfil existente
de TasKing o migrarlo, se definirá un contrato explícito y una migración
consentida; hasta entonces, el perfil de HomeSuite será su fuente de verdad. Así
evitamos acoplar la nueva plataforma a la cookie, la base o el Worker actual de
TasKing.

| Orden | Historia | Resultado observable |
|---|---|---|
| HP-01 | Como persona usuaria, quiero editar mi nombre visible, avatar emoji y color desde HomeSuite para que mi identidad se vea de forma consistente en los productos de la suite. | Los productos que ya usan la plataforma muestran el mismo perfil base, sin duplicar datos personales. |
| HP-02 | Como persona usuaria con perfil previo en TasKing, quiero que HomeSuite pueda proponer reutilizarlo de forma segura para no cargarlo de nuevo. | Sólo tras autenticación con la misma identidad estable y confirmación explícita se copia el perfil; los datos y preferencias de TasKing permanecen aislados. |

#### Capacidad transversal posterior: administración y temas de la suite

La titularidad de un grupo no equivale a administrar HomeSuite. Existirá un
rol técnico y explícito de **administración de la suite**, inicialmente asignado
al usuario administrador de la plataforma. Su perfil ofrecerá una entrada a la
administración global y a la de cada producto habilitado.

La primera consola deberá priorizar salud y operación: usuarios, grupos,
invitaciones, uso por producto y conteos agregados de registros (por ejemplo,
transacciones). El acceso al contenido privado de un grupo o a movimientos
individuales no será implícito por ser administrador: requerirá una capacidad
separada, justificación visible y auditoría, si alguna vez resulta necesaria.

Los temas visuales también serán una capacidad compartida, con tokens comunes
que cada producto aplica sin perder su propia interfaz. La nomenclatura y la
paleta inspiradas en América Latina se explorarán cuando Cuentas Claras sea
usable; no se congelan nombres ni colores antes de esa conversación de diseño.

| Orden | Historia | Resultado observable |
|---|---|---|
| HA-01 | Como administrador de HomeSuite, quiero acceder desde mi perfil a una consola de suite y a las administraciones de productos para operar la plataforma sin confundir ese poder con la titularidad de un grupo. | El acceso sólo aparece y funciona para administradores de plataforma; toda acción administrativa queda auditada. |
| HA-02 | Como administrador, quiero ver indicadores agregados de usuarios, grupos y uso de cada producto para conocer el estado de la suite sin exponer contenidos privados por defecto. | La consola muestra métricas agregadas y separa expresamente cualquier acceso excepcional a datos individuales. |
| HT-01 | Como persona usuaria, quiero elegir temas visuales coherentes entre productos para reconocer mi experiencia de HomeSuite en Tareas, Cuentas Claras y Compras. | La selección usa tokens compartidos; cada producto conserva su composición y preferencias específicas. |
| HT-02 | Como persona usuaria, quiero temas con nombres e historias inspirados en América Latina para que la suite tenga una identidad cercana y no genérica. | La paleta y sus nombres se definen en una exploración visual posterior, con referencias culturales cuidadosas y sin apropiación superficial. |

| Orden | Historia | Resultado observable |
|---|---|---|
| HG-01 | Como titular, quiero iniciar sesión y crear un grupo con mi libro de Cuentas Claras para tener una frontera privada y un punto de partida propio. | El titular ve únicamente su grupo y su libro nuevo. |
| HG-02 | Como titular, quiero invitar a una persona por email para que ambos veamos el mismo libro sin compartir una cuenta. | La invitación se acepta una vez; ambas personas acceden al mismo grupo y no a grupos ajenos. |
| HG-03 | Como titular, quiero previsualizar un CSV de exportación de Splitwise y mapear sus participantes para saber qué se importará antes de guardar. | Se distinguen participantes, movimientos y fila de resumen; se muestran conteos y saldos previstos por moneda. |
| HG-04 | Como titular, quiero decidir qué hacer ante cada incidente de importación para no perder control sobre mi historia. | Cada incidente muestra fila y motivo; puedo cancelar, aplicar un supuesto explícito o importar el subconjunto seguro. |
| HG-05 | Como titular, quiero confirmar una importación idempotente y ver su conciliación para confiar en los saldos migrados. | El lote registra origen, supuestos y filas no importadas; compara saldos; un reintento no duplica dinero. |
| HG-06 | Como integrante, quiero registrar un gasto compartido simple después de importar para continuar mi uso cotidiano. | Un pagador, dos participantes y división igual actualizan el saldo y la cronología de ambos. |
| HG-07 | Como integrante, quiero buscar libremente por texto, participante o monto para encontrar movimientos propios e importados en una sola lista. | La búsqueda normaliza texto, incluye total y efecto individual, explica la coincidencia y marca el origen importado. |

**Estado 2026-09-22:** `plataforma-homesuite-minima` está en WIP. PR #59 dejó
integrados Worker aislado, esquema D1, restricciones de owner/invitación y demo
local. El corte en curso convierte creación de grupo e invitación en operaciones
D1 locales cubiertas por integración; Google OAuth, sesión host-only, staging y
producción siguen pendientes. Después, `importacion-splitwise-inicial` cubre
HG-03 a HG-05; no se mezclarán autenticación, modelo financiero y parser de
importación en un solo change.

**Estado 2026-10-23:** el recorrido con dos cuentas y la base financiera están
verificados en staging (#68 y #71, aún abiertos). La rama
`feature/homesuite-financial-core` implementa HG-01, HG-02 y el uso cotidiano
de HG-06, además de ingresos, transferencias, balances, correcciones y
exportación. HG-03 a HG-05 y HG-07 quedan para el cambio de importación y
búsqueda. No hay publicación productiva de Cuentas Claras.

**Avance del mismo corte:** `feature/homesuite-splitwise-import`, apilada sobre
el núcleo, implementa HG-03 a HG-05 y HG-07 con CSV, mapeo, incidentes,
conciliación, importación idempotente y búsqueda conjunta. Falta integrar y
validar ambas ramas en staging antes de cambiar el estado de estas historias a
completado.

**Ajustes de revisión 2026-10-23:** la rama apilada
`feature/homesuite-review-feedback` amplía monedas a Sudamérica y México,
incorpora URLs de grupo legibles pero estables, lleva a la segunda cuenta
directamente a sus invitaciones pendientes y permite buscar fragmentos de
montos ignorando separadores de miles.

---

## ✅ Completado

| # | Feature | Notas |
|---|---|---|
| #0 | 🔗 Deep-link a tarjeta | |
| #1 | 📜 Historial de actividad | Por tarjeta + panel de actividad del tablero, filtros por usuario/fecha |
| #2 | 🏷️ Etiquetas + filtro | Atajos numéricos 0-9, hasta 10 por tablero |
| #3 | ✅ Checklists / subtareas | |
| #4 | 🔐 Proteger adjuntos | |
| #5 | 🛡️ Validar JWT de Google | Hardening del login |
| #6 | 🌙 Modo oscuro/claro | |
| #7 | 📊 Lead time (a nivel tablero) | Parte de #8 — falta la versión personal, ver Media prioridad |
| #8 | 📊 Workflow Analytics Engine / ¿Cómo vamos? | MVP completo: completadas por período, burn-up, WIP, ¡Pilas con esto! (Quietas + Por vencer + Pulso WIP) |
| — | Columnas personalizables (crear/editar/eliminar/reordenar) | |
| — | Columnas de cierre múltiples (`isDone` toggle) | Desacoplado de la posición |
| — | CSP + Security Headers | |
| — | Polling en tiempo real (5s) | Reemplaza la necesidad de WebSockets/Durable Objects para el caso de uso actual |
| — | 👤 Perfil de usuario (nombre + avatar emoji + color) | |
| — | 💬 Autoría en comentarios | Autor + avatar + fecha |
| — | ✏️ Renombrar tablero desde la UI | |
| — | 🗑️ Borrar tablero | Solo dueño, tablero no personal |
| — | 💾 Backup automático (Cron + R2) | ⚠️ Corregido 2026-07-07: NO estaba operativo en prod — cron sin aplicar al worker + bug `_cf_METADATA` rompía el dump. Ver hallazgos 🔴 abajo. Falta además el push a GitHub (secrets pendientes, ver Media prioridad) |
| — | Import/Export JSON + CSV completo | Incluye etiquetas, checklists, responsable |
| — | 🎯 Objetivos (gestión por metas) | |
| — | 🎯 Pulso WIP "Dejar de empezar y empezar a terminar" | 2026-07-04 — ver detalle en `docs/STATUS.md` |
| #10 | 🎨 Temas de color (paleta oficial + selector por tablero) | 2026-07-11 — Candy Pop es el default de toda la app (Kanban + páginas públicas); Sunset Pop/Citrus Fresh/Jungle Pop seleccionables por tablero desde ⚙️ → Tema; prompt de bienvenida para el dueño en tableros sin paleta. Ver detalle en `docs/STATUS.md` |
| — | 🧹 Purga de `rate_limit_log` + backup automático operativo | 2026-07-11 — código de PR #19 (2026-07-07) ya estaba mergeado y testeado; el gap real era que el cron nunca se registraba en el worker de producción (`triggers.crons` vivía solo en `env.production`, no en el nivel raíz que usa `npm run deploy`). Fix + verificado en el log del deploy (`schedule: 0 */8 * * *`) |
| — | 🔒 Revocación de acceso efectiva | 2026-09-07 — re-chequeo de `allowed_emails` en cada request autenticado por cookie real (no en el bypass de dev/tests) + página pública `/revoked` con mensaje diferencial. Ver `docs/ADRs/ADR-015-revocacion-acceso-sesion-cookie.md` y `docs/STATUS.md` |
| — | ⚡ Mutaciones de tarjetas y etiquetas sin recargas globales | 2026-09-11 — incluida en v2.2.0. Crear/editar y asignar/quitar etiquetas actualiza el estado desde la respuesta confirmada; evita el tramo de tres lecturas que sumaba ~1,4–1,5 s en la línea base. Comprobación del 14/09 documentada; Pablo confirmó el 15/09 que toda la interacción se siente más veloz. |
| — | ⚡ Menos llamadas de backend (v2.2.1) | Producción 2026-09-14; mejora percibida confirmada por Pablo el 15/09. Ronda de performance cerrada; nuevas optimizaciones solo ante demoras observadas. |
| — | 🔒 Cabeceras de seguridad en el documento | 2026-09-17 — el diagnóstico del backlog estaba equivocado: no era que el CSP tuviera `'unsafe-inline'`, era que **ninguna cabecera de seguridad llegaba al HTML**. El Asset Worker respondía antes que el Worker, así que la app no tenía CSP ni `X-Frame-Options` (era enmarcable). El único test que lo cubría invocaba `app.request()` y se salteaba el ruteo. Ver ADR-017 |
| — | 🧩 Frontend en módulos ES | 2026-09-17 — `index.html` pasó de 4.545 a 512 líneas de markup; el JS vive en 17 módulos bajo `public/js/` con tres capas y dirección de dependencia única. Habilitó `script-src 'self'` sin `'unsafe-inline'`. Ver ADR-017 |
| — | ⌨️ Esc cierra la ayuda (F1) | 2026-09-17 — el impacto era mayor que el reportado: con la ayuda abierta el guard `.overlay.open` mataba **todos** los atajos, y como Esc no cerraba, no había salida por teclado. Se sumó a la cadena de Escape (un solo lugar decide qué cierra Esc) y se borró el código muerto. 5 tests E2E nuevos |
| — | 🔄 Sincronización de comentarios, checklists y borrados | 2026-09-15 implementada (ADR-016, migración 0015); llegó a producción el 2026-09-18 junto con la v2.3.0 |
| — | 🚦 Migrar antes de desplegar el Worker | 2026-09-18 — los scripts desplegaban antes de migrar, contra lo que pedía la documentación desde el 15/09. Con la 0015 sin aplicar en producción eso abría una ventana de 500. `test/deploy-scripts.test.js` verifica el orden |

| — | 📱 Tip diario completo en móvil, etiquetas en tarjeta nueva y teclado en checklists | 2026-10-23 — v2.3.1 (PRs #65, #66 y #67). `100dvh` en el `body`; `draftLabels` con el patrón de `draftGoals`; Tab/Enter/Backspace en ítems de checklist (ADR-014). Falta auditar el resto de los campos del modal con el mismo criterio de teclado. Ver `docs/STATUS.md` |
| — | 🎯 Progreso de objetivos con varias columnas de cierre + validación de columna al guardar tarjetas | 2026-10-23 — v2.3.2 (PRs #77 y #78). El progreso cuenta todas las columnas `is_done` (servidor y cliente); crear/editar/reordenar rechazan columnas inexistentes con 400 y el import manda las tarjetas desconocidas a la primera columna. Ver `docs/STATUS.md` |
| — | 🔎 Cuentas Claras: buscar la categoría escribiendo | 2026-10-29 — pedido de Flori (PR #121, con un (?) que muestra las categorías disponibles). Un solo campo que filtra mientras se escribe y ofrece crear si nada coincide; el `<select>` sigue como alternativa sin JavaScript. En producción desde 2026-10-31 |
| — | 💳 Cuentas Claras: forma de pago del movimiento | 2026-10-29 — pedido de Flori (PR #122, migración `0012_payment_method.sql`). Lista fija y opcional (Efectivo, Débito, Crédito, Transferencia, Billetera virtual); no aplica a transferencias entre personas. En producción desde 2026-10-31 |
| — | 💾 Restore drill con exports reales de D1 | 2026-10-31 — PR #123. El respaldo diario y el previo al deploy fallaban desde la migración `0008` (`no such table: main.splitwise_import_batches`): el export deja filas antes de la tabla a la que apuntan. Ahora el drill carga con las claves foráneas apagadas y las verifica después con `PRAGMA foreign_key_check`. Comprobado con el respaldo real de producción (`production/20261031T193343Z` en R2) |
| — | 🔒 Cookies malformadas, HSTS por hostname, Hono parchado y backups fuera de Dropbox | 2026-11-02 — PR #128 (2026-10-30), en producción: app `19341daf` y TasKing `8a85baf6` (detalle en [STATUS](STATUS.md)). `decodeURIComponent` ya no puede tumbar sesión/OAuth con un `%` roto (`decodeCookieValue`); en rutas legacy se quitó la doble decodificación; HSTS compara el hostname, no `url.includes("localhost")`; se retiró `X-XSS-Protection`; Hono 4.13.14 (GHSA-5r4p-p66f-jhc7). Los dumps pasaron de `~/Dropbox/dev/tas-king/backups/` a `~/dev/tas-king-backups/`. Con tests de regresión. La app de HomeSuite no envía HSTS (ver Media prioridad) |
| — | 🔒 HSTS en la app de HomeSuite | 2026-11-02 — PR #133 (`992580c`), en producción: app `2efcc20f`. `Strict-Transport-Security: max-age=31536000; includeSubDomains`, sin `preload` (la app es un subdominio; el preload se pide en el apex). El Worker la envía salvo en `localhost`, `127.0.0.1` y `[::1]`, comparando el hostname; los estáticos de `/remanso` y `/jardin-zen` la llevan por `public/_headers`, que va siempre. Verificada en `/`, `/jardin-zen` y un asset en staging y producción |
| — | 🧘 Jardín Zen v0.4: mango invertido, giro suave, rastrillo visible y dos rastrillos de madera | 2026-11-02 — PR #132 (`5658a2d`), en producción: app `2efcc20f` (detalle en [STATUS](STATUS.md)). Giro de 185 ms, botón «Rastrillo visible / oculto» que se recuerda en el navegador, un rastrillo por grosor (25,7 px el fino y 34,5 px el normal) y arreglo del `querySelector` de 2.5D. Pablo lo aprobó en staging. Sin verificar: WebGL 2 con aceleración real en celular y la prueba de Pablo en producción. Change OpenSpec `jardin-zen-rastrillo-v04` archivado (2026-11-03-jardin-zen-rastrillo-v04) |
---

## 🛠️ Implementado, pendiente de publicar

En producción desde 2026-10-31 (app `2f225b89`, sitio `a1f89eb3`; detalle en [STATUS](STATUS.md)). Pablo informó el 2026-11-02 que hizo el recorrido con su cuenta real de Google en producción (entrar y salir) y que probó Jardín Zen en un celular real (sin modelo ni navegador):

- **Jardín Zen beta v0.2** (`/jardin-zen`, PR #124): probado por Pablo en un celular real (2026-11-02, sin detalles de dispositivo).
- **Tarjetas de herramientas en 2×2** en la app y en el sitio (PR #125).
- **Cuentas Claras: buscar la categoría** (PR #121) y **forma de pago** (PR #122, migración `0012_payment_method.sql` ya aplicada en la base de producción).

Lo que está en `main` sin publicar no se anota: se calcula con git ([qué va en STATUS](homesuite/METODO.md#qué-va-en-status)).

---

## 🧪 Verificaciones manuales pendientes de changes archivados

Changes de OpenSpec archivados desde el 2026-11-03, o a punto de archivarse (implementados y en producción), que conservan una tarea sin marcar porque solo la puede cerrar Pablo con un dispositivo real o de oído. Cada tarea lleva en su `tasks.md` la nota «pendiente de verificación manual, ver backlog».

| Change archivado | Qué falta verificar | Cómo se cierra |
|---|---|---|
| `remanso-meditacion` (7.5) | Remanso en el teléfono de Pablo: sin cuenta y con cuenta, iPhone y Android, modo silencio, pantalla bloqueada, cambio de pestaña, claro y oscuro, los seis fondos seguidos | Pablo prueba y registra los hallazgos aquí. Relacionado: «Investigar: iPhone en modo silencio» |
| `jardin-zen-beta` (2 tareas) | WebGL 2 con aceleración real y tacto en un celular; aceptación de la beta (Pablo probó en un celular real el 2026-11-02, sin modelo ni navegador) | Pablo informa dispositivo y navegador y acepta la beta |
| `personas-del-grupo` (7.3) | Unir en staging las dos personas duplicadas del caso real y registrar el resultado | Prueba de Pablo en staging, sin tocar producción |
| `forma-de-pago` (3.3) | Probar la forma de pago con Pablo en staging (ya está en producción desde 2026-10-31) | Confirmación de Pablo del recorrido |
| `pwa-instalable` (8.3) | La PWA en iPhone + Safari: «Compartir → Agregar a inicio», nombre e ícono, modo app, entrar con Google dentro de la app (anotar si termina en Safari o en la app), también habiendo entrado antes en Safari; modo avión en Jardín Zen y Remanso abiertos **dentro** de la app; volver al inicio desde una página de error. Lista completa en el `design.md` del change, «Verificación manual pendiente de Pablo» | Pablo se la pide a Lucio (pasada al backlog el 2026-11-22). Si el acceso con Google falla, sumar «Acceso con Google en la app instalada de iOS» como ítem propio |

---

## 🔴 Prioritario — en foco

### #9 ¡Pilas con esto! como puerta de entrada inteligente

**Prioridad**: Alta — toca el corazón del producto.

**Visión**: hoy "¡Pilas con esto!" muestra las tareas más urgentes (por vencer) y más quietas. El siguiente paso es convertirla en la **recomendación activa** que abre la app: cuando el usuario llega, el sistema ya sabe qué debería hacer primero. La lógica de fondo siempre es la misma: **terminar algo que está empezado antes de empezar algo nuevo**.

Ideas de evolución, en orden de qué falta:

1. ✅ **Pulso periódico en tarjetas WIP** — completado 2026-07-04. Ver `docs/STATUS.md`.
2. **Panel de entrada** — al abrir FUN TasKing!, en vez de arrancar directo en el tablero, mostrar brevemente "¿Por dónde empezamos hoy?" con la lista ¡Pilas con esto! como punto de partida, y un botón "Ver tablero" para continuar.
3. **Configuración de N** — permitir al dueño del tablero configurar cuántas tareas muestra cada lista (default 5, máximo 10).
4. **Notificación silenciosa** — si una tarea lleva más de X días sin moverse, mostrar un badge o ícono especial en la tarjeta directamente en el tablero (sin tener que abrir el panel).

**Por qué es clave**: FUN TasKing! se posiciona como una herramienta que no solo organiza tareas sino que empuja a terminarlas. "¡Pilas con esto!" es la manifestación más directa de esa filosofía: no acumular, no olvidar, cerrar el loop.

> ✅ Los 3 hallazgos 🔴 del análisis técnico 2026-07-07 que competían en prioridad con #9 (backup no operativo, revocación de acceso, purga de `rate_limit_log`) ya están resueltos — ver ✅ Completado arriba. Quedan los hallazgos 🟠/🟡/🟢 de la sección 🩺 más abajo, ninguno crítico.

---

## 🟠 Alta prioridad

- **Onboarding para usuarios nuevos**: primer login → tablero vacío sin guía. Opciones: estado vacío con instrucciones ("Creá tu primera tarjeta con N"), tarjetas de ejemplo precargadas, o mini-tour de tooltips.
- **Staging expone su SHA y `deploy:staging` verifica y prueba lo desplegado** — 🟡 esfuerzo medio. El 2026-10-23, al probar #65 y #66 en staging, el ambiente servía `main` y no las ramas (se descubrió comparando los archivos publicados contra cada rama). Nada confirma hoy qué código está desplegado. Idea: `deploy:staging` pasa el SHA corto como variable (`--var GIT_SHA`) y un endpoint o cabecera lo devuelve **solo en staging**, nunca en producción. Después del deploy, la suite `escenarios/` compara ese SHA con el `HEAD` local y se niega a seguir si difieren; recién ahí corre contra staging. Decisiones abiertas: dónde se expone, qué pasa si el SHA no coincide (cortar o avisar) y si `deploy:staging` corre la suite solo o con un comando aparte. Depende del estándar de pruebas por escenarios (suite `escenarios/`, usuario QA con cookie fabricada) y se explora cuando ese piloto esté en marcha.

## 🟡 Media prioridad

### Respaldo desde Cloudflare (al pasar las 20 personas usuarias)

- **Por qué:** el DPA de GitHub no cubre una cuenta personal gratuita, y el respaldo diario pasa la base completa, sin cifrar, por un servidor de GitHub. Pablo aceptó el riesgo mientras HomeSuite tenga 20 personas usuarias o menos (2026-12-04, [encargados](HOMESUITE_ENCARGADOS.md)).
- **Disparador:** más de 20 personas usuarias (cuentas en la consola, pestaña Suite).
- **Análisis del 2026-12-04:**
  - **Time Travel de D1** ya está activo y es gratis: vuelve la base a cualquier minuto de los últimos 7 días (30 en el plan pago). No reemplaza el respaldo: sólo sobrescribe la misma base y no incluye los adjuntos.
  - **Receta oficial:** un Workflow programado pide el export de D1 por la API, espera la URL firmada y guarda el archivo en R2 ([ejemplo de Cloudflare](https://developers.cloudflare.com/workflows/examples/backup-d1/)). Los adjuntos de Tareas se copian de bucket a bucket con los bindings. Funciona en el plan gratuito.
  - **Ensayo de restauración diario dentro de Cloudflare (opción A):** importar el export en una base D1 de prueba y comparar `PRAGMA integrity_check` y conteos por tabla. El trabajo pesado lo hace D1, así que probablemente entra en los 10 ms de CPU por paso del plan gratuito; lo dudoso son los hashes de los adjuntos, el límite de 50 subpedidos y las 100.000 escrituras diarias. Producción pesaba ~1 MB y staging 9,5 MB.
  - **Prueba propuesta antes del change:** Worker `homesuite-respaldo-prueba`, base `homesuite-ensayo-restauracion` y bucket `homesuite-respaldo-prueba`, sólo contra staging, con un token de API «D1: Edit» que carga Pablo; medir CPU por paso y borrar todo al terminar.
  - **Alternativa (B):** export y verificación liviana diarios en Cloudflare, y restauración completa una vez por mes en la máquina de Pablo.
- **Aceptación:** explorar con Pablo, prueba en staging, change con spec y pruebas; retirar el respaldo de GitHub y actualizar la política y el documento de encargados.

- **Estándar de pruebas por escenarios para toda la suite** (pedido por Pablo el 2026-11-09: que las pruebas «símil manuales» se proyecten a toda la suite; prioridad por confirmar). Estado verificado el 2026-11-09: el change `openspec/changes/estandar-pruebas-escenarios/` **nunca se implementó**: solo tiene `proposal.md` y `design.md` (2026-10-23, sin `tasks.md`), no existe `e2e/escenarios/`, ni el script de trazabilidad, ni ids de escenario en las pruebas, y las cinco capacidades del piloto (#65, #66, #67, #77, #78, de TasKing) no existen en `openspec/specs/`. Las 22 specs E2E de TasKing (`e2e/`) no se migraron. Lo que sí se usa: la política escrita de `docs/homesuite/VERIFICACION.md`, 21 specs con `#### Scenario`, y los E2E de la app (`apps/app/e2e/`), que cada change escribe con «pruebas primero». Lo que vale conservar del diseño: las **10 dimensiones** (D5, cada una resuelta como automatizada, no aplica o residual manual), las **7 reglas de redacción** (D8: se maneja como una persona, la API solo prepara datos, datos propios por prueba, se afirma lo visible, regresiones demostradas en rojo, emulación real de dispositivo, sin esperas fijas) y los **ids estables con trazabilidad** entre spec y prueba (D4). Lo que hay que rehacer para HomeSuite: el diseño asume TasKing (cookie `session` firmada, `allowed_emails`, `POST /api/boards`, «tablero por corrida»); la app usa sesión revocable en cada petición y la prueba local usa `DEV_LOCAL_MODE`, así que la entrada a staging (D2) y el aislamiento (D3, hoy «un grupo por corrida») hay que volver a decidirlos, y el piloto con los arreglos de TasKing ya vale poco: la PWA (`pwa-instalable`) es un candidato mejor, con spec de escenarios, pruebas primero y un residual manual real (iPhone). Se abre con `/opsx:explore` antes de proponer, una decisión por vez. Aceptación: decidir alcance, destino de las pruebas contra staging, ids y trazabilidad, y migración de las specs viejas; después, un change con tareas.
- **Vulnerabilidades de `npm audit`** (12: 2 moderadas, 10 altas; diagnóstico del 2026-11-02). Las 12 son de desarrollo (`vitest`, `wrangler`, `@cloudflare/vitest-pool-workers` y transitivas) y `npm audit --omit=dev` da 0: en producción solo van `hono` y `papaparse`, sin advisories. Siete se arreglan con `npm update vitest wrangler vite postcss nanoid source-map-js` en un PR de mantenimiento (parches dentro del rango, validar con la suite). `sharp`, `undici` y `zod` (y por herencia `miniflare` y `pool-workers`) quedan aceptadas y en vigilancia, porque `miniflare` fija esas versiones. **No usar `npm audit fix --force`**: baja `pool-workers` a 0.12.21 y puede romper las pruebas de Workers. Aceptación: PR de mantenimiento con las siete actualizadas y la suite en verde; revisar `npm view miniflare@latest dependencies` cada mes.
- **Cuentas Claras: lo que quedó fuera de «buscar categoría» y «forma de pago»** (Flori, 2026-10-29; sin decidir). El mismo campo de búsqueda de categoría en el filtro de la lista y en el cambio en bloque. Y, a decidir si hace falta: filtro por forma de pago en la lista, informes, formas propias por grupo (como las categorías) y asignar la forma de pago en bloque. Esfuerzo 🟡.
- **Performance: localizar latencia residual del backend** — 🟡 esfuerzo medio. Después de aplicar y comprobar el set de mejoras estructurales, instrumentar etapas si la latencia sigue alta: rate limiting, autenticación/revocación, preparación de usuario y handler. Distinguir ejecución SQL de espera Worker-D1. Preservar revocación inmediata. Evaluar junto con “Rate limiting más granular” y el hallazgo técnico de overhead D1.
- **Performance frontend en tableros grandes** — 🟡 esfuerzo por determinar. La primera mejora todavía llama a `render()` completo después de una mutación. Capturar tiempo de clic a actualización, tareas largas, tamaño de respuesta y costo de render con un tablero representativo antes de diseñar un render incremental.
- **Guardados con recursos relacionados** — 🟡 esfuerzo medio, condicionado por medición. Adjuntos, checklists y objetivos conservan varias escrituras y una relectura de la tarjeta afectada. Medir esos flujos por separado; agrupar operaciones o respuestas solo si aparecen como parte relevante de la latencia.
- **Backup a GitHub**: falta crear repo `tas-king-backups` + PAT + `wrangler secret put` (`GITHUB_BACKUP_TOKEN`, `GITHUB_BACKUP_REPO`). R2 ya funciona cada 8h — esto es la capa off-platform adicional.
- **Lead time y tasa de completitud personal** (#7 extendido): panel "📊 Tu desempeño" en el tablero personal — tiempo promedio para completar + % de tarjetas completadas, por usuario. Backend: `GET /api/me/metrics` o agregar a `/api/me`.
- **Rate limiting más granular**: hoy hay límite global por IP. Mejorar a límite por usuario autenticado + distinguir lectura vs escritura. Menos urgente que otras piezas de seguridad ya resueltas (CSP, adjuntos protegidos, JWT).
- **Mejores adjuntos** — 🟡 esfuerzo medio (3-4h), impacto bajo-medio:
  - *Drag & drop de archivos en el modal*: listener `dragover`/`drop` en `.attachments`, agrega a `draftAttachments`, feedback visual con clase `.dragover`.
  - *Pegar imágenes desde el portapapeles*: listener global `paste` dentro del modal, leer `e.clipboardData.items`, crear blobs y agregarlos a `draftAttachments`. Permitir pegar varias imágenes.
  - *Reordenar adjuntos (drag to reorder)*: requiere columna `position` en tabla `attachments`, drag handlers por adjunto, endpoint `PUT /api/attachments/reorder`.
- **Panel lateral de actividad del tablero**: el historial existe por tarjeta y en Admin — falta un feed lateral tipo "¿qué pasó hoy en el tablero?" sin ir al panel de administración (similar a Notion/Linear).
- **Notificaciones** (asignación de tarjeta, vencimiento próximo): badge en el tab del navegador, email, o Web Push. 🟡/🔴 esfuerzo. Ahora es la **prioridad 2** (arriba).
- **Cuentas Claras: envío de correo electrónico** (pedido por Pablo el 2026-10-27; desde el 2026-11-19 es parte de la **prioridad 3**, arriba). Hoy invitar crea un registro: la persona invitada lo ve solo si entra con Google con ese mismo email y abre `/invitations`; nadie recibe un aviso. El primer caso es el correo de la invitación; más adelante podrían sumarse otros avisos (aceptación, recordatorios). Esfuerzo 🔴. Necesita su propia exploración: proveedor (hay Cloudflare Email Service) y dominio remitente con SPF/DKIM, qué dice el correo sin revelar datos del grupo antes de aceptar (hoy la invitación solo muestra quién invita), estado de entrega y reintentos, límites de envío por titular y por email, qué pasa si el correo rebota, y cómo se prueba sin enviar correos reales (local y staging).
- **Cuentas Claras: borrar personas del grupo** (pedido por Pablo el 2026-10-27; prioridad por confirmar). Hoy no hay forma de quitar a nadie: una persona solo puede **unirse** con otra (sus movimientos pasan a la otra y deja de figurar) y la invitación pendiente se puede cancelar. Hay dos casos distintos y conviene decidirlos por separado: **quitar a un integrante** (con acceso: pierde el acceso al grupo, sus sesiones dejan de ver los saldos, el titular no puede quitarse a sí mismo y habría que ver «salir del grupo» por cuenta propia) y **borrar una persona que participa** (con o sin cuenta, que ya figura en movimientos y saldos). Preguntas abiertas: borrar de verdad o desactivar y ocultar (los movimientos viejos no pueden quedar sin nombre), qué pasa si tiene saldo distinto de cero o movimientos, si se puede volver a invitar, qué queda en la auditoría y en las revisiones, y cómo se habla de esto en el [glosario](homesuite/GLOSARIO.md) (integrante = tiene acceso; persona = participa). Esfuerzo 🟠.

## 🟢 Baja prioridad / ideas a futuro

- **Búsqueda avanzada full-text**: hoy busca solo por título. Extender a descripción, comentarios, etiquetas, responsable.
- **Vista calendario / ordenar por fecha**: alternativa al Kanban para ver tarjetas por fecha límite.
- **Vista lista**: tabla sortable con todas las tarjetas — útil cuando hay muchas en una columna.
- **Bulk actions**: seleccionar varias tarjetas → archivar/mover/etiquetar en lote.
- **Mover tarjetas entre tableros**: útil pero de mayor esfuerzo relativo.
- **Papelera (soft-delete)**: recuperar tarjetas borradas (distinto del archivo actual, que ya permite restaurar tarjetas archivadas — evaluar si esto ya cubre la necesidad antes de construir algo nuevo).
- **Rol "solo lectura"** en tableros compartidos.
- **TasKing como PWA instalable** + mejoras de mobile. Queda fuera del change `pwa-instalable` de HomeSuite App (decisión de Pablo, 2026-11-09): TasKing vive en otro Worker y origen; reconsiderar después de migrarlo a `/tareas`, donde heredaría la instalación de HomeSuite.
- **HomeSuite App: notificaciones push (PWA, opción 3)** (decidido dejarlo para después con Pablo, 2026-11-09; desde el 2026-11-19 se evalúa dentro de la **prioridad 2**, arriba). Requiere el service worker del change `pwa-instalable`. En iPhone solo funciona con la app instalada en la pantalla de inicio (iOS 16.4+; dato recordado, verificar con fuente al explorar). Se relaciona con «Notificaciones» y «Cuentas Claras: envío de correo electrónico» de este backlog. Necesita exploración propia: qué avisos valen la pena (invitaciones, recordatorios), permiso pedido en contexto y no al entrar, claves VAPID como secreto por entorno, tabla de suscripciones por dispositivo y su baja al revocar sesión o salir del grupo, qué datos viajan en la notificación sin revelar contenido del grupo, límites de envío y cómo probarlo sin mandar avisos reales. Esfuerzo 🔴.
- **Cuentas Claras sin conexión (PWA, opción 4)** (decidido dejarlo para después con Pablo, 2026-11-09; no recomendado por ahora). El change `pwa-instalable` no cachea nada autenticado. Guardar movimientos y saldos en el dispositivo choca con la revocación inmediata de acceso (ADR-015) y con datos financieros en un celular compartido o perdido; cargar movimientos sin conexión exige una política de conflictos que hoy no existe (ver «Consistencia» en `docs/homesuite/ARQUITECTURA.md`). Preguntas para explorar: solo lectura o también escritura, qué se borra al cerrar sesión o al perder acceso, cifrado local, cola de envíos pendientes con idempotencia y cómo se muestran. Esfuerzo 🔴.
- **Remanso sin conexión con el nivel de la cuenta (PWA, opción 2)** (planteado por Pablo el 2026-11-09 al probar en modo avión; por ahora solo se aclaró el aviso y se quitó el enlace de acceso, sin cambiar el nivel). Sin conexión Remanso abre `/sin-conexion/remanso` con el nivel sin cuenta y se lee como si la sesión se hubiera cerrado, aunque la cookie sigue. Idea: que la página recuerde en el dispositivo un solo dato («acá se entró con cuenta», sin nombre, correo ni token) y muestre el nivel completo. Es viable porque los sonidos son sintetizados y públicos (la restricción de nivel es de interfaz). A decidir: contradice el objetivo 4 de `pwa-instalable` (no guardar nada que dependa de la sesión), que habría que reescribir; el dato es por navegador y no por persona (en un teléfono compartido, quien abra sin conexión vería el nivel completo después de que otra persona cerró sesión), así que hay que fijar cuándo se borra (al abrir `/remanso` con conexión y sin sesión, al cerrar sesión); y los `.opus` de `remanso-sonidos-naturales` nunca estarán sin conexión (el audio no se guarda), así que sonaría el sintetizado. No acerca «Cuentas Claras sin conexión»: aquello exige guardar datos, cola de escritura, conflictos y revocación (ADR-015). Aceptación: decisión sobre el invariante y la regla de borrado; pruebas de que no se guarda nombre, correo ni token; E2E sin conexión con y sin el dato. Esfuerzo 🟢.
- **Cuentas Claras: categorías y subcategorías** (decidido 2026-10-26 con Pablo al unificar el lenguaje de «grupo»). Hoy «Casa» en «Casa - Otro» se llama «grupo de la categoría» (campo «Grupo», `group_name`, `group_key`, `category.group`) y choca con «grupo» como lugar compartido. Decisión: «Casa» es la categoría y «Otro» la subcategoría; el movimiento se asigna a una subcategoría. Esto reformula el modelo (`ledger_categories`, la pantalla de Categorías, filtros «Todo Casa», selectores con `optgroup`, recategorización, importación de Splitwise, pruebas) y necesita su propia exploración: qué nombre lleva lo que se asigna, cómo se muestra «Sin categoría», y qué pasa con las categorías sin subcategoría. Esfuerzo 🔴. Hasta entonces el código conserva `group` en las categorías como excepción conocida del [glosario](homesuite/GLOSARIO.md).
- **Cuentas Claras: más de un libro por grupo** (decidido 2026-10-26 con Pablo: el concepto se conserva, la capacidad queda para después). El grupo es quiénes están y quién es titular; el libro (`ledger`) es donde viven movimientos, categorías y saldos, y hoy hay uno solo por grupo (`expense_ledgers.group_id` es `UNIQUE`). Mientras haya uno, la UI habla de «grupo», «movimientos» y «saldos», y «libro» aparece cuando exista el segundo. Las rutas ya separan `/ledger/…` del grupo, así que no hay que reescribirlas. Para abrirlo hará falta decidir: cómo se crea un libro y cuál es el principal, si los saldos son por libro o del grupo, si las categorías y las personas se comparten entre libros, y cómo elige el libro la persona al entrar. Esfuerzo 🔴. Se abre como cambio propio: la base solo quita el `UNIQUE` y suma un nombre de libro.
- **Tips a medida basados en comportamiento** (explorado 2026-09-09, pensado junto con el tip diario de onboarding pero implementable por separado):
  - *Enfoque decidido*: mirada **sistémica** (el estado del flujo del tablero) mostrando además **cómo el comportamiento concreto de la persona contribuye a ese estado**. Ni acusación individual ("moviste 6 tarjetas y no terminaste ninguna") ni estadística abstracta que no le habla a nadie. Fundamento Lean: el problema es el proceso, no la persona; la persona necesita ver su aporte al flujo, no ser juzgada.
  - *Hallazgo técnico*: no requiere instrumentar nada nuevo. `audit_log` (migración 0005) ya registra `board_id | card_id | action | email | ts | details(JSON)` con 10 acciones (`card_created/moved/edited/archived/restored/deleted`, `column_created/renamed/moved/deleted`). Es un lector sobre un stream de eventos existente, no un feature de captura de datos.
  - *Riesgo principal*: molestar o sonar vigilante. Necesita control de frecuencia explícito y un grupo de UI propio, distinto del tip diario.

---

## 🩺 Hallazgos del análisis técnico (2026-07-07)

Resultado del análisis funcional y técnico completo (código, seguridad, operación, docs). La criticidad pondera **riesgo × impacto**, no esfuerzo — casi todos los fixes son chicos (esfuerzo: 🟢 chico · 🟡 medio · 🔴 grande). Al resolver un ítem: moverlo a ✅ Completado con fecha; el detalle técnico va en `docs/STATUS.md`.

### 🔴 Crítico

_Sin ítems pendientes — ver ✅ Completado._

### 🟠 Alto — bugs funcionales visibles

- **Docs de arranque desactualizadas** — 🟢 chico. `QUICK_START.md` (lectura obligatoria por sesión) congelado al 2026-06-30: menciona PRs "pendientes de merge" ya mergeados y deployados, y "69 unit + 22 E2E" (son 111+36). `STATUS.md`: la sección "Features NO Implementados" está llena de features implementadas, y dice "máx 20 etiquetas / paleta de 20 colores" cuando el código impone 10 y 10. **Impacto**: cada sesión (humana o IA) arranca con un mapa falso del proyecto.

### 🟡 Medio — endurecimiento y robustez

- **`style-src` con `'unsafe-inline'`** — 🟡 medio. Lo que quedó pendiente después de ADR-017: hay 148 atributos `style=` en el markup, y varios se generan con valores interpolados (anchos de barras de progreso, swatches de color). Los estáticos pasan a clases; los dinámicos hay que moverlos a CSSOM (`el.style.width = ...`), que el CSP sí permite. Hasta entonces `style-src` conserva `'unsafe-inline'`, declarado a propósito en `src/middleware/cors.js`. Ojo: `script-src` ya **no** lo tiene, así que el riesgo de XSS ejecutable está cerrado; esto es endurecimiento adicional.
- **Sin límites de longitud en inputs** — 🟢 chico. Título, detalles, comentarios e ítems de checklist no tienen máximo server-side (columnas y perfil sí). **Riesgo**: payloads de MB guardados en D1 por cualquier miembro.
- **Rate limit de descargas de adjuntos demasiado bajo** — 🟢 chico. `GET /uploads/:key` usa 50 req/5 min **por IP**: una oficina con NAT compartido y un tablero con muchas imágenes rompe la carga de previews. Nota: el límite se llama `uploadAttachment` pero aplica a las descargas; el POST de subida usa el límite genérico de API.
- **MIME de uploads confía en el `Content-Type` del cliente** — 🟡 medio. La whitelist mitiga (y SVG está excluido, bien); validar magic bytes sería el paso siguiente.
- **Backups en el mismo bucket R2 que los uploads** (prefijo `backups/`) — 🟢 chico. Hoy no son alcanzables vía `/uploads/:key` (requiere match en `attachments`), pero un bucket dedicado elimina la clase de riesgo de exponer el dump completo de la DB.
- **Cualquier miembro puede borrar comentarios y adjuntos ajenos** — 🟢 chico. No hay check de autoría. Puede ser decisión válida para equipos chicos — decidirlo a propósito y registrarlo en `docs/ADRs.md` (o restringir a autor + owner).
- **Overhead D1 por request** — 🟡 medio. Cada request API paga ~4-5 queries antes del handler (COUNT + INSERT del rate limit, SELECT+INSERT de `ensureUser`, `seedAdminIfNeeded`), multiplicado por el polling de 5s de cada usuario = el grueso del consumo D1. `ensureUser` podría correr solo en login/`/api/me`. (Relacionado con "Rate limiting más granular", ya listado en Media.)
- **Export CSV sin protección contra formula injection** de Excel — 🟢 chico. Celdas que empiezan con `=`, `+`, `-`, `@` se ejecutan como fórmula al abrir el CSV.
- **`readLedger` lee el libro completo en cada petición** — 🟡 medio. `apps/app/src/ledger.js` trae todos los movimientos sin `LIMIT`, los revalida y recalcula saldos en JS. Aceptable hoy; con un import grande de Splitwise será lo primero que se note. Evaluar saldos acumulados o lectura paginada.
- **Rate limit legacy fail-open y con 2 queries D1 por request** — 🟡 medio. `src/middleware/rateLimit.js` hace `INSERT` + `COUNT` y, si falla, deja pasar todo. La app nueva ya usa el binding nativo (`apps/app/src/rate-limit.js`); migrar la legacy lo resuelve junto con «Overhead D1 por request».
- **El backup arma el dump completo en un string** — 🟡 medio. `src/backup.js` hace `SELECT *` por tabla y concatena en memoria del Worker; el límite llegará con el crecimiento de la base. Escribir a R2 por partes.

### 🟢 Bajo — limpieza

- `deniedPage()` (`src/routes/auth.js`) interpola el email en HTML sin escapar — riesgo real bajísimo (viene verificado por Google), pero escapar cuesta una línea.
- `uid()` (`public/js/core/dom.js`) puede colisionar: timestamp en ms + 5 caracteres aleatorios, y `test/frontend-dom.test.js` (500 llamadas seguidas) falló una vez en la v2.3.1 (chance ~0,2 %). Usar `crypto.randomUUID()` o un contador.
- `Logger("debug")` nunca funciona: `this.levels[level] || 1` — `debug` vale 0 (falsy) y cae a `info`.
- `DONE_COLUMN` en `src/constants.js` es código muerto desde que las columnas son dinámicas.
- `checklists.js` monkey-patchea `c.req.param` para reusar `cardWithAccess` — frágil; refactor honesto: `cardWithAccessById(db, cardId, email)`.
- Timestamps mixtos: epoch ms en casi todo, `datetime('now')` (string) en `allowed_emails`.
- `ALLOWED_ORIGINS` no incluye la URL de staging (irrelevante mientras todo sea same-origin; anotado por si algún día hay frontend separado).
- ~10 ramas locales ya mergeadas sin borrar (`feature/deep-link`, `feature/proteger-adjuntos`, …).
- Dos migraciones `0007` en `apps/app/migrations/` (`0007_ledger_categories.sql` y `0007_shared_profiles.sql`). **No renombrar**: ya están aplicadas y D1 registra las migraciones por nombre. Solo cuidar que la próxima sea `0013`.
- SQL de 300–500 caracteres en una línea en `ledger.js`, `recategorize.js` y `people.js`: difícil de revisar. Partir en constantes con nombre al tocar cada archivo.

---

## 🗄️ Contexto histórico (decisiones ya resueltas, para no repreguntar)

- **Tiempo real vía WebSockets/Durable Objects**: evaluado y descartado por ahora — el polling cada 5s ya cubre el caso de uso de "ver cambios de otros sin recargar" con mucho menos esfuerzo/costo.
- **Epic "Workflow Analytics Engine" (ADR-013)**: era el foco de una sesión anterior a fines de completar KPIs de flujo de trabajo. Se completó como el punto #8 (¿Cómo vamos?) — la épica como tal ya no está "en curso", quedó absorbida en el backlog normal de #9 en adelante.
- **e) Múltiples tableros**: los miembros se agregan desde ⚙️ — no es un gap, ya existe.
- **c/d) Mobile IO y modal con checklists largos**: funcionan bien según feedback de Pablo, no requieren rediseño por ahora.
