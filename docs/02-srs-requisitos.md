# 02 · Especificación de requisitos (SRS)

Cada requisito tiene un ID estable. Los commits, PRs e historias lo citan (`RF-TX-01`).

**Prioridad (MoSCoW):** **M** = debe tener · **S** = debería · **C** = podría · **W** = no por ahora.
**Fase:** la fase del [roadmap](11-roadmap.md) en que se construye.

---

## 1. Requisitos funcionales

### 1.1 Cuenta y autenticación (`AUTH`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-AUTH-01 | El usuario se registra con **correo, nombre de usuario y contraseña** (requiere internet). | M | 1 |
| RF-AUTH-02 | El nombre de usuario es **único**, de 3 a 20 caracteres `[a-z0-9._]`, sin distinguir mayúsculas. La app indica en vivo si está disponible. | M | 1 |
| RF-AUTH-03 | La contraseña tiene mínimo 8 caracteres, con al menos una letra y un número. | M | 1 |
| RF-AUTH-04 | El usuario inicia sesión con **correo o nombre de usuario** y contraseña. | M | 1 |
| RF-AUTH-05 | El usuario recupera la contraseña con un enlace enviado al correo. | M | 1 |
| RF-AUTH-06 | Tras el primer inicio de sesión, la sesión se mantiene: la app **no vuelve a pedir la contraseña**, solo el desbloqueo del dispositivo. | M | 1 |
| RF-AUTH-07 | La misma cuenta se puede usar en **varios dispositivos**; los datos se unen mediante la sincronización. | M | 2 |
| RF-AUTH-08 | Al cerrar sesión, si hay cambios sin sincronizar, la app avisa y ofrece sincronizar primero. Después borra los datos locales. | M | 2 |
| RF-AUTH-09 | El usuario puede **eliminar su cuenta** y todos sus datos (requiere internet y confirmación escribiendo su usuario). | S | 6 |
| RF-AUTH-10 | El usuario puede **exportar** sus movimientos a CSV (funciona sin internet). | S | 6 |

### 1.2 Bloqueo y privacidad (`LOCK`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-LOCK-01 | Al abrir la app se pide **huella, rostro o PIN/patrón del sistema**. | M | 1 |
| RF-LOCK-02 | Si el dispositivo **no tiene** ningún bloqueo configurado, la app muestra una pantalla que recomienda configurarlo, con botón para abrir los ajustes del sistema y la opción "Seguir sin bloqueo (no recomendado)". | M | 1 |
| RF-LOCK-03 | Tiempo de rebloqueo configurable: **inmediato, 30 s, 1 min, 5 min** (por defecto 1 min). | M | 1 |
| RF-LOCK-04 | Cuando la app pasa a segundo plano, se oculta el contenido en el selector de apps. | S | 4 |
| RF-LOCK-05 | El desbloqueo funciona **sin internet**. | M | 1 |
| RF-LOCK-06 | **Modo bolsillo:** desde un acceso directo, widget o notificación se puede registrar un movimiento **sin desbloquear**. En ese modo no se ve ningún saldo, lista ni reporte; al guardar, la app vuelve a quedar bloqueada. Se puede desactivar en Ajustes. | S | 4 |

### 1.3 Bolsillos (`POCKET`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-POCKET-01 | El usuario crea, edita, archiva y reordena bolsillos (nombre, tipo: efectivo/banco/billetera digital/otro, ícono, color). | M | 1 |
| RF-POCKET-02 | Al crear la cuenta existe un bolsillo **"Efectivo"** por defecto. | M | 1 |
| RF-POCKET-03 | Cada bolsillo puede tener un **saldo inicial** opcional, que se puede poner o cambiar después. | M | 1 |
| RF-POCKET-04 | El saldo de un bolsillo = saldo inicial + ingresos − gastos ± transferencias − aportes a metas + retiros de metas. Siempre **calculado**. | M | 1 |
| RF-POCKET-05 | El usuario **transfiere** dinero entre bolsillos (no cuenta como ingreso ni gasto en los reportes). | M | 1 |
| RF-POCKET-06 | Cada bolsillo tiene la opción "Incluir en el saldo total" (por defecto sí). | C | 5 |
| RF-POCKET-07 | No se puede archivar un bolsillo con saldo distinto de cero sin confirmación. | S | 1 |
| RF-POCKET-08 | El usuario **elimina** un bolsillo solo si nunca se usó (sin saldo inicial, movimientos ni recurrentes), con confirmación. Si se usó, la app ofrece **archivarlo** para no cambiar los saldos pasados. | S | 1 |

