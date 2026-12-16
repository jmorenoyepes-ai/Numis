# 10 · Sistema de diseño · "Terracota"

Personalidad: **cálida, cercana y tranquila**. Como una libreta de barro y papel, no como un banco. La app acompaña sin regañar.

## Color

Decisión clave: **los gastos no van en rojo.** Son la mayoría de los movimientos, y pintarlos de rojo convierte la app en un regaño. Se muestran en **tinta** (color de texto) con signo **−**. Los **ingresos** van en **oliva** con **+**. El terracota se reserva para la marca y las acciones principales. El rojo solo aparece en errores y en presupuestos excedidos.

### Modo claro
| Token | Hex | Uso |
|---|---|---|
| `bg` | `#F3ECE2` | Fondo (papel avena mate, sin brillo blanco) |
| `surface` | `#FAF6F0` | Tarjetas, hojas |
| `surface-2` | `#EAE0D3` | Chips, campos, fondos secundarios |
| `border` | `#D9CBB9` | Separadores |
| `ink` | `#241811` | Texto principal y **gastos** |
| `ink-muted` | `#5C4B3D` | Texto secundario (alto contraste legible) |
| `primary` | `#A84B25` | Arcilla profunda: botón +, CTA, selección |
| `primary-pressed` | `#8F3D1C` | |
| `on-primary` | `#FFFDF9` | Texto sobre primario |
| `primary-soft` | `#EED5C4` | Fondos de selección |
| `income` | `#4D5D30` | Oliva: ingresos, metas cumplidas |
| `income-soft` | `#DFE5CE` | |
| `warning` | `#9F6616` | Presupuesto al 80 %, meta próxima a vencer |
| `danger` | `#A63327` | Errores, presupuesto excedido |

### Modo oscuro
| Token | Hex |
|---|---|
| `bg` | `#1A1411` |
| `surface` | `#241C18` |
| `surface-2` | `#2E241F` |
| `border` | `#3D312A` |
| `ink` | `#F5EDE4` |
| `ink-muted` | `#B5A496` |
| `primary` | `#E07A4F` |
| `primary-pressed` | `#C9663D` |
| `on-primary` | `#1A1411` |
| `primary-soft` | `#3F2619` |
| `income` | `#A3B56B` |
| `income-soft` | `#2C3220` |
| `warning` | `#E0A54A` |
| `danger` | `#E5695B` |

**Categorías:** paleta de 12 colores terrosos y apagados que el usuario elige (arcilla, oliva, ocre, salvia, ciruela, pizarra, arena, ladrillo, musgo, cobre, lavanda gris, petróleo). Cada uno con su variante para el modo oscuro. Se definen en `src/theme/categoryColors.ts`.

Todo par texto/fondo debe pasar **AA (4,5:1)**. Se verifica con un script en el Sprint 0.

## Tipografía
| Rol | Fuente | Uso |
|---|---|---|
| Única (Display + UI) | **Plus Jakarta Sans** (`400`, `500`, `600`) | Toda la aplicación: montos, títulos, cuerpo, etiquetas y badges, con enfoque minimalista |

- Se instala con `@expo-google-fonts/plus-jakarta-sans` y se carga **antes** de ocultar la pantalla de inicio.
- **Montos siempre con números tabulares** (`fontVariant: ['tabular-nums']`), para que no "bailen" al escribir.
- Sin peso `700` ni mezcla de serif: la jerarquía se apoya en tamaño, espaciado, tracking sutil y contraste tonal entre `ink` e `ink-muted`.

| Escala | Tamaño / interlineado | Tracking | Fuente |
|---|---|---|---|
| `amount-xl` | 44 / 48 | `-0.03em` (`-1.3`) | Plus Jakarta Sans 600 |
| `title` | 26 / 32 | `-0.025em` (`-0.65`) | Plus Jakarta Sans 600 |
| `heading` | 18 / 24 | `-0.015em` (`-0.27`) | Plus Jakarta Sans 600 |
| `subtitle` | 15 / 22 | `-0.01em` (`-0.15`) | Plus Jakarta Sans 500 |
| `body` | 15 / 22 | `0` | Plus Jakarta Sans 400 |
| `label` | 14 / 20 | `0` | Plus Jakarta Sans 500 |
| `caption` | 12 / 16 | `0.01em` (`0.12`) | Plus Jakarta Sans 400 |
| `micro` | 11 / 14 | `0.02em` (`0.22`) | Plus Jakarta Sans 500 |

