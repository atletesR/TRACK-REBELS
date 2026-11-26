---
name: interface-motion
description: 'Diseña o mejora interfaces frontend de Track Rebels con jerarquía visual clara y motion de producto intencional. Úsala para pantallas React, interacciones, transiciones, microanimaciones, responsive y accesibilidad; toma como referencia general el enfoque de motion asociado a Emil Kowalski, sin imitar interfaces concretas.'
argument-hint: 'Describe la pantalla o interacción que quieres diseñar'
---

# Diseño de Interfaz y Motion

Aplica estas pautas al crear o modificar la interfaz de Track Rebels. La referencia a Emil Kowalski es de principios generales de motion de interfaz, no una instrucción para copiar diseños, código o composiciones de terceros.

## Procedimiento

1. Lee la pantalla, los componentes vecinos y los estilos existentes antes de cambiar algo. Conserva la identidad visual de Track Rebels salvo que el usuario pida rediseñarla.
2. Define qué acción o información debe destacar. Usa una jerarquía legible, controles familiares y estados claros para reposo, hover, foco, pulsación, deshabilitado, carga, éxito y error cuando correspondan.
3. Haz que cada animación comunique una respuesta, una transición o una relación espacial. Si no ayuda a entender la interfaz, omítela.
4. Implementa el cambio con las herramientas ya disponibles: Tailwind para estilos, `motion/react` para secuencias o transiciones entre vistas, y CSS para respuestas sencillas.
5. Comprueba que el resultado funciona con teclado, en móvil y con movimiento reducido. Ejecuta `npm run lint` y `npm run build` desde `frontend/`.

## Dirección Visual

- Mantén el lenguaje visual, colores y componentes existentes; introduce un cambio de dirección solo cuando la petición lo requiera.
- Prioriza contenido y tareas reales de atletas y entrenadores. Evita pantallas genéricas, decoración sin función y texto que explique cómo usar controles evidentes.
- Mantén contraste legible, espaciado consistente, controles con áreas de interacción suficientes y estados de foco visibles.
- Revisa anchos estrechos y contenido dinámico para prevenir recortes, desbordamientos y solapamientos.

## Motion

- Usa movimiento breve y preciso para confirmar acciones y guiar la atención, no para competir con el contenido.
- Como punto de partida, usa transiciones de 120–220 ms para respuestas pequeñas y 180–320 ms para cambios de estado; reserva duraciones mayores para transiciones de pantalla que realmente las necesiten.
- Prefiere entradas con desaceleración y salidas rápidas. Usa resortes solo cuando aporten sensación física y evita rebotes o desplazamientos exagerados.
- Anima principalmente `transform` y `opacity`. Evita animar propiedades que fuercen recálculos de layout si una transformación logra el mismo resultado.
- No agregues movimiento automático, repetitivo o puramente ornamental. No bloquees una acción esperando a que termine una animación.
- Respeta `prefers-reduced-motion`; elimina o reduce desplazamientos y escalas cuando el usuario haya solicitado movimiento reducido.
- Evita `transition-all` cuando puedas declarar las propiedades que realmente cambian.

## Validación

- Ejecuta `npm run lint` y `npm run build` desde `frontend/` después de cambios de interfaz.
- Si hay navegador disponible, comprueba la pantalla en escritorio y móvil y revisa que las interacciones y estados animados no se solapen ni desplacen el contenido inesperadamente.
