# Traza · Organizador independiente de matrícula

Aplicación estática y gratuita para organizar horarios publicados por la UTP. No pertenece a la Universidad Tecnológica de Panamá y no realiza matrículas, consulta cupos, comprueba prerrequisitos ni garantiza elegibilidad académica.

<!-- manual:start -->
## Manual de usuario

Traza ayuda a planificar tu matrícula: compara grupos, genera horarios compatibles y reúne los códigos de hora que debes introducir en el sistema oficial. No realiza la matrícula ni consulta cupos o prerrequisitos.

### 1. Descarga tus horarios en el portal UTP

Entra a https://matricula.utp.ac.pa/ y busca Horario de grupo. Selecciona un grupo y descarga su PDF. Repite la descarga uno a uno con los demás grupos que quieras comparar, del mismo período académico. Después carga esos archivos juntos en Traza: así agilizas la comparación sin revisar cada combinación a mano.

Conserva los PDFs originales para comprobar cualquier dato. Puedes reunir grupos de distintas carreras o facultades; el planificador no mezclará períodos incompatibles.

### 2. Inicio

Desde Empezar con mis PDFs comienza una planificación nueva. Desde Abrir mis favoritos recupera un horario que ya guardaste, sin volver a cargar sus PDFs.

### 3. Documentos

Pulsa Seleccionar documentos PDF o JSON y elige tus PDFs. Puedes cargar hasta 70 por operación, con un máximo de 30 MB y 100 páginas por PDF. Espera a que termine el procesamiento.

Si un documento es escaneado, tiene un formato desconocido o está incompleto, aparecerá una advertencia. No se inventan las clases faltantes. También existe importación estructurada para casos que requieran preparación manual.

### 4. Revisión

Compara la tabla con tus PDFs: materia, código de asignatura, código de hora, grupo, profesor, día, horas y laboratorio. Cada opción conserva su documento y página.

Corrige los campos o las sesiones cuando sea necesario y confirma su revisión. Los registros incompletos o inválidos no se utilizan para generar horarios. La confirmación en lote sirve para las opciones completas de la vista actual.

### 5. Materias

Busca por nombre o código y selecciona lo que deseas cursar. Marca como indispensable aquello que debe aparecer en todas las combinaciones.

Puedes ordenar profesores y grupos preferidos. Esas preferencias ayudan a ordenar los resultados; las exclusiones y las opciones marcadas como obligatorias sí restringen la búsqueda. Los laboratorios alternativos se evalúan automáticamente junto con todas las sesiones comunes de cada materia.

### 6. Preferencias

Indica entrada y salida deseadas, días libres, jornada, continuidad, horas libres y asistencia. Si borras una hora, dejas de establecer esa preferencia.

Por defecto son preferencias flexibles. Activa explícitamente las casillas correspondientes si deben ser obligatorias. El tiempo mínimo de traslado es opcional y comienza en cero: dos clases que terminan y comienzan a la misma hora son compatibles si no se superponen.

### 7. Combinaciones

Genera la búsqueda y espera su estado. Los horarios con más materias aparecen primero; después se consideran tus profesores, grupos y preferencias horarias. Puedes filtrar por cantidad, buscar y recorrer las páginas de resultados.

Una página de veinte resultados no es un límite de soluciones. Completada significa que terminó la exploración del conjunto revisado bajo tus restricciones. En proceso o Incompleta significa que todavía no puedes asumir que están todas las alternativas. Puedes cancelar una búsqueda.

Si cambias materias, preferencias o datos, los resultados anteriores se invalidan y al volver a combinaciones se calcula una búsqueda nueva.

### 8. Horario

Abre Ver horario para revisar el calendario semanal y sus sesiones, en formato AM/PM. Selecciona un bloque para ver profesor, aula, grupo, laboratorio y código de hora. En celular desplaza el calendario horizontalmente.

Usa la flecha Volver a combinaciones para explorar otra alternativa. Puedes copiar los códigos, descargar un resumen e imprimir. Introduce los códigos manualmente en el sistema oficial y comprueba allí los cupos y requisitos.

### 9. Mis favoritos y reemplazos

En un horario escribe un nombre opcional y pulsa Guardar como favorito. Espera la confirmación Tu horario ya está guardado. Después puedes abrirlo desde Mis favoritos.

