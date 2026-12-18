# 15 · IA y aprendizaje: SDD, skills y RAG

Uno de los objetivos del proyecto es aprender a trabajar con IA. Este documento separa **cómo usamos la IA para construir** Numis de **qué funciones de IA tendrá** Numis.

---

## Parte A · Construir con Claude Code

### SDD (desarrollo guiado por especificaciones) en la práctica
El flujo para cada historia:
1. **Especificar:** la historia y sus criterios ya están en `docs/03`. Si falta algo, se escribe primero.
2. **Planear:** pedirle a Claude Code: *"Lee `CLAUDE.md`, `docs/03` (HU-10), `docs/05` y `docs/09`. Propón un plan de implementación sin escribir código."* Revisar el plan juntos.
3. **Tareas:** convertir el plan en tareas pequeñas en GitHub Projects.
4. **Implementar** tarea por tarea, con pruebas que salen de los criterios de aceptación.
5. **Verificar** contra los criterios y actualizar `docs/` si algo cambió.

Opcional: **GitHub Spec Kit** (`github/spec-kit`) automatiza este flujo con comandos (`/specify`, `/plan`, `/tasks`). Pueden probarlo en una historia y comparar.

### `CLAUDE.md`
El archivo `CLAUDE.md` en la raíz es la "memoria" del proyecto: Claude Code lo lee al abrir el repo. Contiene las reglas que no se pueden romper (offline-first, dinero en enteros, pantallas sin Drizzle…). **Cuando Claude se equivoque dos veces en lo mismo, se agrega una regla ahí.**

### Skills
Una skill es una carpeta con un `SKILL.md`: instrucciones que Claude carga cuando la tarea lo requiere.
- **Del usuario** (instaladas en su `~/.claude/skills/`): `design-taste-frontend`, `emil-design-eng`, `animate-expo`, `break-ui`, `mobile-native`, etc. marlon777-design puede no tenerlas; conviene que las instale también.
- **Del proyecto** (se versionan en `.claude/skills/` del repo y las tienen los dos). Propuestas para crear en la Fase 1 con la skill `skill-creator`:

| Skill | Qué hace |
|---|---|
| `numis-nueva-pantalla` | Crea una pantalla siguiendo `docs/10`: tokens, tipografía, estados vacío/cargando, textos en `es.ts`, claro/oscuro |
| `numis-nuevo-endpoint` | Esquema Zod en `shared` → route handler → prueba de autorización → actualiza `docs/07` |
| `numis-migracion` | Cambia el modelo en los **dos** lados (Drizzle local + SQL de Supabase + trigger de versión + RLS) y actualiza `docs/05` |
| `numis-revisar-offline` | Revisa un PR buscando llamadas a red en el camino de la interfaz o escrituras que no pasen por repositorios |

Escribir estas skills es la mejor forma de entender cómo funcionan.

---

## Parte B · IA dentro de Numis (Fase 8)

### B2 · "Pregúntale a Numis" sin IA (HU-90, antes HU-82)
Se decidió **no** usar un modelo de lenguaje ni RAG: costaría plata por pregunta, necesitaría internet y mandaría datos del usuario a un tercero. Las preguntas que la gente le hace a una app de finanzas son pocas y predecibles, y la respuesta exacta ya sale de los datos.

**Cómo funciona** (gratis, instantáneo y sin internet):
1. `parseQuestion(texto, {categorías, bolsillos, metas}, hoy)` en `packages/shared/src/assistant/` normaliza el texto (minúsculas, sin tildes) y lo clasifica con reglas: palabras clave ("gasté", "ingresos", "saldo", "meta", "presupuesto", "hormiga", "puedo gastar", "compara", "más grande"), el periodo ("hoy", "ayer", "esta semana", "el mes pasado", "en noviembre") y, si aparece, la categoría (con los mismos sinónimos que la voz), el bolsillo o la meta.
2. `answerQuestion` en `apps/mobile/src/features/assistant/` responde con los cálculos que ya existen (`buildReport`, saldos, metas, presupuestos, disponible hoy, hormiga) leyendo SQLite.
3. Si no entiende, lo dice y sugiere preguntas que sí sabe responder. Respeta "ocultar montos".

Se prueba con Vitest como todo lo de `shared/calc` (`parseQuestion.test.ts`, `assistant.test.ts`).

