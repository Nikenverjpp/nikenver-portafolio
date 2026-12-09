# Diseño: actualización de tecnologías, IA y protagonismo de proyectos

Fecha: 2026-12-09

## Objetivo

Actualizar el portafolio para reflejar el stack reciente utilizado en Colegio Gonzaga, incorporar Codex y Kimi a las herramientas de IA, dar más protagonismo a Subladmin y Tienda Sublimax que a Axsence y modernizar las capturas cuando sea posible sin degradar la evidencia disponible.

## Alcance

### Contenido bilingüe

- Actualizar `home.role` y el stack visible de portada para incluir Next.js y NestJS junto a Angular, sin borrar la experiencia existente con Laravel en la biografía y los casos de estudio.
- Reescribir los párrafos de la biografía en español e inglés:
  - Gonzaga: destacar Next.js, React, NestJS y MongoDB, además de Laravel y Angular. Presentarlos como tecnologías, no como lenguajes indiscriminadamente.
  - Sublimax: presentar Subladmin y Tienda Sublimax como el producto y la operación principal; reducir Axsence a una mención breve.
  - IA: añadir Codex y Kimi a Claude Code, Antigravity, GitHub Copilot y Cursor. Mantener la atribución de arquitectura, revisión y decisiones a Nikenver.
- Añadir Codex y Kimi al grupo visible de herramientas en `skills.data.ts`.
- Actualizar la respuesta de FAQ sobre IA en español e inglés.
- Reforzar la experiencia de Gonzaga en `experiences.data.json` con React y MongoDB, sin cambiar fechas, atribuciones ni datos verificables.

### Jerarquía de proyectos

- Mantener Subladmin en el primer lugar y Tienda Sublimax en el segundo.
- Quitar `is_featured` de Axsence; conservar su página de caso completa y sus enlaces.
- Dejar Donaciones Gonzaga como tercer proyecto de portada mediante sus campos existentes `is_featured: true` y `sort_order: 4`.
- No modificar el componente de tarjetas ni crear un diseño nuevo: el mecanismo actual de portada ya produce la jerarquía requerida.

### Capturas

- Sustituir `sublimax-catalogo.webp` y `axsence.webp` por capturas reales y actuales de sus páginas públicas, optimizadas en WebP y con las mismas rutas para no alterar referencias.
- Conservar copias de respaldo de las imágenes anteriores dentro del workspace durante el trabajo; no entregarlas como nuevas capturas ni dejar artefactos temporales en `public`.
- No sustituir `subladmin.webp` por la pantalla pública de login: sería una regresión frente a la captura actual de pedidos. Para renovar el interior se necesita una captura aportada por el propietario o acceso de demostración.
- Revisar que las capturas nuevas no expongan datos personales, pedidos reales ni información privada.

## Fuera de alcance

- No rediseñar la portada ni las tarjetas.
- No renovar otros proyectos ni sistemas privados.
- No modificar el CV ni las correcciones ya existentes en `cv-pdf.service.ts` y sus pruebas.
- No cambiar métricas, resultados, fechas, contribuciones o afirmaciones técnicas no solicitadas.
- No hacer commits ni publicar cambios.

## Manejo de errores y limitaciones

- Si una página pública no carga, exige autenticación o muestra datos sensibles, conservar su captura anterior y registrar la limitación en la entrega.
- Si una captura nueva tiene peor encuadre o legibilidad que la anterior, no sustituirla.
- No usar imágenes generadas como si fueran capturas reales.

## Verificación

- Añadir una prueba de regresión que compruebe que los tres primeros destacados son Subladmin, Tienda Sublimax y Donaciones Gonzaga, y que Axsence no está destacado.
- Ejecutar las pruebas completas y el build del frontend.
- Revisar visualmente portada y Sobre mí en escritorio y móvil, en español; comprobar también el cambio de idioma para evitar textos ausentes.
- Confirmar que las imágenes nuevas existen, mantienen sus rutas y se ven correctamente recortadas en las tarjetas.
- Detener cualquier servidor temporal antes de entregar.

## Criterio de aceptación

La portada muestra Subladmin, Tienda Sublimax y Donaciones Gonzaga en ese orden; los textos bilingües incluyen Codex y Kimi y dan más peso a las tecnologías recientes de Gonzaga; Axsence permanece accesible sin ocupar un destacado; Tienda Sublimax y Axsence tienen capturas actuales si las páginas públicas lo permiten; las pruebas y el build pasan.
