# Operación de HomeSuite

Parte de la [base común](README.md). Los comandos y recursos concretos están en
las fichas y runbooks de producto. No ejecutar operaciones remotas al actualizar
esta documentación.

## Entornos y secretos

Local, test, staging y producción tienen datos y recursos separados. Staging usa
identidad OAuth y secretos propios de su entorno. No copiar datos privados de
producción para probar; preferir fixtures sintéticos. Antes de actuar confirmar
Worker, configuración, bindings, base y entorno explícitos.

Cargar secretos por el mecanismo seguro del entorno o un gestor autorizado. Nunca
pedir pegarlos en la conversación, versionarlos o imprimirlos en diagnósticos.
Al solicitar más de una credencial, separar cada paso e indicar proveedor de
origen, finalidad, destino y nombre exacto: un secreto OAuth no es un token de
infraestructura. Comprobar únicamente los nombres configurados en cada destino.
Revisar diff y archivos preparados; una comprobación por nombre no es un escáner
de secretos. Si se expone uno, revocarlo/rotarlo y tratar el incidente, además de
retirarlo del código. No asumir que borrarlo del último commit elimina la exposición.

### Secretos de la consola y de la estadística de uso

La app de HomeSuite usa dos secretos propios de cada ambiente (staging y
producción), que se cargan con `wrangler secret put <NOMBRE> --env <ambiente>
--config apps/app/wrangler.jsonc` y nunca van a `wrangler.jsonc`:

- `HOMESUITE_OWNER_USER_IDS`: identificadores internos de `users` (no correos),
  separados por coma, de quienes son dueños de la suite y ven toda la consola.
  Para compartir la administración completa se agrega otro identificador y se
  vuelve a cargar. Sin el secreto nadie es dueño y la consola responde 404.
- `USAGE_MARKER_SECRET`: clave HMAC (32 caracteres o más, aleatoria) de las
  marcas que evitan contar dos veces a una persona en un período. Rotarla sólo
  el 1 de enero: si cambia a mitad de un período, quien vuelva en ese período
  cuenta doble una vez. Sin el secreto no se mide el uso por herramienta y el log
  registra `usage_secret_missing`; la app sigue funcionando.

En local y en E2E los scripts de `package.json` pasan valores ficticios con
`--var`; `npm run dev:consola` levanta la consola con tres cuentas sembradas
(`apps/app/seed/consola-local.sql`).

## Publicación reproducible

1. Identificar unidad desplegable, rama, SHA y checks requeridos. Trabajar con árbol
   limpio para publicar; comprobar que incluye los archivos revisados.
   `scripts/wrangler-deploy.mjs` lo hace cumplir en producción: no publica si el
   commit no está en `origin/main` o hay cambios sin commitear. La excepción
   (`HOMESUITE_DEPLOY_ALLOW_UNMERGED=1`) requiere la orden explícita de Pablo para
   esa publicación. Staging no se restringe, porque el paso 2 permite validar una
   rama antes de integrarla.