### 1.4 Categorías (`CAT`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-CAT-01 | Las categorías son **de ingreso o de gasto**, con nombre, ícono y color elegidos por el usuario. | M | 1 |
| RF-CAT-02 | En el onboarding se proponen categorías iniciales que el usuario puede quitar o editar (ver lista en [09-pantallas](09-pantallas-y-flujos.md)). | M | 1 |
| RF-CAT-03 | El usuario crea, edita, archiva y reordena categorías. Archivar no borra los movimientos. | M | 1 |
| RF-CAT-04 | Nombre único por tipo (ingreso/gasto) para el mismo usuario. | M | 1 |
| RF-CAT-05 | Siempre existen **"Otros"** (gasto) y **"Otros ingresos"**, aunque se desmarquen en el onboarding. Se pueden renombrar como cualquier categoría. | M | 1 |

### 1.5 Movimientos (`TX`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-TX-01 | El usuario registra un **gasto** o **ingreso** con: monto (obligatorio), categoría, bolsillo, fecha y hora (por defecto ahora) y descripción opcional (máx. 140 caracteres). | M | 1 |
| RF-TX-02 | El registro **se guarda localmente al instante**, sin depender de internet. | M | 1 |
| RF-TX-03 | El teclado precarga la **última categoría y bolsillo usados** y muestra las 6 categorías más usadas como chips. | M | 1 |
| RF-TX-04 | El monto se escribe con teclado numérico propio, con separador de miles en vivo (`$ 12.500`) y atajos `+000`. Máximo $ 999.999.999.999. Ese teclado se usa en **todos** los campos de monto (registro, presupuestos, metas, recurrentes, saldo inicial): el del sistema no se abre para montos. | M | 1 |
| RF-TX-05 | El usuario **edita** cualquier campo de un movimiento. | M | 1 |
| RF-TX-06 | El usuario **borra** un movimiento y puede **deshacer** durante 5 s. | M | 1 |
| RF-TX-07 | Lista de movimientos agrupada por día con total diario, búsqueda por descripción y filtros por tipo, categoría, bolsillo y rango de fechas. | M | 1 |
| RF-TX-08 | Cada movimiento muestra un indicador discreto si aún **no se ha sincronizado**. | S | 2 |
| RF-TX-09 | Toda fecha se elige con **atajos** (Hoy, Ayer, Esta semana, Este mes, según el caso) **y un mini calendario**, con el mismo componente en toda la app. | M | 1 |

### 1.6 Sincronización (`SYNC`) — detalle en [06-sincronizacion](06-sincronizacion.md)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-SYNC-01 | Los cambios locales quedan **pendientes** y se envían al servidor cuando hay internet. | M | 2 |
| RF-SYNC-02 | La sincronización se dispara al recuperar conexión, al abrir la app, al volver del segundo plano, cada 5 min con la app abierta y al deslizar hacia abajo para actualizar. | M | 2 |
| RF-SYNC-03 | Los cambios hechos en otro dispositivo llegan a este en la siguiente sincronización. | M | 2 |
| RF-SYNC-04 | Si un mismo registro se editó en dos dispositivos, **gana la edición más reciente** (por campo `updated_at`). | M | 2 |
| RF-SYNC-05 | En Ajustes se ve el estado: última sincronización, cambios pendientes y errores, con botón "Sincronizar ahora". | M | 2 |
| RF-SYNC-06 | Un fallo de red nunca bloquea la app ni muestra errores intrusivos; se reintenta con espera exponencial. | M | 2 |

### 1.7 Reportes (`REP`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-REP-01 | Reportes por periodo: **día, semana (lunes a domingo) y mes**, navegables hacia atrás y adelante. | M | 3 |
| RF-REP-02 | Cada reporte muestra: total de ingresos, total de gastos, balance neto, **promedio diario** de ingresos y de gastos, número de movimientos y gasto promedio por movimiento. | M | 3 |
| RF-REP-03 | Gráfica de barras de ingresos vs gastos por subperiodo (horas en el día, días en la semana y el mes). | M | 3 |
| RF-REP-04 | Gráfica de dona de gastos por categoría, con porcentaje; tocar una categoría filtra la lista. | M | 3 |
| RF-REP-05 | **Comparación con el periodo anterior**: "Gastaste 12 % más que la semana pasada". | S | 3 |
| RF-REP-06 | Filtro de reporte por bolsillo. | S | 3 |
| RF-REP-07 | Los reportes se calculan **localmente** y funcionan sin internet. | M | 3 |
| RF-REP-08 | Rango personalizado de fechas. | C | 7 |