Los favoritos se guardan en el navegador y dispositivo que estás usando. No se sincronizan entre equipos; borrar los datos del sitio o usar una sesión privada puede hacer que se pierdan. Descarga un respaldo y usa Restaurar un horario desde un respaldo cuando quieras recuperarlo. Al pasar de la web local a GitHub Pages también debes restaurar ese respaldo.

Si un grupo se queda sin cupo, abre tu favorito, marca la materia afectada y pulsa Buscar reemplazos sin cambiar las demás. Puedes marcar varias. Los códigos, profesores y laboratorios no marcados quedan fijos. Los reemplazos se comprueban juntos y se ordenan por las preferencias guardadas.

Abre un reemplazo y pulsa Usar y guardar este reemplazo para adoptarlo. Puedes repetir el proceso si otra materia se queda sin cupo. Los códigos agotados se recuerdan; Restablecer códigos marcados sin cupo permite corregir esa indicación. En Buscar otras materias en los espacios liberados puedes buscar asignaturas diferentes de la oferta guardada.

El catálogo del favorito es una copia de la oferta revisada, no información actualizada de cupos. Si no existe reemplazo bajo esas condiciones se indicará, sin cambiar silenciosamente las otras materias.

### 10. Diagnóstico

Esta sección explica choques concretos, restricciones y el máximo comprobado de materias cuando la búsqueda termina. Las alternativas analizan los cambios que autorices; no retiran silenciosamente materias indispensables ni garantizan cupos.

### 11. Borrar la sesión y volver al manual

Borrar sesión conserva tus favoritos y elimina los documentos y resultados de la planificación abierta. Quitar favorito elimina el plan seleccionado. Exporta antes los datos corregidos o un respaldo que quieras conservar.

El botón Leer manual del pie de página muestra este manual del README. Volver a la página anterior te devuelve a la sección donde estabas sin modificar tu planificación.
<!-- manual:end -->

## Ejecutar

Requiere Node.js 24 y npm. Desde esta carpeta:

```sh
npm ci
npm run dev
```

Abre la dirección local que imprime Vite. Para comprobar el proyecto:

```sh
npm test
npm run build
npm run preview
```

`dist/` contiene la web estática. No abras `index.html` con `file://`: los módulos y Workers necesitan HTTP o HTTPS. No se necesita `.env`, backend, base de datos en línea, cuenta estudiantil ni clave de API. `npm run format` aplica el formato del proyecto.

## Uso

1. Carga hasta 70 PDFs por operación con texto seleccionable, o importa un arreglo JSON preparado con el modelo documentado.
2. Contrasta cada opción con el documento original. La tabla conserva archivo y página. Corrige campos y sesiones con el formulario y confirma la revisión individualmente.
3. Selecciona asignaturas por código; marca las indispensables. Ordena profesores/grupos y separa preferencias de exclusiones o restricciones obligatorias.
4. Configura horario, días y traslado. El traslado predeterminado es **cero**; las pausas de cinco minutos son una preferencia de desempate, no un margen obligatorio.
5. Genera combinaciones. La búsqueda corre en un Worker y guarda bloques en IndexedDB. Se pueden consultar todos los resultados guardados en páginas de veinte; veinte es el tamaño de página, no un límite de soluciones.
6. Abre cualquier combinación para ver calendario, detalles, códigos, copiar, descargar o imprimir.
7. Consulta el diagnóstico y autoriza qué condiciones quieres analizar como flexibles. Las propuestas se comprueban con búsquedas separadas y no cambian silenciosamente tus condiciones originales.

Los favoritos guardan el horario, las preferencias y la oferta revisada en IndexedDB persistente; se abren desde **Mis favoritos** después de recargar. El resto de las elecciones se conserva al cambiar de combinación. El calendario muestra horas de 12 horas con AM/PM y una flecha para volver al explorador conservando su filtro. Cambiar materias, preferencias o datos invalida los resultados anteriores; al regresar a combinaciones se calcula una búsqueda nueva. Borrar una hora elimina esa preferencia o límite. Se mantienen en memoria durante la sesión; recargar la página las descarta. Exporta los datos corregidos para conservarlos. Al reimportarlos se exige una nueva confirmación de revisión.

## Favoritos y cambios durante la matrícula