Respeta el tamaño de letra del sistema hasta 130 % (`maxFontSizeMultiplier={1.3}`).

## Espaciado, forma e íconos
- Escala de **4 pt**: 4 · 8 · 12 · 16 · 24 · 32 · 48.
- Márgenes de pantalla: 20. Separación entre tarjetas: 12.
- Radios: chips `999` · botones `14` · tarjetas `20` · hojas `28` (arriba).
- Sombras mínimas; la profundidad se logra con `surface` vs `bg` y superficies tipo vidrio (`expo-glass-effect` en iOS con respaldo translúcido `glassSurface` + borde `glassBorder` en Android para mantener consistencia visual entre plataformas).
- **Íconos:** Phosphor (`phosphor-react-native`), estilo *duotone* para categorías y *regular* para la interfaz.
- Objetivos táctiles ≥ 44 × 44. Teclas del teclado numérico: 64 de alto.

## Movimiento (skills `emil-design-eng` + `animate-expo`)
Regla: **lo que se usa muchas veces al día no se anima, o se anima casi nada.**

| Elemento | Frecuencia | Decisión |
|---|---|---|
| Teclas del teclado numérico | Cientos al día | **Sin animación.** Solo un leve oscurecimiento del fondo al presionar y háptica `selection` |
| Botones y tarjetas | Frecuente | Escala `0.97` al presionar, 120 ms, curva de salida rápida |
| Abrir el registro rápido | Varias al día | Hoja desde abajo con resorte corto (sin rebote, ~300 ms). Se puede cerrar arrastrando, también con un gesto rápido |
| Aviso "Listo · Deshacer" | Varias al día | Entra y sale por **abajo** (mismo lado), 300 ms; se descarta deslizando |
| Monto en Inicio al cambiar | Ocasional | Transición de número corta (≤ 400 ms) |
| Barras y dona de reportes | Ocasional | Crecen al cambiar de periodo, 250 ms |
| Meta cumplida | Rara | **Celebración**: confeti de monedas + háptica `success`. Es el único momento "de fiesta" |
| Cambio de tema | Rara | Cambio instantáneo |

- Animar solo `transform` y `opacity` con Reanimated (hilo de UI).
- Nada aparece desde `scale(0)`: mínimo `0.95` combinado con opacidad.
- **Movimiento reducido** (`useReducedMotion`): se quitan desplazamientos y escalas y se dejan fundidos cortos.
- Háptica: `selection` en las teclas, `success` al guardar, `warning` al borrar.

## Voz y tono · cercano y colombiano
Se habla de **tú**, con frases cortas y humor suave, nunca condescendiente.

| Situación | Texto |
|---|---|
| Guardado | "Listo: −$ 3.200 en Transporte" |
| Presupuesto 80 % | "Pilas: ya vas en el 80 % de lo de Comida este mes" |
| Presupuesto 100 % | "Te pasaste $ 12.000 en Comida. Tranqui, el otro mes se ajusta" |
| Hormiga | "Gastos hormiga: $ 38.000 esta semana. Al año serían ~$ 2 millones 🐜" |
| Disponible negativo | "Hoy ya te pasaste $ 5.000. Mañana arrancamos de nuevo" |
| Meta cumplida | "¡Lo lograste! Ya tienes los $ 600.000 para el viaje 🎉" |
| Meta vencida | "Se nos pasó la fecha del viaje. ¿Le damos más tiempo o ajustamos el monto?" |
| Recordatorio | "¿Ya anotaste lo de hoy? Toma 3 segundos" |
| Usuario tomado | "Ese usuario ya está pedido 😅" |
| Sin internet al registrarse | "Necesitas internet solo esta vez para crear tu cuenta" |
| Vacío | "Todavía no hay movimientos. Toca + y anota el primero" |

Formato del dinero: `$ 1.284.500` (punto de miles, espacio después de `$`, sin decimales). Abreviado en gráficas: `$ 1,2 M` · `$ 38 mil`.

## Logo (propuesta)
Una **moneda vista de canto con una "N"** de trazo grueso en arcilla sobre crema. Variante de ícono de app: fondo `#B5562F` con la moneda en crema. El nombre viene del latín *nummus*, "moneda".
