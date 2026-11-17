# Muestra oficial usada en las pruebas

`utp-veraguas-2026.pdf` es una copia de prueba del documento público de la Universidad Tecnológica de Panamá:

https://ve.utp.ac.pa/sites/default/files/documentos/2026/pdf/horario_veraguas_ingenieria_de_sistemas_computacionales.pdf

Descargado el 15 de noviembre de 2026 (America/Panama). 16 páginas, 93 167 bytes. SHA-256:

`668ef58fc245e539891a3e0aae8606c6cda9049125fe4b3dcdbc067adf96406c`

Se conserva como fixture para detectar regresiones de coordenadas. No se incluye en `dist` ni se carga automáticamente en la aplicación pública. La autoría del documento corresponde a su publicador; no se atribuye a Traza ni se garantiza la vigencia de su oferta. Las 93 opciones extraídas se mantienen pendientes de revisión.

## Coordenadas del portal de matrícula

`portal-coordinates.json` deriva de los 64 PDFs de horarios de grupos descargados mediante la sesión del usuario el 16 de noviembre de 2026: 67 páginas, facultad de Estudios Generales, sede Panamá, II-2026. Contiene textos y coordenadas necesarios para pruebas reproducibles; los correos electrónicos se eliminaron. No contiene cuentas, cookies, credenciales ni URLs de sesión. Los PDFs originales permanecen en la carpeta local `test/` y no se incluyen en `dist` ni se publican automáticamente. Los datos académicos corresponden a sus documentos de origen y no garantizan oferta vigente ni cupos.

`portal-additional-coordinates.json` contiene las coordenadas de seis PDFs anteriores conservados por el usuario: cuatro grupos de Sistemas y dos grupos repetidos de Estudios Generales. Se eliminaron los correos; se usan para verificar el lote real de 70 archivos y la deduplicación entre fuentes.
