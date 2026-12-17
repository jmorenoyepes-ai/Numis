# 15 · IA y aprendizaje: SDD, skills, MCP y RAG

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

### MCP para el desarrollo
Un servidor **MCP** le da a Claude herramientas nuevas. Útiles aquí:
| MCP | Para qué |
|---|---|
| **Supabase MCP** (oficial) | Que Claude consulte el esquema, corra SQL en `dev` y revise las políticas RLS. **Solo** con el proyecto `dev`, nunca con `prod` |
| **GitHub MCP** (oficial) | Crear issues desde las historias, revisar PRs |
| **Context7** | Documentación actualizada de Expo, Drizzle, Next y Supabase, para que no invente APIs viejas |
| **Expo MCP** | Expo publica un servidor MCP para su documentación y EAS; verificar en docs.expo.dev si sigue disponible y en qué plan |

---

## Parte B · IA dentro de Numis (Fase 8)

### B1 · Servidor MCP de Numis (HU-81)
**Qué:** un servidor MCP propio (TypeScript, `@modelcontextprotocol/sdk`) que expone las finanzas del usuario a Claude Desktop o Claude Code:
- `resumen_periodo(periodo, fecha)` → ingresos, gastos, promedio, top categorías.
- `buscar_movimientos(texto?, categoria?, desde?, hasta?)`
- `estado_metas()` → progreso y plan.
- *(después)* `registrar_gasto(monto, categoria, nota)`.

**Cómo:** corre en el computador (transporte `stdio`), llama a la API de Numis con un **token personal** que el usuario genera en la web, y reutiliza los cálculos de `shared`.
**Resultado:** "Claude, ¿cuánto gasté en antojos este mes comparado con noviembre?"
**Costo:** $ 0 (usa la suscripción de Claude que ya tengan).
**Estado:** hecho en `apps/mcp` (léelo en su `README.md`). Además de las tres herramientas de arriba tiene `saldos()`. `registrar_gasto` queda para después: el token solo lee.

### B2 · "Pregúntale a Numis" con RAG (HU-82)
Primero, una aclaración importante:
- Para preguntas sobre **los datos del usuario** ("¿cuánto gasté en comida?"), **no** se usa RAG: los datos son una tabla y la respuesta exacta sale de una consulta. Para eso sirve *tool use* (que el modelo llame a funciones como las del MCP).
- **RAG** sirve para buscar en **texto no estructurado**. En Numis, eso es una **base de conocimiento de educación financiera**: artículos cortos escritos por el equipo, como "cómo armar un fondo de emergencia", "qué es la regla 50/30/20", "cómo ahorrar para la prima".

**Arquitectura propuesta:**
1. Los artículos se escriben en Markdown en `apps/server/knowledge/`.
2. Un script los parte en fragmentos y calcula *embeddings* con el modelo **gte-small** de las Edge Functions de Supabase (gratis), y los guarda en Postgres con **pgvector**.
3. Pregunta del usuario → embedding → los 4 fragmentos más parecidos → se envían al modelo **junto con** un resumen de sus datos (obtenido con *tool use*) → respuesta con citas del artículo.

**Costo:** los embeddings y pgvector son gratis. El modelo de lenguaje (Claude por API) **no** es gratis. Para respetar el presupuesto $ 0, el asistente queda detrás de un interruptor, con un límite de preguntas por día y una cuenta de API con tope de gasto. También se puede empezar solo con la búsqueda semántica (mostrar el artículo relevante sin generar texto), que sí es $ 0.

**Siempre en línea:** el asistente necesita internet; si no hay, la app lo dice y todo lo demás sigue funcionando.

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
  - **Widget 🎤 (Android):** abre `bolsillo/voz`, escucha una frase, guarda y vuelve a la pantalla de inicio en 3,5 s ("Listo: −$ 20.000 en Comida" + **Deshacer**).
  - **Acción rápida "Registrar por voz"** al mantener presionado el ícono (Android e iPhone).
  - **Enlace `numis://bolsillo/voz?texto=…`**: guarda la frase sin escuchar. En iPhone se arma un atajo de Siri ("Oye Siri, Numis") que dicta el texto y abre ese enlace. En Android, apps como Tasker pueden hacer lo mismo con "Ok Google".
  - **Guarda de una** cuando entendió el monto y la categoría (cambio en RF-FAST-06: antes siempre se confirmaba); si falta algo, pide solo eso o abre el registro a mano. Se guarda con `source` = `widget` o `shortcut`.
  - El módulo `expo-speech-recognition` es nativo: funciona en la APK y no en Expo Go, donde la pantalla muestra un campo de texto para dictar con el teclado (regla 10). Ojo: `expo-image-picker` con `microphonePermission: false` **bloqueaba** `RECORD_AUDIO` en Android; se quitó esa opción.

---

## Ruta de aprendizaje sugerida
| Momento | Aprenden |
|---|---|
| Sprint 0 | `CLAUDE.md`, flujo SDD, Context7 y GitHub MCP |
| Fase 1 | Crear sus primeras skills de proyecto |
| Fase 2 | Supabase MCP para depurar la sincronización |
| Fase 8 | Construir un servidor MCP propio, embeddings, pgvector y RAG |