1. En un calendario, escribe un nombre opcional y pulsa **★ Guardar como favorito**.
2. Abre **Mis favoritos**, elige el plan y marca uno o varios códigos que el sistema oficial haya indicado sin cupo.
3. Pulsa **Buscar reemplazos sin cambiar las demás**. El motor exacto mantiene fijos todos los componentes, docentes y códigos no marcados, excluye los Codhora agotados (incluidas sus letras de laboratorio) y comprueba conjuntamente los reemplazos. Mantiene las restricciones obligatorias del favorito.
4. Revisa un reemplazo y pulsa **Usar y guardar este reemplazo** para actualizar el plan. Puedes repetir el proceso; se recuerdan los códigos agotados. También puedes elegir otras asignaturas de la oferta guardada en los espacios liberados.
5. Descarga un respaldo JSON y restáuralo en la misma sección. Los favoritos son locales al origen, navegador y dispositivo; no se sincronizan. El modo privado, limpieza del sitio o expulsión del almacenamiento pueden borrarlos. Pasar de localhost a GitHub Pages exige restaurar el respaldo. Los proyectos bajo un mismo origen web comparten el límite de almacenamiento.

La oferta guardada es una instantánea, no una consulta actualizada de cupos. Los PDFs no se conservan. Cada favorito tiene un límite de 10 MB UTF-8; una escritura fallida se comunica y no reemplaza el plan anterior. **Borrar sesión** conserva favoritos; **Quitar favorito** elimina solo el seleccionado. No se modifica el sistema de matrícula oficial.

No se han implementado edición de preferencias dentro del favorito ni actualización automática de su oferta; crea otro favorito con la nueva oferta/configuración si necesitas cambiarlas.

## Interfaz y recursos visuales

Se separan claramente crear un plan y recuperar uno guardado. El guardado muestra estado en curso, confirmación inmediata, botón actualizado y acceso directo a favoritos; un error nunca se anuncia como éxito. Los reemplazos se ordenan con las prioridades docentes, grupos y preferencias horarias guardadas, sin eliminar alternativas compatibles. Los puntos de prioridad y el horario quedan visibles en cada reemplazo.

