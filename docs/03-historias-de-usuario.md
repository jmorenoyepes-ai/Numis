# 03 · Historias de usuario

Formato: **Como** [usuario] **quiero** [acción] **para** [beneficio].
Los criterios de aceptación usan *Dado / Cuando / Entonces* y se convierten en pruebas.
Estimación en **puntos** (1, 2, 3, 5, 8). Cada historia cita los requisitos que cubre.

---

## Épica E1 · Empezar a usar Numis (Fase 1)

### HU-01 · Registrarme · `RF-AUTH-01..03` · 5 pts
**Como** persona nueva **quiero** crear mi cuenta con correo, usuario y contraseña **para** tener mis datos respaldados.
- **Dado** que escribo un usuario que ya existe, **cuando** dejo de escribir 400 ms, **entonces** veo "Ese usuario ya está pedido 😅" y no puedo continuar.
- **Dado** que lleno todo bien y tengo internet, **cuando** toco "Crear cuenta", **entonces** se crea la cuenta y paso a configurar el desbloqueo.
- **Dado** que no tengo internet, **cuando** toco "Crear cuenta", **entonces** veo "Necesitas internet solo esta vez para crear tu cuenta".

### HU-02 · Iniciar sesión · `RF-AUTH-04, 06` · 3 pts
**Como** usuario **quiero** entrar con mi correo o mi usuario **para** no tener que recordar cuál usé.
- **Dado** credenciales válidas, **cuando** inicio sesión, **entonces** se descargan mis datos (primera sincronización) y llego a Inicio.
- **Dado** credenciales inválidas, **entonces** veo "Correo, usuario o contraseña incorrectos" (sin decir cuál falló).
- **Dado** que ya inicié sesión antes, **cuando** abro la app otro día, **entonces** solo me pide huella/PIN, no la contraseña.

### HU-03 · Recuperar contraseña · `RF-AUTH-05` · 2 pts
- **Dado** un correo registrado, **cuando** pido recuperar, **entonces** me llega un enlace; la app muestra el mismo mensaje exista o no el correo.

### HU-04 · Configurar el desbloqueo · `RF-LOCK-01, 02` · 3 pts
**Como** usuario **quiero** entrar con mi huella **para** que nadie más vea mi plata.
- **Dado** que mi celular tiene huella o PIN, **cuando** termino el registro, **entonces** la app me pide confirmarlo una vez y queda activo.
- **Dado** que mi celular **no** tiene ningún bloqueo, **entonces** veo la recomendación con "Abrir ajustes" y "Seguir sin bloqueo (no recomendado)".

### HU-05 · Elegir mis categorías iniciales · `RF-CAT-02` · 2 pts
- **Dado** el onboarding, **cuando** llego a categorías, **entonces** veo las sugeridas marcadas y puedo desmarcar o agregar antes de seguir.

### HU-06 · Saldo inicial · `RF-POCKET-02, 03` · 2 pts
- **Dado** el onboarding, **cuando** llego a "¿Cuánto tienes ahora?", **entonces** puedo escribir el saldo del bolsillo Efectivo o tocar "Después".

---

## Épica E2 · Registrar en segundos (Fase 1)

### HU-10 · Registrar un gasto rápido · `RF-TX-01..04, RF-FAST-04, 05` · 8 pts
**Como** persona que acaba de pagar un pasaje **quiero** anotar el gasto en segundos **para** no olvidarlo.
- **Dado** que la app está desbloqueada, **cuando** toco **+**, **entonces** aparece el teclado con el foco en el monto y la última categoría preseleccionada.
- **Dado** que escribo `3200` y toco Guardar, **entonces** el gasto se guarda **sin internet**, siento una vibración y veo "Listo: −$ 3.200 en Transporte · Deshacer".
- **Dado** que no he escrito monto, **entonces** el botón Guardar está deshabilitado.
- **Dado** que toco "Deshacer" en los 5 s siguientes, **entonces** el gasto desaparece y el saldo vuelve a como estaba.

### HU-11 · Registrar un ingreso · `RF-TX-01` · 1 pt
- Igual que HU-10 cambiando el interruptor a **Ingreso**; las categorías mostradas son de ingreso.

### HU-12 · Ver y buscar mis movimientos · `RF-TX-07` · 5 pts
- **Dado** 500 movimientos, **cuando** abro Movimientos, **entonces** los veo agrupados por día con su total, desplazándose fluido.
- **Dado** que escribo "empanada" en la búsqueda, **entonces** solo veo movimientos cuya descripción la contiene.

