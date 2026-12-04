# Cuentas Claras: particularidades de producto

Hereda la [base común](../homesuite/README.md) y usa la [plataforma](PLATAFORMA.md).
Su especificación funcional vive en el [MVP](../HOMESUITE_CUENTAS_CLARAS_MVP.md),
[exploración](../HOMESUITE_CUENTAS_CLARAS_EXPLORACION.md),
[journey](../HOMESUITE_CUENTAS_CLARAS_JOURNEY.md) y
[story map](../HOMESUITE_CUENTAS_CLARAS_STORY_MAP.md). Ver STATUS para distinguir
propuesta, implementación en rama, integración y despliegue.

La landing pública se abre desde la portada de HomeSuite; en staging enlaza a
`/cuentas-claras` de la app. Allí se inicia sesión con Google o se ve el aviso
«Muy pronto». La edición del perfil global usa la [capacidad común de la
plataforma](../HOMESUITE_PROFILE_API.md), accesible desde el avatar/nombre y el
menú general; el apodo sigue siendo contextual a cada grupo.

## Dirección de producto (2026-10-26)

La [visión de identidad](../HOMESUITE_IDENTIDAD_Y_VISION.md) (§9.4) amplía Cuentas
Claras al control financiero cotidiano de un hogar unipersonal y compartido; repartos
y saldos son capacidades opcionales, no la definición del producto. Es una decisión de
visión: el MVP vigente sigue siendo el de las fuentes funcionales y no existe aún un
modo individual, informes ni presupuestos. El alcance individual (registro sin grupo,
estructura mínima, privacidad, paso a compartido) está por explorar; no decidirlo ni
reflejarlo en landing o app antes de esa exploración.

## Invariantes y riesgos propios

Los contratos funcionales gobiernan signos, precisión y redondeo de importes,
repartos y saldos por moneda. No sumar monedas diferentes ni usar coma flotante
binaria para persistir importes exactos. Participante contable e identidad con
acceso son conceptos diferentes: no dar permisos por aparecer en un reparto.

Gastos, ingresos y transferencias conservan historia auditable. Correcciones y
anulaciones siguen el contrato de inmutabilidad del libro; no reescribir historia
sin una decisión funcional explícita. Persistir una operación y sus efectos como
unidad atómica; reintentos e importación necesitan idempotencia comprobable.

Unir dos personas del grupo (decisión de Pablo, 2026-10-26: la persona destinataria
se elige en el momento de confirmar y todos los movimientos pasan a ella) no
reescribe la historia: cada movimiento recibe una revisión nueva marcada como unión,
la persona unida se conserva como registro y el saldo total del grupo no cambia. El
reparto por método de un movimiento afectado se reabre con importes exactos. Una
transferencia entre las dos personas se anula (quedaría de una persona a sí misma).
Cambio: `openspec/changes/archive/2026-11-03-personas-del-grupo`.

## Grupos: identidad, administración y último grupo

Decisiones de Pablo (2026-10-26), cambio `openspec/changes/archive/2026-11-03-grupos-con-identidad`:

- **Una palabra por concepto.** «Grupo» (`group`) es el lugar compartido, en la
  interfaz, las URLs (`/groups`), la API, el código y la base. «Libro» (`ledger`) se
  conserva como concepto técnico de lo que Cuentas Claras guarda dentro de un grupo,
  pero no se muestra mientras haya uno solo por grupo. Ver el
  [glosario](../homesuite/GLOSARIO.md); una prueba falla si reaparece el término
  anterior. Más de un libro por grupo queda en el backlog.
- **Identidad del grupo:** nombre, descripción (hasta 500 caracteres, texto plano),
  emoji y color, con las reglas del avatar personal. En la lista de grupos la
  descripción se muestra como extracto de 150 caracteres.
- **Administrar grupo** (solo la persona titular, `/groups/:id/settings`): identidad
  arriba, luego un enlace a Personas, y archivar al final. Se llega por la ruedita
  junto al nombre del grupo y por el menú. Agregar personas e invitar se hacen en la
  pantalla de Personas (decisión de Pablo, 2026-10-27), donde también se ven,
  renombran y unen.
- **Cambiar de grupo sin selector:** el nombre del grupo con su avatar en el
  encabezado lleva a `/groups` y el menú ofrece «Mis grupos».
- **Último grupo:** se recuerda en una cookie del navegador (`last_group`, solo el
  identificador), no en la base. `/cuentas-claras` abre ese grupo si la persona sigue
  siendo integrante; si no, el único grupo que tenga o la lista. El servidor no
  distingue entre un grupo inexistente y uno ajeno.

Decisiones de pantalla (Pablo, 2026-10-26, tras probar la importación real en staging): el
saldo grande se achica por tramos según el largo del monto (`amountFit`, clases `fit-1…4` con
unidades de contenedor) para que una cifra enorme nunca se salga del recuadro; el cambio de
categoría de varios movimientos es un panel plegado que nace cerrado, porque es una
herramienta ocasional y no el protagonista de la lista.

Pedidos de Flori (2026-10-29; en producción desde 2026-10-31): la categoría se elige en un solo campo que filtra mientras se escribe, con un (?) que
muestra las categorías disponibles y el `<select>` como alternativa sin JavaScript; y cada gasto o ingreso puede llevar una **forma de pago**
opcional de una lista fija (`apps/app/src/payment-methods.js`: Efectivo, Débito, Crédito, Transferencia, Billetera virtual). Las transferencias
entre personas no la llevan. Cambiar la lista exige una migración y actualizar el glosario.

Verificar conservación de saldos por moneda, reparto exacto, signos, límites,
redondeo, reversión/corrección, duplicados, concurrencia y aislamiento entre grupos.
La importación necesita previsualización, decisiones explícitas, conciliación y
trazabilidad de filas rechazadas; un resultado parcial no debe parecer importación
completa. La exportación permite reconstruir la historia según su formato declarado.

Estas exigencias provienen de la naturaleza financiera del producto; no son
excepciones que relajen la base común. Las condiciones de recuperación y ciclo de
vida pendientes impiden afirmar preparación productiva sólo porque el demo funcione.
Los escenarios concretos se detallan en las specs; no duplicarlos aquí.

## Fuentes visuales

[Diseño](../diseno/cuentas-claras/README.md) y `visual/` son artefactos de diseño.
Su versión y estado por pantalla no acreditan implementación ni aceptación. Al
aplicar diseño preservar contratos POST, CSRF, rutas, permisos y estados; verificar
los cambios de estructura con las suites de plataforma y producto de la rama.

## Exportación

Formato, contenido por rol, comentarios, privacidad y recálculo de saldos en el [contrato de exportación](../HOMESUITE_CUENTAS_CLARAS_EXPORTACION.md). El change `exportacion-completa-del-grupo` reúne JSON completo/CSV legible y datos propios de plataforma; no es un respaldo operativo ni una restauración desde la interfaz. La descarga propia no abarca contenido TasKing: se exporta desde Tareas con permisos por tablero. Evidencia y límites de verificación se registran en STATUS; no inferir publicación de este contrato.