2. Validar el cambio en staging cuando lo requiera su riesgo. Staging compartido
   tiene un solo SHA activo: coordinar su uso ([sesiones en
   paralelo](METODO.md#sesiones-en-paralelo)) y comprobar la versión servida antes
   de solicitar una prueba. El siguiente deploy invalida esa referencia.
3. Integrar por revisión y validar el SHA final de `main`. Si cambia el código,
   configuración o migraciones validadas, repetir comprobaciones afectadas.
4. Desplegar la integración final a staging y registrar SHA/versión, pruebas y
   límites. No reutilizar una aprobación de otro artefacto. Si se publicaron la app
   y el sitio, correr `npm run verify:coherence:staging`: comprueba que cuenten lo
   mismo (herramientas, estados y enlaces que responden).
5. Publicar en producción sólo con aprobación explícita de Pablo aplicable a esa
   publicación; no inferirla de “probar staging”. Preparar primero un resultado
   revisable. Una autorización previa explícita conserva su alcance. La app y el sitio
   se publican por separado: **primero la app y después el sitio** (la portada enlaza a la
   app), y luego se corre `npm run verify:coherence:production`.
6. Registrar en STATUS la unidad publicada, el entorno, el SHA de git de `main`, el
   ID de versión, las migraciones y el resultado del smoke posterior. Comprobar el recorrido afectado, errores y configuración servida.
   El smoke de una app con cuentas incluye **entrar y salir con una cuenta real** del
   ambiente publicado (un formulario sin su token sólo falla al enviarlo) y, tras
   publicar app y sitio, `npm run verify:coherence:<ambiente>`, que en producción
   además falla si algún enlace visible apunta a staging.
   Los scripts de publicación ponen el SHA en el mensaje de versión
   (`scripts/wrangler-deploy.mjs`); el SHA publicado se lee con
   `npx wrangler deployments list` (con el `--config`/`--env` de la unidad).

Sitio público y app se publican independientemente. Un cambio sólo documental no
requiere despliegue. Los scripts deben hacer cumplir lo automatizable; los controles
manuales y brechas se declaran en la [matriz](README.md#cumplimiento-conocido-al-adoptar-la-base).

## Migraciones y recuperación

Para cambios aditivos compatibles: verificar → respaldar cuando haya datos que
preservar → migrar → desplegar → smoke. Si falla migración, cortar antes del Worker.
Ensayar actualización desde el esquema anterior con datos; probar sólo una base
vacía no demuestra compatibilidad.

Para cambios incompatibles, planificar expansión, transición y retiro en releases
separados. No recomendar invertir ciegamente el orden. Definir qué código puede
convivir con cada esquema y el punto seguro de rollback.

Excepción vigente mientras HomeSuite App no tenga datos reales (decisión de Pablo,
2026-10-26): las migraciones del esquema inicial pueden reescribirse en lugar de
agregar una de renombre, siempre que la base de staging se recree desde cero con
backup previo y confirmación explícita. Deja de valer en cuanto exista un primer
dato real que preservar: desde ese momento cada cambio de esquema es una migración
nueva. Una base local persistida (`.wrangler/homesuite-app-e2e`) conserva los
nombres de migraciones ya aplicadas, así que tras reescribirlas se recrea esa base
descartable, y sólo esa.

Antes de operar con datos irreemplazables, cada unidad debe tener responsable,
frecuencia y retención de backups, objetivos de pérdida tolerable (RPO) y tiempo
de recuperación (RTO), acceso seguro y restauración ensayada. Verificar en un
entorno aislado datos, relaciones, índices, triggers y archivos; registrar fecha,
resultado y diferencias. Un archivo generado no certifica recuperación.

Ante incidente: limitar daño, identificar versión y evidencia, preservar respaldo,
preparar revert/hotfix revisable y verificarlo. Revertir código no revierte datos;
no borrar columnas o triggers aditivos automáticamente. Restaurar datos es una
operación distinta, con destino confirmado y autorización para su impacto.

No usar `rm -rf .wrangler` ni resetear bases como limpieza de caché. Diagnosticar
el proceso, configuración y almacenamiento afectados antes de cambiar estado.
El reset específico de una base descartable no habilita borrar otras.

## Vigilancia y avisos

Los avisos mínimos de producción (respaldo fallido, `/healthz` caído, respaldo desactualizado),
la revisión semanal de las señales que no alertan y las notificaciones de Cloudflare están en
[Vigilancia de HomeSuite](../HOMESUITE_VIGILANCIA.md), con qué se vigila, quién se entera, qué
hacer ante cada aviso y los límites conocidos. Son issues de GitHub; el repositorio es público, así
que no llevan registros, emails ni nombres de grupos. Estado de implementación y de aceptación:
[STATUS](../STATUS.md).

## Registro de operación

STATUS conserva publicaciones y verificaciones fechadas; el estado de integración
se mira en GitHub y en git ([qué va en STATUS](METODO.md#qué-va-en-status)). Las novedades
públicas describen cambios relevantes para usuarios y mantienen versión consistente
con manifiestos y UI cuando corresponda. El handoff enlaza fuentes y pendientes,
sin redefinir reglas ni prometer pruebas no realizadas.

Cada incidente produce causa o hipótesis identificada, alcance, corrección,
regresión o control, evidencia y seguimiento. Actualizar el [registro de aprendizajes](APRENDIZAJES.md)
si el criterio se aplica a más de un producto.
