# 09 · Pantallas y flujos

## Mapa de navegación

```mermaid
flowchart TD
  subgraph Auth["(auth) — sin sesión"]
    W[Bienvenida] --> R[Registro] & L[Iniciar sesión]
    L --> RC[Recuperar contraseña]
  end
  subgraph Onb["(onboarding) — solo cuenta nueva"]
    O1[Desbloqueo] --> O2[Categorías] --> O3[Saldo inicial]
  end
  R --> O1
  L --> T
  O3 --> T
  BL[Bloqueo] --> T
  subgraph App["(app) — desbloqueada"]
    T{{Pestañas}} --> H[Inicio] & M[Movimientos] & RP[Reportes] & G[Metas]
    T -. botón + .-> Q[Registro rápido · modal]
    H --> AS[Pregúntale a Numis]
    H --> AJ[Ajustes] --> AJ2[Perfil · Seguridad · Categorías · Bolsillos ·<br/>Favoritos · Recurrentes · Presupuestos · Notificaciones ·<br/>Sincronización · Exportar · Cuenta]
    G --> GD[Detalle de meta] --> GA[Aportar / Retirar]
    M --> TD[Detalle / edición]
    AJ2 -. bolsillo de banco .-> CB[Conectar banco · código al correo]
  end
  SC[Acción rápida · widget · notificación] --> PB[Modo bolsillo<br/>registro sin desbloquear]
```

**Barra inferior:** `Inicio · Movimientos · [ + ] · Reportes · Metas`. El **+** es más grande y en color primario. Ajustes se abre desde el avatar en Inicio.

## Pantallas clave (wireframes)

### Registro rápido (la más importante)
Se abre como hoja desde abajo y ocupa casi toda la pantalla. El foco está en el monto desde el primer cuadro.
```
┌──────────────────────────────┐
│  ✕        [ Gasto | Ingreso ] │
│                               │
│            $ 3.200            │  ← grande, tabular, crece al escribir
│      Efectivo ▾   Hoy 12:30 ▾ │  ← bolsillo y fecha precargados
│                               │
│ (🚌Transporte)(🍔Comida)(☕Tin │  ← chips: 6 más usadas, deslizables
│  ✎ Agregar nota (opcional)    │
│ ★ Pasaje 3.200  ★ Tinto 2.000 │  ← favoritos (Fase 4)
│ ┌────┬────┬────┐              │
│ │ 1  │ 2  │ 3  │              │
│ │ 4  │ 5  │ 6  │              │
│ │ 7  │ 8  │ 9  │              │
│ │000 │ 0  │ ⌫  │              │
│ └────┴────┴────┘              │
│ [        Guardar gasto       ]│  ← deshabilitado si monto = 0
└──────────────────────────────┘
```
- Teclado propio (no el del sistema): no hay animación de apertura del teclado y los botones son más grandes.
- Mantener ⌫ presionado borra todo.
- Al guardar: háptica, la hoja se cierra y aparece un aviso abajo: **"Listo: −$ 3.200 en Transporte · Deshacer"**.

### Inicio
```
┌──────────────────────────────┐
│ ¡Buenas, Caro! 🔥 5 días   (CA)│  ← racha y avatar (abre Ajustes)
│ Saldo total            👁      │  ← ojo: ocultar montos
│ $ 1.284.500                    │
│ ┌──────────────────────────┐   │
│ │ Disponible hoy  $ 23.400 │   │  ← Fase 5
│ │ ya gastaste $ 8.600       │  │
│ └──────────────────────────┘   │
│ Bolsillos  (Efectivo 84.500)(Nequi 1.200.000) →
│ Metas      Viaje ▓▓▓▓░░ 62 %   │
│ Hormiga 🐜 $ 38.000 esta semana│  ← Fase 5
│ Últimos movimientos      Ver todo
│  🚌 Pasaje        −$ 3.200 12:30│
│  💼 Salario   +$ 1.500.000  ayer│
└──────────────────────────────┘
```

### Movimientos
Búsqueda arriba y filtros como chips (Tipo · Categoría · Bolsillo · Fechas). La lista está agrupada por día con encabezado fijo "Hoy · −$ 15.800". Se desliza a la izquierda para Editar/Borrar. Los movimientos pendientes de sincronizar llevan un punto pequeño color `ink-muted`.

### Reportes
```
[ Día | Semana | Mes ]       ‹ 7–13 dic ›
Ingresos  +$ 1.500.000   Gastos −$ 112.000
Balance   +$ 1.388.000
Promedio diario de gastos $ 16.000 · 23 movimientos
↑ 12 % más que la semana pasada
[ barras L M M J V S D: ingresos vs gastos ]
[ dona por categoría + lista con % ]
```