### HU-13 · Editar y borrar · `RF-TX-05, 06` · 3 pts
- **Dado** un movimiento, **cuando** lo deslizo a la izquierda, **entonces** veo Editar y Borrar.

### HU-14 · Gestionar bolsillos y transferir · `RF-POCKET-01, 04, 05` · 5 pts
- **Dado** Efectivo con $ 50.000 y Nequi con $ 0, **cuando** transfiero $ 20.000 de Efectivo a Nequi, **entonces** quedan $ 30.000 y $ 20.000 y el reporte del mes **no** cambia sus totales de ingresos ni gastos.

### HU-15 · Gestionar categorías · `RF-CAT-01, 03, 04` · 3 pts

### HU-16 · Ver mi saldo en Inicio · `RF-POCKET-04` · 3 pts
- **Dado** varios bolsillos, **entonces** Inicio muestra el saldo total, el saldo por bolsillo y los últimos 5 movimientos.

### HU-17 · Tema claro/oscuro · `RF-SET-01` · 2 pts

---

## Épica E3 · Mis datos en todos lados (Fase 2)

### HU-20 · Sincronizar al volver el internet · `RF-SYNC-01, 02, 06` · 8 pts
**Como** usuario que anotó gastos en el metro sin señal **quiero** que se suban solos **para** no perderlos si cambio de celular.
- **Dado** 3 gastos pendientes y sin internet, **cuando** vuelve la conexión, **entonces** en ≤ 10 s quedan sincronizados y desaparece su indicador de pendiente.
- **Dado** que el servidor responde con error 500, **entonces** la app no muestra alertas, mantiene los pendientes y reintenta más tarde.
- **Dado** que la red se cae a mitad del envío, **cuando** se reintenta, **entonces** no se duplica ningún movimiento.

### HU-21 · Usar dos celulares · `RF-AUTH-07, RF-SYNC-03, 04` · 5 pts
- **Dado** que registro un gasto en el celular A, **cuando** abro la app en el celular B con internet, **entonces** el gasto aparece.
- **Dado** que edito el mismo movimiento en A (10:00) y en B (10:05) sin internet, **cuando** ambos sincronizan, **entonces** queda la versión de las 10:05 en los dos.

### HU-22 · Ver el estado de sincronización · `RF-SYNC-05, RF-TX-08` · 2 pts

### HU-23 · Cerrar sesión con seguridad · `RF-AUTH-08` · 2 pts

---

## Épica E4 · Entender mi plata (Fase 3)

### HU-30 · Reporte semanal · `RF-REP-01..04` · 8 pts
- **Dado** la semana actual, **entonces** veo ingresos, gastos, balance, promedio diario de gastos, barras por día y dona por categoría.
- **Dado** que deslizo a la derecha, **entonces** veo la semana anterior.

### HU-31 · Comparar con el periodo anterior · `RF-REP-05` · 2 pts
- **Dado** que gasté $ 112.000 esta semana y $ 100.000 la anterior, **entonces** veo "Gastaste 12 % más que la semana pasada".

### HU-32 · Crear meta con fecha · `RF-GOAL-01, 03` · 5 pts
- **Dado** una meta de $ 600.000 para dentro de 60 días sin aportes, **entonces** veo: $ 10.000 al día, $ 70.000 a la semana, $ 300.000 al mes.

### HU-33 · Aportar y retirar · `RF-GOAL-02, 07` · 3 pts
- **Dado** Nequi con $ 100.000, **cuando** aporto $ 30.000 a "Viaje", **entonces** Nequi queda en $ 70.000 y la meta suma $ 30.000.

### HU-34 · Meta vencida · `RF-GOAL-05, RF-NOTIF-03` · 3 pts
- **Dado** una meta que vence hoy sin cumplir, **cuando** pasa la fecha, **entonces** recibo una notificación y la meta muestra "Extender plazo" y "Ajustar monto".

### HU-35 · Meta cumplida · `RF-GOAL-06` · 2 pts

---

