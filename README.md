# Traza · Organizador independiente de matrícula

Aplicación web gratuita para planificar tu matrícula en la UTP: carga los PDFs de horarios, elige tus materias y obtén combinaciones sin choques, listas para copiar sus códigos.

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

Borrar sesión conserva tus favoritos y elimina los documentos y resultados de la planificación abierta; antes de borrar se pide confirmación. Quitar favorito elimina el plan seleccionado. Exporta antes los datos corregidos o un respaldo que quieras conservar.

El botón Leer manual del pie de página muestra este manual del README. Volver a la página anterior te devuelve a la sección donde estabas sin modificar tu planificación.
<!-- manual:end -->

## Qué documentos funcionan

- PDFs de **Horario de grupo** descargados del portal de matrícula de la UTP.
- PDFs de horarios de la sede de Veraguas con el formato de Ingeniería de Sistemas Computacionales.

Usa los PDFs originales, con texto seleccionable. Los documentos escaneados o con otro formato se señalan con una advertencia y sus datos deben revisarse a mano. Límites por carga: 70 archivos, 30 MB y 100 páginas por PDF.

## Privacidad

Todo se procesa en tu navegador: los PDFs no se envían a ningún servidor y no necesitas cuenta ni contraseña. Los favoritos se guardan solo en este navegador y dispositivo; descarga un respaldo si quieres conservarlos.

## Aviso

Traza es un proyecto independiente y no pertenece a la Universidad Tecnológica de Panamá. No realiza matrículas ni comprueba cupos, prerrequisitos o elegibilidad: verifica siempre los códigos en el sistema oficial. El logo de la UTP se usa tal como se publica en sus [recursos para medios digitales](https://utp.ac.pa/logos-para-medios-digitales) y no implica aval institucional.