La interfaz usa tipografía local, contraste, jerarquía de acciones, navegación móvil por selector y movimiento reducido. El logo y favicon son el [PNG digital oficial de la UTP](https://utp.ac.pa/logos-para-medios-digitales), conservado sin alteraciones y empaquetado localmente. La aplicación mantiene el aviso de proyecto independiente; el recurso oficial no implica aval institucional.

## Formatos compatibles y límites de interpretación

Se reconocen dos familias de PDFs:

- **Portal de matrícula UTP:** cabecera `HORARIO DE CLASES DEL GRUPO`, nombres dentro de la cuadrícula y tabla `CODASIG` / `CODHORA`. Probado con los 64 archivos reales de Estudios Generales de Panamá: 67 páginas, 306 registros de matrícula, 407 opciones al explorar laboratorios y 1.636 sesiones físicas distintas; y con el lote local completo de 70 archivos, que incluye cuatro grupos de Sistemas y dos fuentes repetidas: 330 registros de matrícula, 431 opciones al explorar laboratorios y 1.756 sesiones físicas distintas. La tabla puede aparecer en una segunda página.
- **Veraguas:** el [PDF oficial de Ingeniería de Sistemas Computacionales, II 2026](https://ve.utp.ac.pa/sites/default/files/documentos/2026/pdf/horario_veraguas_ingenieria_de_sistemas_computacionales.pdf), con referencias como `5(T)/` y `5(L)/`, tabla inferior y pie de docentes de laboratorio. Sus 16 páginas y 93 opciones mantienen su prueba de regresión.

El lector usa coordenadas, ancho y alto de los elementos PDF.js. Conserva cada intervalo impreso, sus pausas, aulas y procedencia; no inventa horas continuas ni interpreta el documento como un texto corrido. En el portal recompone nombres partidos en líneas y separa aulas pegadas al siguiente componente.

Todas las opciones extraídas requieren revisión. Las subdivisiones A/B/C se exploran automáticamente como alternativas de laboratorio: cada variante conserva todas las sesiones comunes de teoría/laboratorio y todas las sesiones de una sola subdivisión, con el Codhora original. No se pide elegir laboratorio antes de buscar. El motor comprueba cada variante completa y las conserva como combinaciones distintas.

La confirmación en lote permite revisar las opciones completas de la vista actual; no confirma registros inválidos. Los grupos `1EG1018` y `1EG1047` publican Física II en su tabla sin sesiones ni profesor: se conservan como incompletos, no se les inventa un horario.

**No es un lector universal de PDFs UTP.** Un cambio de plantilla, escala, codificación o tablas requiere pruebas nuevas. Las páginas sin texto suficiente se señalan como posibles escaneados; no se hace OCR ni se envían documentos a servicios remotos. En Veraguas, las aulas múltiples por día y componentes cuya asociación no se puede demostrar siguen requiriendo corrección contra la fuente.

## Datos JSON

Un archivo contiene un arreglo de opciones completas. Ejemplo **sintético**, no extraído de un PDF:

```json
[
  {
    "code": "TEST-101",
    "name": "DATOS DE PRUEBA",
    "registration": "TEST-0001",
    "group": "TEST-A",
    "period": "II 2026",
    "campus": "VERAGUAS",
    "faculty": "",
    "career": "",
    "teacher": "Profesor de prueba",
    "sessions": [
      { "day": 0, "start": 480, "end": 525, "kind": "T", "teacher": "Profesor de prueba", "room": "TEST" }
    ]
  }
]
```

`day`: 0=Lunes a 6=Domingo. `start`/`end`: minutos enteros desde medianoche; el final es exclusivo. Una clase que cruza medianoche debe representarse en dos sesiones de días diferentes. El período se compara por su texto: usa una representación uniforme, por ejemplo `II 2026`, y revísala al combinar fuentes. El código de asignatura es la identidad académica; se presupone que identifica la misma asignatura entre los documentos cargados.

Importar JSON no permite saltarse la revisión. Puede conservar opciones incompletas o con subdivisiones pendientes para corregirlas, pero no se pueden confirmar ni usar en la búsqueda mientras sigan incompletas. Los identificadores internos se regeneran por conjunto cargado y no son claves universitarias. El archivo JSON no debe contener datos personales ni credenciales.

## Motor exacto

Para cada asignatura, el backtracking visita cada opción permitida y una rama de omisión solo si es opcional. Rechaza períodos distintos, superposiciones de **cualquier** sesión y traslados insuficientes cuando se configuraron. Sedes diferentes están permitidas: el estudiante debe elegir un traslado realista.

Dos sesiones del mismo día chocan si `inicioA < finB && inicioB < finA`. Una opción incluye juntos sus componentes obligatorios. El motor no busca teoría y laboratorio por separado sin una opción completa validada.

Se ordenan las asignaturas por obligatoriedad y cantidad de opciones. El descarte temprano solo elimina ramas imposibles. No hay aleatoriedad, poda por conveniencia ni recorte top-k. Se conservan todos los subconjuntos no vacíos compatibles, incluidas las alternativas con menos materias. Dos registros se deduplican solo si coinciden código, Codhora, grupo, período, sede, profesores y sesiones; se conserva la procedencia de ambos.

La ordenación predeterminada es lexicográfica: cantidad de asignaturas, prioridad de profesores, grupos preferidos, penalización horaria, horas libres/continuidad y días de asistencia si se solicitó. Una preferencia secundaria no adelanta una combinación con menos materias. Las prioridades de profesor aportan `n - posición` puntos por profesor distinto de cada asignatura.

El tiempo y el número de resultados son exponenciales en el peor caso. Los resultados se guardan progresivamente en disco local; el Worker espera confirmación del bloque escrito antes de producir el siguiente. El navegador puede agotar cuota, memoria o tiempo: se informa **incompleta**, sin prometer exhaustividad. No se muestra un porcentaje ficticio: se cuentan nodos explorados y resultados guardados. Filtra materias antes de otra búsqueda si el dispositivo no soporta el volumen. Los filtros del explorador solo consultan resultados ya generados.

«Completada» prueba exhaustividad sobre **los datos revisados y restricciones de esa búsqueda**, no sobre la oferta académica real completa de la UTP. «Máximo verificado» se usa únicamente al terminar. La opción vacía no se muestra porque no representa una matrícula.

## Diagnóstico

Se muestran parejas concretas con intervalos incompatibles, y se diferencia eso de la incompatibilidad de todas las parejas permitidas entre dos asignaturas. Una búsqueda exhaustiva determina el máximo bajo las condiciones actuales. Una indispensable sin opciones mantiene la búsqueda sin solución; nunca se retira automáticamente.

Las alternativas analizan un cambio individual por escenario: profesores/grupos obligatorios, una exclusión de profesor/grupo, límites de entrada/salida o un día libre. Se mantienen las indispensables y el traslado. Un testigo con todas las materias demuestra el máximo de ese escenario; de lo contrario se agota la búsqueda. Solo se sugiere una mejora si existe un horario completo verificado para ella.

**Límite avanzado pendiente:** no se calculan todos los conjuntos mínimos de varias restricciones ni núcleos globales mínimos de incompatibilidad. No encontrar una mejora con un cambio individual no demuestra que varios cambios no puedan mejorarla. La comparación manual entre dos búsquedas tampoco demuestra causalidad o minimalidad.

## Seguridad y privacidad

- Archivos en memoria; ningún upload a servidores. PDF.js y ambos Workers se empaquetan localmente, sin CDN ni APIs pagadas.
- IndexedDB almacena resultados temporales locales, aislados por pestaña. Se intenta eliminarlos al cerrar/navegar fuera; un cierre abrupto puede dejar residuos. Usa «Borrar datos locales» antes de salir o borra el almacenamiento del sitio en el navegador si necesitas una limpieza completa. No se promete borrado forense.
- Límites explícitos de importación: 70 archivos por operación; PDF 30 MB y 100 páginas por archivo; JSON 10 MB y 10 000 registros. Se rechaza el exceso con mensaje, sin recortar datos silenciosamente. Son límites iniciales de recursos, no capacidades medidas de todos los móviles.
- Texto renderizado por React, sin HTML generado desde PDFs. Validación estructural, intervalos enteros, bloqueo de registros inválidos y confirmación manual obligatoria.
- CSP incluida en el HTML de producción; sin evaluación de scripts PDF. No se solicitan contraseñas, cédula, correo ni tokens universitarios.
- Mantén las dependencias actualizadas y revisa `npm audit`.

## Verificación reproducible y estado

`npm test` cubre conflictos, laboratorios, deduplicación, indispensables, máximo, preferencias, comparación con fuerza bruta, diagnóstico, IndexedDB y el PDF oficial de 16 páginas. Para verificar Workers e IndexedDB reales: inicia `npm run dev`, abre `/tests/browser.html` y pulsa «Ejecutar verificaciones». Esta página usa datos sintéticos identificados y la muestra oficial; no se incluye en la web de producción.

## Estructura

```text
src/
  favorites.ts              favoritos persistentes y reemplazos
  FavoritePanel.tsx          plan de matrícula y búsqueda de reemplazos
  FavoriteSave.tsx           guardado con confirmación inmediata
  theme.css                 identidad visual y adaptación móvil
  model.ts                  datos, validación y deduplicación
  parser.ts                 adaptador de Veraguas por coordenadas
  portal-parser.ts          cuadrícula nominal del portal y tablas multipágina
  document-parser.ts        selección de adaptador por documento
  pdf.ts                    lectura PDF.js en el navegador
  engine.ts                 restricciones, backtracking y métricas
  search.worker.ts          enumeración progresiva con backpressure
  store.ts                  IndexedDB y paginación ordenada
  alternatives.ts           escenarios de cambio individual
  alternatives.worker.ts    comprobación exacta de propuestas
  main.tsx                  arranque React
  App.tsx                   flujo por pasos e invalidación de resultados
  TimeInput.tsx             edición y borrado de horas
  request.ts                instantánea independiente de cada búsqueda
  search-controller.ts      ciclo de Worker, cancelación y escrituras
  use-schedule-search.ts    conexión del controlador con React
  Calendar.tsx              calendario con intervalos reales
  SessionEditor.tsx          correcciones por sesión
  PreferencePicker.tsx      selección y prioridad sin escribir nombres
  AlternativePanel.tsx      autorización y visualización del diagnóstico
  style.css                 interfaz adaptable e impresión
tests/                      pruebas y muestra oficial con procedencia
.github/workflows/pages.yml  comprobaciones y despliegue
```