## Épica E5 · Más rápido todavía (Fase 4)
- **HU-40** · Atajos favoritos (`RF-FAST-01`) · 5 pts — **Dado** el favorito "Pasaje $ 3.200", **cuando** lo toco, **entonces** se registra al instante con opción de deshacer.
- **HU-41** · Acciones rápidas del ícono (`RF-FAST-02`) · 3 pts
- **HU-42** · Modo bolsillo (`RF-LOCK-06`) · 5 pts — **Dado** que la app está bloqueada, **cuando** uso "Nuevo gasto" desde el ícono, **entonces** puedo guardar el gasto sin huella, pero si intento ir a Inicio me pide desbloquear.
- **HU-43** · Widget Android (`RF-FAST-03`) · 8 pts
- **HU-44** · Recordatorio diario y rachas (`RF-NOTIF-01, 05, 06`) · 3 pts
- **HU-45** · Ocultar contenido en segundo plano y ocultar montos (`RF-LOCK-04`, `RF-SET-04`) · 2 pts

## Épica E6 · Inteligencia financiera (Fase 5)
- **HU-50** · Presupuesto por categoría con avisos (`RF-SMART-01`, `RF-NOTIF-02`) · 5 pts
- **HU-51** · Detector de gastos hormiga (`RF-SMART-02`, `RF-NOTIF-04`) · 3 pts — **Dado** 14 gastos menores a $ 10.000 que suman $ 38.000 esta semana, **entonces** veo "Gastos hormiga: $ 38.000 esta semana. Al año serían ~$ 1.976.000 🐜".
- **HU-52** · Disponible hoy (`RF-SMART-03`) · 3 pts
- **HU-53** · Redondeo a la meta (`RF-SMART-04`) · 3 pts
- **HU-54** · Movimientos recurrentes (`RF-SMART-05, 06`) · 8 pts — **Dado** un recurrente mensual "Arriendo $ 800.000" el día 5, **cuando** abro la app el 7 sin haberla abierto desde el 3, **entonces** existe exactamente **un** movimiento de arriendo del día 5, aunque tenga la cuenta en 2 celulares.

## Épica E7 · Cuenta y entrega (Fase 6)
- **HU-60** · Exportar CSV · **HU-61** · Eliminar cuenta · **HU-62** · Cambiar contraseña · **HU-63** · APK firmada v1.0

## Épica E8 · Web (Fase 7)
- **HU-70** · Iniciar sesión en la web · **HU-71** · Panel de reportes · **HU-72** · Gestionar categorías, bolsillos y metas · **HU-73** · Exportar CSV

## Épica E9 · Extras y aprendizaje IA (Fase 8)
- **HU-80** · Registro por voz (`RF-FAST-06`)
- **HU-82** · "Pregúntale a Numis" con RAG: **reemplazada por HU-90** (asistente sin IA).

## Épica E10 · Mejoras de la presentación (Fase 9)
- **HU-90** · Preguntarle a Numis sin IA (`RF-ASK-01`, `RF-ASK-02`). *Como usuario quiero preguntar "¿cuánto gasté en comida este mes?" y que la app me responda al instante, sin internet.* Criterios: responde con los mismos números de Reportes; funciona en modo avión; si no entiende, sugiere preguntas; con "ocultar montos" no muestra cifras.
- **HU-91** · Avisos por correo (`RF-MAIL-01..03`). *Como usuario quiero recibir en mi correo los ingresos y los cobros o pagos de mis recurrentes, y un recordatorio el día antes.* Criterios: llega un correo por ingreso o recurrente nuevo (no por ediciones); nunca dos veces el mismo; se puede apagar; sin configurar el correo del servidor la app sigue funcionando igual.
- **HU-92** · Conectar un bolsillo de banco (simulado) (`RF-BANK-01..03`). *Como usuario quiero que conectar mi cuenta de banco se sienta seguro.* Criterios: formulario sin clave del banco; código de 6 dígitos al correo; vence en 10 min y bloquea tras 5 intentos; solo se guardan los últimos 4 dígitos; el bolsillo muestra "Conectado".
- **HU-93** · Entrar a la web con el QR del celular (`RF-QR-01..04`). *Como usuario quiero abrir mi panel en el computador escaneando un código con mi celular, como en WhatsApp Web, sin escribir mi contraseña.* Criterios: la web muestra un QR y un código de 6 dígitos que vencen en 3 min; el celular muestra el navegador y el código y pide confirmar; con "No fui yo" nadie entra; el QR sirve una sola vez y solo para el navegador que lo pidió; la web entra sola al panel al confirmar; el QR "Descargar app" lleva a la APK.
