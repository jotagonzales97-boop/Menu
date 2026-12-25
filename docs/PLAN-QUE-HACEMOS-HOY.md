# Plan: unir "El Alma" y "¿Qué hacemos hoy?"

Fecha: 25 de diciembre de 2026. Estado: **construido**; falta lo que depende de los dueños (precios, horarios, consejos y los primeros negocios). Boceto en `design/alma-hoy/` (local).

## El problema

- Los 15 lugares de El Alma son los mismos 15 de Qué hacer. Hay dos buscadores, dos juegos de filtros y dos formas de guardar (corazón y "Mi ruta") para una sola lista.
- En compu, El Alma es una columna de celular en el centro, con los costados vacíos.
- Ninguna de las dos dice horario, precio, cuánto tiempo lleva ni qué tan lejos queda.
- El mapa de la ruta va siempre a pie, aunque haya una excursión a 70 km.
- La tarjeta de Maragua en El Alma lleva la foto de otro lugar.

## La idea

**Una sola página, "¿Qué hacemos hoy?", que se usa deslizando tarjetas.** La derecha arma la ruta, la izquierda pasa. El visitante entra sin saber qué hacer y sale con su día armado.

| Lo que pidieron los dueños | Cómo se cumple |
|---|---|
| Lo de Tinder se queda | Es el centro de la página |
| Las 4 puertas se quedan | La puerta El Alma abre esta página |
| Que se vea bien en compu y en celular | Dos diseños, no uno estirado |
| Lugares seguros para comer, de buen nivel | Comer entra en la misma baraja, con las estrellas del equipo |
| Ganar con otros negocios, los que pagan van antes | Tarjetas "Aliado" en la baraja, siempre con etiqueta |
| Llevar gente a la escuela, el hospedaje y el café | Son tarjetas "De la casa" dentro de Aprender, Dormir y Comer |
| Que sea liviana | Se borran dos pantallas y queda una |

## Qué muestra

**Compu (3 columnas, sin bajar la página)**
1. Izquierda: hora de Sucre, buscador y filtros.
2. Centro: la tarjeta grande. Se arrastra, se usan los botones o las flechas del teclado.
3. Derecha: toda la información de esa tarjeta y, debajo, la ruta que se va armando.

**Celular (una pantalla)**
1. Arriba: título, corazón con el número y una fila de categorías. Lo demás, dentro de "Filtros".
2. La foto casi a pantalla completa, con lo básico encima.
3. Tocar la tarjeta abre toda la información. El corazón abre la ruta.

**Botón "Tarjetas / Lista":** para quien prefiere mirar todo junto o ya sabe qué busca.

**Filtros, uno solo para todo:** Todo, Ver, Comer, Excursiones, Fiestas, Comprar, Dormir, Aprender · Ahora, Mañana, Tarde, Noche · Gratis, En familia.

## La información de cada lugar

| Dato | ¿Lo tenemos? |
|---|---|
| Qué es y por qué ir | Sí |
| Mejor hora | Sí |
| Gratis o de pago | En parte (precio exacto, no) |
| Cómo llegar en el mapa | Sí |
| Horario y días cerrados | Falta |
| Cuánto tiempo lleva | Falta |
| Cuánto se tarda desde la plaza | Falta |
| Qué llevar y dificultad (excursiones) | En parte |
| Consejo de los de aquí | Falta, lo dan los dueños |

Lo que no esté confirmado **no se muestra**. No se inventan precios ni horarios.

## Mi ruta

- Se ordena sola por hora: mañana, mediodía, tarde, noche. Se puede cambiar.
- Las excursiones van aparte, como "Otro día", y su mapa va en auto.
- Se abre en el mapa o se envía por WhatsApp. Queda guardada en el teléfono.
- Lo que alguien ya guardó no se pierde.

## Los negocios que pagan

- En una categoría, el que paga sale primero.
- En "Todo", una tarjeta de aliado cada cuatro. Si salieran todas al principio, la página parecería publicidad y la gente se iría.
- Siempre con la etiqueta "Aliado" o "Publicidad". Las estrellas no se venden.
- Se cuenta cuántos guardaron cada negocio. "40 personas te pusieron en su ruta" es lo que se le muestra para venderle el espacio. Para sumar a todos los visitantes hace falta el servidor.

## Qué pasa con lo demás

- **El Alma** (`/guide/alma`): lleva a la página nueva. Los enlaces viejos siguen funcionando.
- **Menú de arriba:** queda igual, con "Qué hacer".
- **Inicio, "Qué hacer en Sucre":** se achica a las 3 ideas de la hora y un botón. Las fechas pasan a Fiestas.
- **Inicio, "Un día en Sucre":** se queda. Guarda en la misma ruta.
- **"Acerca de Sucre":** se queda, detrás del botón de información.
- **Registro de negocios y panel:** siguen igual; se les agregan precio y "cuánto tiempo".
- **Menú digital:** no se toca.

## Orden de trabajo

1. **Una sola lista:** juntar los datos y agregar los campos nuevos, con sus pruebas.
2. **La baraja nueva** en celular y en compu, con filtros, información y lista.
3. **Mi ruta** ordenada por hora, con las excursiones aparte.
4. **Limpieza:** puerta, inicio, enlaces viejos, y borrar lo repetido.
5. **Detalles:** la chinchilla dormida cuando se acaban las tarjetas, huellitas al guardar.
6. **Prueba** a 360, 390, 768, 1280 y 1920 px, con teclado, con movimiento reducido y con internet lento.

**Está lista cuando** alguien que no conoce Sucre arma su día en menos de un minuto, en compu y en celular, sin ver dos veces lo mismo.

## Lo que falta de los dueños

1. Horario, precio y un consejo de cada uno de los 15 lugares.
2. Los primeros negocios que recomiendan, sobre todo para comer.
3. Una foto real de Maragua.
4. Después de esto: inglés. El público principal es extranjero y esta página está solo en español.
