# 📱 Estructura de Pestañas (Tabs) - NA Worship List

**Última actualización**: 17 de Febrero de 2026  
**Cambio implementado**: Integración de búsqueda temática en creación de listas

---

## 🎯 Navegación Principal (3 Pestañas)

La app tiene **3 pestañas principales** en la barra de navegación inferior:

### 1️⃣ Planificador (Planner)
**Icono**: Lista  
**Propósito**: Ver y gestionar tus listas de adoración creadas

**Funcionalidades**:
- ✅ Ver todas tus listas creadas
- ✅ Crear nueva lista (botón +)
- ✅ Ver detalles de cada lista
- ✅ Eliminar listas (mantener presionado)
- ✅ Ver cuántas canciones tiene cada lista
- ✅ Ver fecha de creación
- ✅ Ver distribución por bloques (Rápidas, Lentas, Ofrenda, Final)

### 2️⃣ Biblioteca (Library)
**Icono**: Biblioteca  
**Propósito**: Gestionar tu colección de canciones

**Funcionalidades**:
- ✅ Ver todas tus canciones importadas
- ✅ Importar canciones desde:
  - **YouTube**: Pegar enlace directo
  - **Spotify**: Ver playlists y buscar
  - **YouTube Music**: Buscar canciones
- ✅ Ver detalles de cada canción (BPM, tono, tema)
- ✅ Editar metadatos de canciones

### 3️⃣ Perfil (Profile)
**Icono**: Persona  
**Propósito**: Configuración de cuenta y conexiones

**Funcionalidades**:
- ✅ Ver información de tu cuenta
- ✅ Conectar cuenta de Spotify
- ✅ Cerrar sesión
- ✅ Ver información de la app

---

## 🎵 Modal de Creación de Lista (4 Pestañas)

Cuando estás **creando o editando una lista** y presionas el botón **"+"** para agregar canciones a un bloque, se abre un modal con **4 pestañas**:

### 1️⃣ IA (Sugerencias de Inteligencia Artificial)
**Icono**: ✨ Sparkles  
**Propósito**: Recibir sugerencias automáticas basadas en el tema del sermón

**Funcionamiento**:
- La IA analiza el tema que configuraste al crear la lista
- Sugiere canciones de tu biblioteca que coincidan con:
  - El tema teológico del sermón
  - El tipo de bloque (rápidas, lentas, ofrenda, final)
  - Las canciones que ya agregaste
- Muestra un mensaje explicando por qué sugiere cada canción

**Ejemplo**:
- Tema del sermón: "El Espíritu Santo"
- La IA sugiere canciones sobre el Espíritu Santo, Pentecostés, etc.

### 2️⃣ Biblioteca
**Icono**: 📚 Library  
**Propósito**: Explorar tu biblioteca de canciones filtrada por tempo/mood

**Funcionamiento**:
- Muestra canciones de tu biblioteca filtradas automáticamente:
  - **Bloque Rápidas**: Canciones marcadas como "Fast/High-Energy"
  - **Bloque Lentas**: Canciones marcadas como "Slow/Intimate"
  - **Bloque Ofrenda/Final**: Todas las canciones disponibles
- Permite agregar cualquier canción con un solo toque

### 3️⃣ Spotify
**Icono**: 🎵 Logo Spotify (verde)  
**Propósito**: Importar canciones directamente desde Spotify

**Condición**: Solo visible si tienes Spotify conectado

**Funcionamiento**:
- Ver tus playlists de Spotify
- Explorar canciones dentro de cada playlist
- Buscar canciones en todo Spotify
- Importar canciones automáticamente:
  1. Seleccionas una canción de Spotify
  2. La app busca el video correspondiente en YouTube
  3. Importa y analiza la canción con IA
  4. La agrega a tu biblioteca
  5. Luego la agrega al bloque actual

### 4️⃣ Buscar Tema (Búsqueda Temática) **🆕 NUEVO**
**Icono**: 🔍 Search  
**Propósito**: Buscar canciones por tema teológico o contexto litúrgico

**Funcionamiento**:
- Ingresa un tema teológico en lenguaje natural
- La IA busca en tu biblioteca canciones que coincidan semánticamente
- No busca por título o artista, sino por el **contenido y significado**
- Útil cuando buscas canciones que hablen de un tema específico

**Ejemplos de búsquedas**:
- "La gracia de Dios"
- "Adoración al Padre"
- "Santidad de Dios"
- "Unidad de la Iglesia"
- "Espíritu Santo"
- "Reconciliación"
- "Alabanza de victoria"
- "Intimidad con Cristo"

**Diferencia con la IA Tab**:
- **IA Tab**: Sugiere automáticamente basado en el tema del sermón
- **Buscar Tema**: Tú buscas manualmente un tema específico

**Ventajas**:
- ✅ Más control sobre la búsqueda
- ✅ Puedes buscar temas diferentes al del sermón
- ✅ Encuentra canciones que quizás la IA no sugirió automáticamente
- ✅ Ideal cuando sabes exactamente qué tema necesitas

---

## 📊 Flujo de Trabajo Completo

### Crear una Lista de Adoración:

