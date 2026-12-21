# 17 · Revisión de la prueba en el celular (diciembre 2026)

Lista de ajustes que salió de probar la app en Android al terminar la Fase 5. Cada punto se clasificó por **fase** (¿ya debía existir?) y por **rol** ([12-reparto-de-trabajo](12-reparto-de-trabajo.md)): **L** = lógica (jmorenoyepes-ai), **D** = diseño (marlon777-design).

- **Fase pasada o actual** → se corrige ya.
- **Fase futura** → queda agendado aquí y en [11-roadmap](11-roadmap.md), para construirlo así desde el inicio.

## Resumen

| # | Punto | Fase | Rol | Estado |
|---|---|---|---|---|
| 1 | Teclado numérico propio en todos los montos | 1 | D | **Hecho (D)**: `AmountField` en presupuestos, metas, recurrentes, bolsillos, favoritos y onboarding |
| 2 | Formularios con teclado del sistema: la vista sube y se puede desplazar | 1 | D | **Hecho (D)**: `KeyboardAvoidingView` en formularios y `Sheet` |
| 3 | Hojas y modales con fondo transparente | 0–1 | D | **Hecho (D)**: `Sheet` opaco con velo |
| 4 | Títulos que se salen del contenedor | 6 (pulido) | D | **Hecho (D)**: `numberOfLines` en encabezados y filas; montos con `adjustsFontSizeToFit` |
| 5 | Desplazamiento y márgenes inferiores en todas las pantallas | 1 | D | **Hecho (D)** |
| 6 | Detalle de movimiento vuelve a Inicio | 1 | L + D | **Hecho (L)**: `backBehavior="history"`. D: verificar |
| 7 | Más íconos de gastos, ingresos y servicios | 1 | D | **Hecho (D)**: íconos genéricos de hogar, transporte y plata en `CategoryIcon` (sin logos de marcas) |
| 8 | Editar y eliminar bolsillos | 1 | L + D | **Hecho (D)**: Eliminar o Archivar según `canDelete` |
| 9 | Modo bolsillo: diseño y precios que no se ven | 4 | L + D | **Hecho (D)**: favoritos con su precio |
| 10 | Categoría "Otros" siempre y editable | 1 | L + D | **Hecho (D)**: nota en el onboarding |
| 11 | En Ingreso no salen favoritos de gasto | 4 | L | **Hecho (L)** |
| 12 | Editar nombre y monto de recurrentes | 5 | D | **Hecho (D)** |
| 13 | Recurrentes: indicar si es gasto o ingreso | 5 | D | **Hecho (D)**: chip Gasto/Ingreso |
| 14 | Umbral de gastos hormiga configurable | 5 | D | **Hecho (D)**: en Ajustes › Presupuestos |
| 15 | Redondeo automático "no funciona" | 5 | L | **Hecho (L)**: ver abajo |
| 16 | Metas: no aportar más de lo que hay ni pasarse del objetivo | 3 | L + D | **Hecho (D)**: `useGoalRoom` en el detalle de la meta |
| 17 | Selector de fecha con atajos y mini calendario en toda la app | 1 y 3 | D | **Hecho (D)**: `DateField` en movimientos, recurrentes, metas y exportar; atajos en el registro rápido |
| 18 | Foto de perfil | 1 | L + D | **Hecho (D)**: avatar en Perfil e Inicio |
| 19 | Ojito de privacidad global | 4 | D | **Hecho (D)**: `hideAmounts` global |
| 20 | Notificaciones que nunca llegan | 3–5 | L + D | **Hecho (D)**: interruptores guardados y `requestNotificationPermission()` |
| 21 | Exportar datos | **6** | L + D | **Agendado en Fase 6** |
| 22 | Widget de registro rápido | 4 | L | **Hecho (L)**, en la APK nueva |

No hubo puntos de fases 7 u 8: casi todo es de módulos que ya existen. Lo único de la fase siguiente es exportar (Fase 6).

## Lo que ya quedó hecho (L)

