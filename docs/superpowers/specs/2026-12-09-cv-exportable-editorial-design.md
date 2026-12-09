# Diseño: CV exportable editorial, formal y minimalista

Fecha: 2026-12-09

## Objetivo

Rediseñar el PDF descargable del portafolio para que presente una imagen seria, formal, moderna y organizada, sin perder contenido útil, enlaces ni compatibilidad con lectura automatizada. Incluir la foto existente de Nikenver en tamaño discreto y conservar “Vehículo propio”.

## Enfoque elegido

Usar una composición editorial de una sola columna, con encabezado de dos zonas: identidad y contacto a la izquierda, fotografía pequeña a la derecha. No usar barra lateral, tarjetas decorativas, iconos, gráficos de competencias ni fondos de color.

La lectura principal seguirá este orden:

1. Identidad y contacto.
2. Perfil profesional.
3. Experiencia profesional.
4. Proyectos.
5. Stack tecnológico.
6. Cursos y diplomados.

## Diseño visual

- Página A4, fondo blanco y márgenes regulares de aproximadamente 15 mm.
- Roboto como fuente única, con pesos y tamaños para crear jerarquía.
- Nombre en azul oscuro; especialidad y títulos de sección con un acento verde azulado sobrio.
- Texto principal en gris oscuro y metadatos en gris medio.
- Títulos de sección acompañados por una línea fina; sin cajas ni sombras.
- Texto alineado a la izquierda por defecto para evitar espacios irregulares y facilitar la lectura de URLs.
- Cuerpo legible, interlineado moderado y separación consistente entre entradas.
- Fotografía cuadrada de aproximadamente 26 mm, sin recortes ni filtros adicionales.
- Pie de página con “Nikenver Pulgar · CV” y numeración actual/total.
- Metadatos de título, autor, asunto y palabras clave.

## Contenido

- Mantener los párrafos bilingües actuales del perfil y las tecnologías recientes.
- Mantener todas las experiencias y todos los proyectos, con la misma estructura por proyecto.
- Conservar las correcciones existentes: empresa, fecha, descripción, stack, enlaces completos clicables, fallback de URL y mensaje cuando no existe enlace público.
- Usar la especialidad actual “Angular, Next.js y NestJS en producción” y su traducción inglesa.
- Mantener ubicación, trabajo remoto e inglés.
- Añadir un bloque breve de información adicional: “Trabajo remoto · Inglés básico · Vehículo propio”, con equivalente inglés.
- No incluir en el PDF edad, paternidad, afición al fútbol ni preferencia por Real Madrid. La experiencia como asesor olfativo permanece donde ya es profesionalmente relevante.
- No inventar métricas, credenciales, certificaciones ni resultados.

## Arquitectura técnica

- Mantener `CvPdfService.download(locale)` como interfaz pública.
- Cargar `/img/nikenver-pulgar.webp` al descargar, convertirla a PNG de 320 × 320 píxeles mediante canvas y pasar su data URL a `buildDocDefinition`.
- Añadir un parámetro opcional de fotografía a `buildDocDefinition`; las pruebas y el fallback sin foto seguirán siendo síncronos.
- Si la foto no carga o canvas no está disponible, generar el CV sin ella sin bloquear la descarga.
- Mantener la carga diferida de `pdfmake` y sus fuentes.
- Encapsular estilos y bloques repetibles dentro del servicio; no crear componentes Angular ni dependencias nuevas.

## Manejo de errores y paginación

- Proyectos y experiencias deben permanecer indivisibles cuando quepan en una página.
- No forzar un número de páginas ni reducir el cuerpo para comprimir el contenido.
- Integrar los títulos en el flujo normal del documento y comprobar visualmente que no queden aislados al final de una página.
- Evitar desbordamientos horizontales y mantener las URLs completas y funcionales; permitir que las líneas largas se ajusten sin superponerse.
- El fallo de la fotografía no debe impedir la exportación.

## Pruebas y verificación

- Conservar las pruebas existentes de enlaces y proyectos.
- Añadir pruebas para:
  - Inclusión de la foto cuando se proporciona su data URL.
  - Fallback sin foto.
  - Conservación de “Vehículo propio” y exclusión de los datos personales no profesionales.
  - Alineación izquierda, metadatos y numeración de páginas.
- Ejecutar primero las pruebas nuevas en rojo y después implementar.
- Ejecutar toda la suite y el build.
- Descargar el PDF real en español e inglés y revisar todas sus páginas renderizadas: encabezado, cortes, legibilidad, enlaces y ausencia de solapamientos.
- Detener cualquier servidor temporal y eliminar artefactos de prueba antes de entregar.

## Fuera de alcance

- No rediseñar la página web Sobre mí.
- No modificar el contenido de los datos de proyectos o experiencias.
- No añadir un editor de CV ni opciones de plantilla.
- No hacer commits ni publicar cambios.

## Criterio de aceptación

El CV descargado presenta una estética editorial sobria y moderna, con foto discreta, secciones claras, contenido íntegro, vehículo propio, URLs clicables, paginación correcta y ninguna superposición. Si la foto falla, el documento se genera correctamente sin ella. Las pruebas y el build pasan.