### B3 · Registro por voz (HU-80)
La voz se convierte a texto en el dispositivo y luego un **parser propio** (sin IA, funciona offline) entiende "gasté 5 mil en empanadas", "20 lucas de mercado" o "una luca de chicle". Es un buen ejercicio de pruebas unitarias. Más adelante se puede comparar contra un modelo de lenguaje para aprender la diferencia.

**Implementado (L):** `parseSpokenMovement()` en `packages/shared/src/voice/parseSpoken.ts`, con 25 pruebas.
- **Montos:** cifras (`5.000`, `$12.500`, `1.250.000`, `2,5 millones`, `20k`), números en palabras ("treinta y cinco mil", "ciento veinte mil", "un millón doscientos mil") y jerga colombiana: *luca* y *barra* = mil, *palo* = millón, "media luca" = 500, "un palo y medio" = 1.500.000. "Una empanada" no es un monto: si no hay monto, queda vacío para escribirlo.
- **Tipo:** es ingreso con verbos como "me pagaron", "recibí", "gané", "vendí" o "me consignaron", o si la categoría que coincide es de ingreso ("la quincena, un millón"). Si no, es gasto.
- **Categoría:** primero por el nombre de las categorías del usuario ("40 mil del gimnasio" → *Gimnasio*) y luego por palabras comunes de las categorías sugeridas (empanada → Comida, bus → Transporte, chicle → Antojos…). Si nada coincide, el celular propone la última que usaste.
- **Nota:** lo que queda sin verbos ni montos, con sus tildes ("Fotocopias clase cálculo").
- **En el celular:** `voiceDraft()` y el hook `useVoiceDraft()` (`features/transactions`) devuelven el borrador para abrir la hoja de registro rápido. **Nunca guarda solo**: la persona confirma.
- **De dónde sale el texto:** en Expo Go, del dictado del teclado (el micrófono de Gboard o del teclado de iPhone) en un campo de texto. En la APK se puede sumar un módulo de reconocimiento de voz nativo (`expo-speech-recognition`), protegido con un chequeo (regla 10). Falta (D): el botón de micrófono y la pantalla "Entendí: …".
- **Sin abrir la app** (pedido en la prueba del 17 dic): Android no deja que una app escuche siempre una palabra propia como "Ok Google" u "Oye Siri"; eso está reservado para los asistentes del sistema y gastaría batería. Lo que sí hay:
  - **Widget (Android):** la barra larga de abajo es "🎤 Registrar por voz"; arriba quedan Gasto, Ingreso y el primer favorito.
  - **Widget 🎤 (Android):** abre `bolsillo/voz`, escucha una frase, guarda y vuelve a la pantalla de inicio en 3,5 s ("Listo: −$ 20.000 en Comida" + **Deshacer**).
  - **Acción rápida "Registrar por voz"** al mantener presionado el ícono (Android e iPhone).
  - **Enlace `numis://bolsillo/voz?texto=…`**: guarda la frase sin escuchar. En iPhone se arma un atajo de Siri ("Oye Siri, Numis") que dicta el texto y abre ese enlace. En Android, apps como Tasker pueden hacer lo mismo con "Ok Google".
  - **Guarda de una** cuando entendió el monto y la categoría (cambio en RF-FAST-06: antes siempre se confirmaba); si falta algo, pide solo eso o abre el registro a mano. Se guarda con `source` = `widget` o `shortcut`.
  - **Completar a mano** abre el registro con el monto, la categoría y la nota que ya entendió (`/bolsillo/registro?type=…&monto=…&categoria=…&nota=…`): no se empieza desde $ 0.
  - **Categorías renombradas:** si tu categoría se llama "Alimentación", "Restaurantes" o "Movilidad", el parser la reconoce como del grupo Comida o Transporte (alias en `CATEGORY_ALIASES`), así "almuerzo" o "taxi" la encuentran. También lee los miles separados con espacio ("20 000"), como a veces los escribe el reconocedor.
  - El módulo `expo-speech-recognition` es nativo: funciona en la APK y no en Expo Go, donde la pantalla muestra un campo de texto para dictar con el teclado (regla 10). Ojo: `expo-image-picker` con `microphonePermission: false` **bloqueaba** `RECORD_AUDIO` en Android; se quitó esa opción.

---

## Ruta de aprendizaje sugerida
| Momento | Aprenden |
|---|---|
| Sprint 0 | `CLAUDE.md` y flujo SDD |
| Fase 1 | Crear sus primeras skills de proyecto |
| Fase 8 | Parser de voz |
| Fase 9 | Asistente con reglas (sin IA), correos desde el servidor, códigos de verificación |