- **Detalle de movimiento (#6):** las pestañas, al ir hacia atrás, volvían a la primera (Inicio). Ahora vuelven a la pestaña de donde se abrió (`src/app/(app)/_layout.tsx`, una línea).
- **Bolsillos (#8):** `usePockets()` ahora trae `canDelete(id)` y `remove(id)`. Solo se elimina un bolsillo que nunca se usó: sin saldo inicial, movimientos ni recurrentes. Si se usó, `remove` lanza `POCKET_HAS_MOVEMENTS` y hay que ofrecer **Archivar**.
- **Modo bolsillo (#9):** sigue sin mostrar saldos, historial ni metas (docs/08). Lo que sí muestra ahora es el **precio fijo de cada favorito**: `options.favorites[].amount`, solo los del tipo elegido.
- **"Otros" (#10):** al terminar el onboarding siempre se crean "Otros" y "Otros ingresos", aunque se desmarquen. Se renombran con `useCategories(kind).update(id, { name })`. Quien ya terminó el onboarding puede crearla en Ajustes › Categorías.
- **Favoritos (#11):** `useFavorites(kind)` filtra por tipo y el registro rápido ya lo usa.
- **Redondeo (#15), tres causas:**
  1. Los gastos hechos desde un **favorito** no pasaban por el redondeo ni por el aviso de presupuesto. Ahora sí.
  2. En modo automático el aporte se hacía sin avisar. Ahora el aviso dice "Listo: −$ 3.200 en Transporte · $ 800 a Viaje", y **Deshacer** quita los dos.
  3. El redondeo se ajusta a lo que hay en el bolsillo y a lo que le falta a la meta. Con una meta cumplida ya no manda nada. Ojo: un gasto que ya es redondo ($ 5.000 con paso de $ 1.000) no genera redondeo, y eso es lo esperado.
- **Metas (#16):** `deposit` rechaza con mensaje claro si el bolsillo no alcanza (`NOT_ENOUGH_MONEY`: "En Nequi solo hay $ 8.000") o si se pasa del objetivo (`GOAL_EXCEEDED`: "A Tenis solo le faltan $ 5.000"). Hay un hook nuevo, `useGoalRoom(goalId, pocketId)`, que devuelve `{ pocket, goal, max }` para avisar antes.
- **Notificaciones (#20), dos causas:**
  1. En Android 13 o superior, la ventana de permiso no aparece si no existe un canal. El canal solo se creaba al programar el primer aviso, así que el permiso nunca se daba.
  2. Con la app abierta, los avisos (por ejemplo, el de presupuesto justo después de un gasto) se descartaban porque no había "manejador".
  - Ahora `prepareNotifications()` crea los dos al abrir la app, y `requestNotificationPermission()` crea el canal antes de pedir el permiso.

## Instrucciones para D (marlon777-design)

Todas estas usan hooks que ya existen. Nada de esto necesita tocar `src/repos` ni la base de datos.

1. **Teclado propio en montos (RF-TX-04):**
   - Saca el teclado del registro rápido (`QuickAddSheet`) a un componente `ui/AmountKeypad` y haz un `AmountField` que lo abra en una hoja, en lugar del teclado del sistema.
   - Úsalo en Presupuestos (nuevo/editar), Metas (crear, aportar, retirar, ajustar monto), Recurrentes, Bolsillos (saldo inicial) y Onboarding › saldo inicial.
   - El teclado **no se anima** (CLAUDE.md).
2. **Formularios con teclado del sistema (nombre, nota, correo):**
   - Envuelve el formulario en `KeyboardAvoidingView` (`behavior="padding"` en iOS y `"height"` en Android).
   - Ponle al `ScrollView` `keyboardShouldPersistTaps="handled"` y `automaticallyAdjustKeyboardInsets`.
   - Aplica lo mismo dentro de `Sheet`.
3. **Fondos transparentes:**
   - `Sheet` y todo modal necesitan un contenedor **opaco** (`colors.surface`) y un velo detrás (`rgba(0,0,0,0.4)`).
   - Cuando falta el vidrio, `GlassSurface` ya usa un fondo sólido. Revisa las hojas que no usan `GlassSurface` o que tienen `backgroundColor: 'transparent'`.
4. **Títulos largos:**
   - `ScreenHeader` y los títulos de tarjetas llevan `numberOfLines` (2 en encabezados, 1 en filas) con `ellipsizeMode="tail"`.
   - En montos grandes usa `adjustsFontSizeToFit` con `minimumFontScale={0.8}`.
   - Pásalo por `break-ui` con nombres largos.
5. **Desplazamiento y márgenes:**
   - Toda pantalla con contenido variable va en `ScrollView`.
   - Abajo lleva `insets.bottom` + el alto de la barra (56) + un margen, para que nada quede detrás de la barra ni del botón +.
6. **Detalle de movimiento:** ya vuelve a Movimientos. Solo verifícalo al entrar, editar, borrar y volver.
7. **Íconos:**
   - Amplía el mapa de `CategoryIcon` con íconos genéricos de Phosphor: arriendo, agua, luz, gas, internet, gasolina, parqueadero, taxi, mascotas, gimnasio, suscripciones, café, domicilios, cine, regalos, impuestos, deudas, ahorro, inversión, freelance, propinas y reembolsos.
   - Usa íconos genéricos, **no logos de marcas** (Netflix, Rappi…), por derechos de marca.
   - Ofrécelos en crear y editar categoría y en el onboarding.
8. **Bolsillos:**
   - Agrega "Eliminar" en cada bolsillo. Si `canDelete(id)` es verdadero, confirma y llama `remove(id)`.
   - Si es falso, muestra "Este bolsillo tiene saldo o movimientos. Archívalo para guardar tu historia" con el botón **Archivar**.
9. **Modo bolsillo:**
   - Rediseño de `src/app/bolsillo/registro.tsx`.
   - Muestra `formatCOP(fav.amount)` en cada favorito. Ningún otro monto: ni saldos ni metas.
10. **"Otros":**
    - En Ajustes › Categorías debe poder renombrarse como cualquier otra.
    - En el onboarding, muéstrala marcada con una nota: "Siempre la tendrás, para lo que no encaje".
11. **Recurrentes:**
    - Al tocar un recurrente se abre el mismo formulario en modo edición, que guarda con `useRecurringActions().update(id, { label, amount })`. También puede cambiar la categoría, el bolsillo y la frecuencia.
    - Cada fila muestra un chip **Gasto** o **Ingreso** y el monto con `AmountText` (− o +), no solo con color.
12. **Gastos hormiga:**
    - Agrega una fila "Un gasto hormiga es menor a…" (por ejemplo en Ajustes › Presupuestos).
    - Lee `useSmartPrefs().antThreshold` y guarda con `setAntThreshold(monto)`, usando el teclado propio.
13. **Redondeo:**
    - En `ajustes/redondeo.tsx`, si no hay metas activas, explica "Crea una meta para activarlo" con un botón a Metas, en vez de dejar los modos sin efecto.
14. **Metas:**
    - Al aportar, usa `useGoalRoom(goalId, pocketId)` para mostrar "Máximo $ X" y desactivar Aportar si el monto pasa `max`.
    - Si aun así `deposit` lanza un error, muestra su `.message` (ya viene en español).
15. **Fechas (RF-TX-09):**
    - Un solo componente (`ui/DateField` + hoja) con atajos (Hoy, Ayer y, según el caso, Esta semana y Este mes) y un **mini calendario**.
    - Úsalo en el registro rápido, la edición de movimientos, Recurrentes (fecha de inicio), Metas (fecha límite) y Reportes (saltar a un día, semana o mes).
    - El rango personalizado en Reportes sigue siendo de la Fase 7 (RF-REP-08).
16. **Ojito global (RF-SET-04):**
    - Inicio hoy guarda el ojo en un `useState` local; cámbialo por `usePrivacySettings().hideAmounts` y `setHideAmounts`.
    - `AmountText` y todo lugar donde se muestre un monto (tarjetas, bolsillos, metas, reportes, movimientos y su detalle) deben leer `hideAmounts` y mostrar `$ ••••`. Así el ojo y el interruptor de Ajustes › Seguridad son el mismo.
17. **Notificaciones:**
    - En `ajustes/notificaciones.tsx`, los interruptores de Presupuestos y Hormiga usan `useState`, así que no se guardan. Cámbialos por `useNotificationPrefs().budgets` / `.antWeekly` y `setEnabled('budgets' | 'ant_weekly', valor)`.
    - Para pedir el permiso usa `requestNotificationPermission()` de `@/lib/notifications` en lugar de `Notifications.requestPermissionsAsync()`, porque crea el canal primero.
18. **Foto de perfil:**
    - En Ajustes › Perfil y en el avatar de Inicio usa `useProfilePhoto()` de `@/features/profile/useProfilePhoto`: muestra `uri` con `expo-image` (redonda) o las iniciales si es `null`.
    - "Cambiar foto" llama `pick()` y "Quitar foto" llama `remove()`. Si `available` es falso (APK sin el módulo), oculta esos botones.

## Bloque de L antes de la Fase 6: APK nueva (hecho)

Los dos puntos necesitaban módulos nativos, así que fueron juntos en una APK de desarrollo nueva:

- **Foto de perfil (RF-SET-02, Fase 1):**
  - Se elige con `expo-image-picker` y se guarda en el celular (`expo-file-system`), protegida con un chequeo para que no falle en una APK vieja.
  - Contrato para D: `useProfilePhoto(): { uri: string | null; pick(): Promise<void>; remove(): void; available: boolean }`.
  - Sincronizar la foto entre celulares (Supabase Storage) queda para la **Fase 6**.
- **Widget de Android (RF-FAST-03, Fase 4):**
  - Es viable con `react-native-android-widget` y su plugin de Expo. Solo funciona en Android y no en Expo Go.
  - Lleva botones de gasto e ingreso y los dos primeros favoritos, y abre el registro (o el modo bolsillo si la app está bloqueada).
  - Usa `widgetState`, que ya existe en `features/shortcuts`.

## Agendado para la Fase 6

- **Exportar datos (RF-AUTH-10):**
  - CSV generado en el celular, sin internet, y compartido con la hoja del sistema. El CSV abre en Excel y Google Sheets.
  - Excel nativo o PDF solo si después hace falta.
  - La pantalla `ajustes/exportar.tsx` ya existe (D). Falta el generador (L).
- **Foto de perfil sincronizada** entre celulares.
- **Pulido general** con `break-ui` en todas las pantallas (ya estaba en la Fase 6). Los puntos 3 a 5 de arriba no esperan a esa fase.