### Metas
Lista de tarjetas con el nombre, la barra de progreso, el ahorrado y el objetivo, y la fecha. Los estados se distinguen por la etiqueta, no solo por el color (Activa · Vencida · Cumplida).
**Detalle:** propósito, progreso grande, **plan** ("$ 10.000 al día · $ 70.000 a la semana · $ 300.000 al mes"), historial de aportes y botones **Aportar** / **Retirar**. Si está vencida: tarjeta con "Extender plazo" y "Ajustar monto".

### Bloqueo
Logo, saludo "Hola de nuevo, Caro" y botón **Desbloquear** (lanza la huella automáticamente al abrir).

### Modo bolsillo
El mismo teclado del registro rápido, **sin** saldo, sin pestañas y con la leyenda "Modo bolsillo · no se muestran tus saldos". Al guardar: "Listo ✓ · Desbloquear para ver más".

### Pregúntale a Numis (Fase 9, HU-90)
Se abre con el botón de chat junto al avatar en Inicio. Lista tipo chat: burbuja propia a la derecha (primario) y la de Numis a la izquierda (tarjeta). Abajo, chips con preguntas sugeridas (cambian según la última respuesta) y un campo "Escribe tu pregunta…". Leyenda: "Sin IA y sin internet: responde con tus propios datos". *Pantalla funcional de L; D la reviste.*

### Conectar tu banco (Fase 9, HU-92)
Al crear un bolsillo de tipo **Banco** (en Ajustes › Bolsillos ahora se elige el tipo: Banco, Billetera digital, Efectivo u Otro), se abre este flujo; también desde "Conectar" en la fila del bolsillo.
1. **Formulario:** aviso "Numis nunca te pide la clave de tu banco" + "Conexión simulada". Banco (chips), tipo de cuenta (Ahorros/Corriente), número de cuenta ("Solo guardamos los últimos 4 dígitos") y titular. [Enviarme el código] · [Ahora no].
2. **Código:** "Revisa tu correo · Te enviamos un código de 6 números a ca•••@gmail.com. Vence en 10 minutos." Campo de 6 dígitos · [Confirmar conexión] · [Enviar otro código] · [Cambiar los datos]. Errores: "Código incorrecto. Te quedan 4 intentos", "El código venció".
3. **Listo:** "¡Cuenta conectada! · Bancolombia •••• 1234". En la lista de bolsillos: "$ 1.450.000 · Conectado · Bancolombia •••• 1234".
*Pantallas funcionales de L; D las reviste.*

### Vincular dispositivo (Fase 10, HU-93)
Ajustes › **Vincular dispositivo** (o el QR leído con la cámara del celular).
1. **Escanear:** "En el computador abre la web de Numis y elige «Entrar con QR»". Cámara (si la app la trae; si no: "Escanéalo con la cámara del celular"). Campo "¿Sin cámara? Escribe el código de la web" · [Continuar].
2. **Confirmar:** "¿Iniciar sesión en Chrome en Windows?" + el código "482 917" para comparar · [Sí, iniciar sesión] · [No fui yo].
3. **Listo:** "¡Listo! Ya puedes seguir en el computador" o "No se abrió la sesión".
En la web (inicio y /login): QR con cuenta regresiva y el código; al escanear, "Confirma en tu celular" · [Cancelar]; al confirmar entra sola al panel.
*Pantalla funcional de L; D la reviste.*

### Onboarding
1. **Desbloqueo:** "Protege tu plata con tu huella". Si el celular no tiene bloqueo: "Tu celular no tiene bloqueo. Te recomendamos activarlo para que nadie vea tus finanzas" · [Abrir ajustes] · [Seguir sin bloqueo].
2. **Categorías:** las sugeridas vienen marcadas.
3. **Saldo inicial:** "¿Cuánto tienes ahora en efectivo?" · [Después].

## Categorías sugeridas
| Gasto | Ingreso |
|---|---|
| 🍔 Comida · 🚌 Transporte · 🛒 Mercado · 🍬 Antojos · 🏠 Hogar · 💡 Servicios · 💊 Salud · 🎬 Entretenimiento · 👕 Ropa · 📚 Educación · 📱 Celular e internet · ➕ Otros | 💼 Salario · 🛍️ Ventas · 💻 Trabajos extra · 🎁 Regalos · ➕ Otros ingresos |

(En la app se usan íconos de Phosphor, no emojis; los emojis aquí son solo de referencia.)

## Estados que toda pantalla debe diseñar
- **Vacío:** "Todavía no hay movimientos. Toca + y anota el primero 👇"
- **Cargando** (solo el primer pull): esqueletos, nunca un spinner a pantalla completa.
- **Sin internet:** nada cambia; solo Ajustes › Sincronización lo indica.
- **Datos extremos:** montos de 12 dígitos, nombres largos, 200 categorías, 0 movimientos (se prueba con la skill `break-ui`).