### 1.8 Metas de ahorro (`GOAL`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-GOAL-01 | El usuario crea una meta con nombre, **monto objetivo**, propósito opcional ("Para el viaje a Cartagena"), ícono/color y **fecha límite opcional**. | M | 3 |
| RF-GOAL-02 | **Aportar** a una meta descuenta el monto del bolsillo elegido (como en Nequi). **Retirar** lo devuelve a un bolsillo. | M | 3 |
| RF-GOAL-03 | Con fecha límite, la app calcula cuánto ahorrar **por día, por semana y por mes** para llegar a tiempo (fórmula en [05-modelo-de-datos](05-modelo-de-datos.md#cálculos-derivados)). El plan se recalcula con cada aporte. | M | 3 |
| RF-GOAL-04 | Sin fecha límite, la app muestra escenarios: "Si ahorras $ 5.000 al día, llegas el 3 de marzo". | S | 3 |
| RF-GOAL-05 | Al vencer la fecha sin cumplir la meta: la meta pasa a estado **vencida**, se notifica al usuario y se le ofrece **extender el plazo** (se recalcula el plan) o **ajustar el monto**. | M | 3 |
| RF-GOAL-06 | Al completar la meta se muestra una celebración y la meta pasa a **cumplida**. El usuario decide si retira el dinero. | S | 3 |
| RF-GOAL-07 | Al archivar o borrar una meta con dinero, la app obliga a retirarlo a un bolsillo primero. | M | 3 |
| RF-GOAL-08 | Un aporte nunca supera **lo que tiene el bolsillo** ("En Nequi solo hay $ 8.000") ni **lo que le falta a la meta** ("A Tenis solo le faltan $ 5.000"); una meta cumplida no recibe más. El redondeo se ajusta solo a esos dos topes. | M | 3 |

### 1.9 Rapidez (`FAST`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-FAST-01 | **Atajos favoritos**: plantillas (nombre, tipo, monto, categoría, bolsillo) que registran el movimiento con **un toque**. En el registro rápido solo se muestran los del tipo elegido (en Ingreso no salen los de gasto). Un favorito de gasto hace lo mismo que cualquier gasto: aviso de presupuesto y redondeo. | S | 4 |
| RF-FAST-02 | **Acciones rápidas** al mantener presionado el ícono: "Nuevo gasto", "Nuevo ingreso", "Registrar por voz" y el primer favorito (los launchers muestran unas 4). | S | 4 |
| RF-FAST-03 | **Widget de Android**: arriba gasto, ingreso y el primer favorito; abajo una barra larga "🎤 Registrar por voz" (sin mostrar saldos si el modo bolsillo está activo). | C | 4 |
| RF-FAST-04 | Botón central **+** siempre visible en la barra de pestañas que abre el registro rápido. | M | 1 |
| RF-FAST-05 | Vibración (háptica) al guardar y opción de **deshacer** en el aviso de confirmación. | S | 1 |
| RF-FAST-06 | **Registro por voz** desde el botón 🎤 del widget, la acción rápida "Registrar por voz" o un enlace `numis://bolsillo/voz?texto=…` (atajo de Siri): "gasté 5 mil en empanadas" → monto, categoría y descripción. Entiende expresiones colombianas ("5 mil", "una luca", "20 lucas", "un palo"). Si entendió monto y categoría **guarda de una** y muestra "Listo" con **Deshacer**; si falta algo, pide solo eso. | C | 8 |

### 1.10 Inteligencia financiera (`SMART`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-SMART-01 | **Presupuesto por categoría** (semanal o mensual) con barra de progreso y aviso al 80 % y al 100 %. | S | 5 |
| RF-SMART-02 | **Detector de gastos hormiga**: suma los gastos menores a un umbral (por defecto $ 10.000, configurable) y muestra el resumen semanal con proyección anual. | S | 5 |
| RF-SMART-03 | **"Disponible hoy"**: cuánto se puede gastar hoy sin afectar presupuestos ni metas (fórmula en [05-modelo-de-datos](05-modelo-de-datos.md#cálculos-derivados)). | S | 5 |
| RF-SMART-04 | **Redondeo a la meta**: tras un gasto, propone enviar la diferencia al siguiente múltiplo (500 / 1.000 / 5.000) a una meta elegida. Modos: preguntar, automático o apagado. | C | 5 |
| RF-SMART-05 | **Movimientos recurrentes** (diario, semanal, quincenal, mensual) que se generan solos en su fecha, aunque la app esté sin internet; sin duplicarse entre dispositivos. | S | 5 |
| RF-SMART-06 | Los recurrentes pueden ser automáticos o "por confirmar" (aparecen como pendientes y el usuario los aprueba). | C | 5 |

### 1.11 Notificaciones (`NOTIF`) — todas locales
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-NOTIF-01 | Recordatorio diario a la hora elegida: "¿Ya anotaste lo de hoy?" (no aparece si ya registró algo hoy). | S | 4 |
| RF-NOTIF-02 | Aviso de presupuesto al 80 % y 100 %. | S | 5 |
| RF-NOTIF-03 | Aviso de meta próxima a vencer (7 días antes), vencida y cumplida. | S | 3 |
| RF-NOTIF-04 | Resumen semanal de gastos hormiga (domingo, 7 p. m.). | C | 5 |
| RF-NOTIF-05 | **Rachas**: días seguidos registrando; se muestran en Inicio. | C | 4 |
| RF-NOTIF-06 | Cada tipo de notificación se activa o desactiva por separado. | M | 4 |

### 1.12 Ajustes (`SET`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-SET-01 | Tema **claro, oscuro o del sistema**. | M | 1 |
| RF-SET-02 | Perfil: nombre visible, usuario, correo (solo lectura), foto/avatar (iniciales por defecto). | M | 1 |
| RF-SET-03 | Cambiar contraseña (requiere internet). | S | 6 |
| RF-SET-04 | Seguridad: tiempo de rebloqueo, modo bolsillo y **ocultar montos**. El ojo de Inicio y el interruptor de Ajustes son el mismo ajuste, guardado en el celular: oculto, **ningún** monto se ve en ninguna pantalla (mostrar `$ ••••`). | M | 4 |

### 1.13 Web (`WEB`)
| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-WEB-01 | Inicio de sesión con la misma cuenta. | M | 7 |
| RF-WEB-02 | Panel con saldos, reportes (mismos cálculos que la app) y metas. | M | 7 |
| RF-WEB-03 | Gestión de categorías, bolsillos y metas; lista y edición de movimientos. | S | 7 |
| RF-WEB-04 | Exportar CSV. | S | 7 |

### 1.14 Mejoras de la presentación (Fase 9)
Pedidas en la presentación del proyecto (dic 2026).

| ID | Requisito | Prio | Fase |
|---|---|---|---|
| RF-ASK-01 | **Asistente "Pregúntale a Numis" sin IA**: el usuario escribe o toca una pregunta ("¿cuánto gasté en comida este mes?", "¿cómo voy con mis metas?") y la app responde con los mismos cálculos de los reportes. **Gratis y sin internet**: no usa ningún modelo de lenguaje ni envía la pregunta a ningún servidor. | S | 9 |
| RF-ASK-02 | Entiende: gastos e ingresos de un periodo (hoy, ayer, esta semana, la semana pasada, este mes, el mes pasado), gastos de una categoría, saldo total y de un bolsillo, metas, presupuestos, disponible hoy, gastos hormiga, el gasto más grande y la comparación con el periodo anterior. Si no entiende, dice qué puede responder y muestra sugerencias. Respeta "ocultar montos". | S | 9 |
| RF-MAIL-01 | **Avisos por correo** al correo de la cuenta, además de las notificaciones del celular: cuando se registra un **ingreso**, y cuando se registra un **cobro o pago de un recurrente**. | S | 9 |
| RF-MAIL-02 | **Recordatorio por correo** el día antes de un cobro o pago recurrente ("Mañana se paga Netflix: $ 26.900"). Se envía una vez al día desde el servidor. | S | 9 |
| RF-MAIL-03 | Los correos se activan o desactivan en Ajustes › Notificaciones (activados por defecto). Nunca se envía el mismo aviso dos veces, ni avisos de movimientos de más de 2 días (al iniciar sesión en otro celular). | S | 9 |
| RF-BANK-01 | Al crear un bolsillo de tipo **banco**, la app ofrece **conectarlo** (simulado): pide banco, tipo de cuenta, número de cuenta y titular. Numis **nunca** pide la clave del banco y solo guarda los **últimos 4 dígitos**. | S | 9 |
| RF-BANK-02 | Para confirmar, el servidor envía al correo de la cuenta un **código de 6 dígitos** que vence en 10 minutos (máximo 5 intentos). Con el código correcto el bolsillo queda "Conectado · Bancolombia •••• 1234". | S | 9 |
| RF-BANK-03 | La pantalla y el correo dicen claramente que la conexión es **simulada**: no se leen movimientos del banco. Requiere internet; si no hay, el bolsillo se crea igual y se puede conectar después. | S | 9 |
| RF-QR-01 | **Entrar a la web con el celular, como WhatsApp Web:** la web muestra un QR (y un código de 6 dígitos) que vence en 3 minutos. En el celular, Ajustes › **Vincular dispositivo** abre la cámara y lo lee; también sirve la cámara del propio celular (`numis://vincular`) o escribir el código. | S | 10 |
| RF-QR-02 | Antes de abrir la sesión, el celular muestra **qué navegador** la pide ("Chrome en Windows") y el mismo código que se ve en la web, con [Sí, iniciar sesión] y [No fui yo]. Nada pasa en la web hasta que el celular confirma. | S | 10 |
| RF-QR-03 | Solo el navegador que pidió el QR recibe la sesión (secreto en una cookie `httpOnly`), **una sola vez**. Un QR ya escaneado no lo puede usar otra cuenta. Requiere internet en ambos. | S | 10 |
| RF-QR-04 | El QR **Descargar app** de la web lleva a `/app`, que redirige a la APK vigente (`APP_DOWNLOAD_URL` en Vercel) o, si aún no hay, a `/descargar` ("llega pronto"). | S | 10 |

---

## 2. Requisitos no funcionales
| ID | Categoría | Requisito |
|---|---|---|
| RNF-01 | Rendimiento | Desde tocar el ícono hasta poder escribir el monto: **≤ 1,5 s** (arranque en frío, Android gama media). Guardar: **≤ 100 ms**. |
| RNF-02 | Rendimiento | Las listas de movimientos se desplazan a 60 fps con 10.000 registros (lista virtualizada). |
| RNF-03 | Rendimiento | Reportes de un mes con 2.000 movimientos en ≤ 300 ms. |
| RNF-04 | Disponibilidad | **Todas** las funciones excepto registro, inicio de sesión, recuperar/cambiar contraseña, eliminar cuenta y sincronización funcionan **sin internet**. |
| RNF-05 | Integridad | Ningún movimiento se pierde ni se duplica por la sincronización (IDs generados en el cliente, operaciones idempotentes). |
| RNF-06 | Integridad | El dinero se guarda como **entero en pesos** (`BIGINT`), nunca como número decimal. |
| RNF-07 | Seguridad | Los tokens se guardan en `expo-secure-store`; nunca en SQLite ni en AsyncStorage. |
| RNF-08 | Seguridad | Cada usuario solo accede a sus datos: validación en la API **y** Row Level Security en Postgres. |
| RNF-09 | Seguridad | Comunicación solo por HTTPS. Secretos (service role de Supabase) solo en el servidor. |
| RNF-10 | Seguridad | Base local cifrada con SQLCipher en los builds de APK (no disponible en Expo Go). |
| RNF-11 | Compatibilidad | Android 10+ (APK). iOS 16+ mediante **Expo Go** para desarrollo. Las funciones núcleo (fases 1–3) **deben funcionar en Expo Go** para que ambos miembros prueben. |
| RNF-12 | Accesibilidad | Contraste AA, objetivos táctiles ≥ 44 pt, etiquetas para lectores de pantalla, soporta tamaño de letra del sistema hasta 130 %. Ingreso/gasto nunca se distinguen solo por color. |
| RNF-13 | Usabilidad | Registrar un gasto con categoría ya sugerida: **máximo 3 toques**. |
| RNF-14 | Localización | Español (Colombia), formato `$ 12.500`, fechas `15 dic 2026`, semana inicia lunes, zona horaria del dispositivo. |
| RNF-15 | Mantenibilidad | TypeScript estricto en todo el monorepo; tipos y validaciones compartidos en `packages/shared`. |
| RNF-16 | Calidad | CI con lint, typecheck y pruebas en cada PR. Cobertura ≥ 90 % en `packages/shared`. |
| RNF-17 | Costo | **$ 0**: planes gratuitos de Supabase, Vercel y EAS. |
| RNF-18 | Privacidad | Cumplir lo básico de habeas data (Ley 1581 de 2012): política de privacidad en la app, exportar y eliminar los datos. |