1. **Pestaña Planificador** → Tap en "Crear Nueva Lista"
2. Configuras:
   - Cuántas canciones rápidas (1-5)
   - Cuántas canciones lentas (1-5)
   - Cuántas canciones de ofrenda (0-2)
   - Si incluir canto final (Sí/No)
   - **Tema del sermón** (muy importante para las sugerencias de IA)
3. Se crea la estructura con bloques vacíos
4. Para cada bloque, tap en el botón **"+"**
5. Se abre el modal con 4 pestañas:
   - **IA**: Ve sugerencias automáticas
   - **Biblioteca**: Explora tus canciones filtradas
   - **Spotify**: Importa desde Spotify (si está conectado)
   - **Buscar Tema**: Busca por tema específico
6. Agregas canciones a cada bloque
7. Guardas la lista

### Agregar Canciones a tu Biblioteca:

1. **Pestaña Biblioteca** → Tap en botón "+"
2. Seleccionas una de 3 opciones:
   - **Pegar Enlace**: URL directo de YouTube
   - **Spotify**: Buscar en Spotify e importar
   - **YouTube Music**: Buscar en YouTube
3. La canción se analiza automáticamente con IA:
   - Extrae BPM (tempo)
   - Detecta tono/clave musical
   - Identifica mood (rápida/lenta)
   - Analiza tema teológico
4. La canción queda disponible en tu biblioteca

---

## 🤔 ¿Por qué No Hay una Pestaña de Búsqueda en la Navegación Principal?

**Respuesta**: La búsqueda temática está **integrada donde la necesitas**, no como una función separada.

### Diseño Intencional:

❌ **MAL**: Tener una pestaña de búsqueda en la navegación principal
- El usuario tendría que:
  1. Ir a la pestaña de búsqueda
  2. Buscar una canción
  3. Recordar cuál era
  4. Volver a la lista que estaba creando
  5. Buscar la canción manualmente
  6. Agregarla

✅ **BIEN**: Búsqueda integrada en el proceso de creación
- El usuario:
  1. Está creando la lista
  2. Necesita una canción
  3. Busca directamente desde el modal
  4. La agrega inmediatamente
  5. Continúa con la siguiente

### Ventajas del Diseño Actual:

1. **Flujo de trabajo más rápido**: No sales del contexto
2. **Menos clics**: Todo está en un solo lugar
3. **Más intuitivo**: Buscas cuando necesitas agregar
4. **Menos confusión**: No hay funciones duplicadas

---

## 🆕 Cambio Reciente (17 de Febrero 2026)

### Antes:
- ❌ Existía un archivo `search.tsx` pero no estaba accesible
- ❌ La búsqueda temática no estaba integrada en ningún lado
- ❌ Solo había 3 tabs en el modal: IA, Biblioteca, Spotify

### Ahora:
- ✅ Se agregó la pestaña "Buscar Tema" en el modal de sugerencias
- ✅ La búsqueda temática está disponible cuando creas/editas listas
- ✅ Ahora hay 4 tabs en el modal: IA, Biblioteca, Spotify, Buscar Tema
- ✅ El flujo de trabajo es más completo y poderoso

### Impacto:
- Los usuarios ahora pueden buscar canciones por tema mientras crean listas
- La búsqueda está contextualizada: buscas cuando necesitas agregar
- No hay necesidad de una pestaña de búsqueda en la navegación principal

---

## 📝 Resumen

### Navegación Principal (3 tabs):
1. **Planificador** - Gestión de listas
2. **Biblioteca** - Gestión de canciones
3. **Perfil** - Configuración de cuenta

### Modal de Creación (4 tabs):
1. **IA** - Sugerencias automáticas
2. **Biblioteca** - Explorar colección
3. **Spotify** - Importar desde Spotify
4. **Buscar Tema** - Búsqueda semántica (NUEVO)

### Filosofía de Diseño:
- ✅ Simplicidad en navegación principal
- ✅ Potencia en el contexto de trabajo
- ✅ Funciones integradas donde se necesitan
- ✅ Menos clicks, más productividad

---

## 🎯 Casos de Uso

### Caso 1: Crear lista rápidamente con IA
1. Crear lista con tema "Espíritu Santo"
2. En cada bloque, usar tab **IA** para ver sugerencias
3. Agregar canciones sugeridas
4. Listo en 2-3 minutos

### Caso 2: Buscar tema específico no relacionado al sermón
1. Crear lista con tema "Salvación"
2. En bloque de ofrenda, necesitas algo sobre "Generosidad"
3. Usar tab **Buscar Tema** para buscar "Generosidad"
4. Agregar la canción perfecta

### Caso 3: Importar desde Spotify mientras creas
1. Crear lista
2. En un bloque, usar tab **Spotify**
3. Explorar playlist "Worship Hits"
4. Importar canción directamente
5. Se agrega automáticamente al bloque

### Caso 4: Filtrar biblioteca por tempo
1. Crear lista
2. En bloque de canciones rápidas
3. Usar tab **Biblioteca**
4. Solo ve canciones marcadas como "Fast/High-Energy"
5. Agregar las que quieras

---

**¿Preguntas?** Todo el diseño está pensado para maximizar productividad y minimizar frustración. Si algo no es claro, revisa los otros documentos de ayuda en el repositorio.
