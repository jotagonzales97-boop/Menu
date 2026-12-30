# Reglas de diseño de Me Gusta Sucre

Todo lo nuevo que se haga en la página sigue este documento: una pantalla, un botón, un aviso, lo que sea.
**La carta digital (`/menu`) queda fuera**: tiene su propio diseño y no se toca.

## La idea

La página está hecha de tres cosas de Sucre, y no hace falta ninguna más:

1. **La tela jalq'a.** Lo que se toca es tela tejida: negro y rojo, con animales.
2. **La piedra colonial.** Lo que enmarca (fotos, barras, nichos) es arco, portal o cornisa.
3. **La chinchilla.** Es quien acompaña: corre, se sienta, se hace bolita, espera en la puerta.

Si algo nuevo no se puede contar con una de las tres, primero se busca cómo; no se inventa un cuarto estilo.

## Colores

Solo los de `src/config/theme/tokens.ts`: rojo, rojo oscuro, negro, gris de tarjeta, blanco y rosado claro.

- Una pantalla tiene **un** botón rojo principal. Lo demás va en negro, blanco o rosado.
- El rojo dice "esto es lo importante" o "esto está elegido". No es adorno de fondo.
- Nada de colores nuevos, degradados de colores ni brillos.
- El café usa su tela marrón y la escuela su rosado; no se mezclan con las demás páginas.

## Las telas

Están en `src/config/loom.ts` y se usan en CSS como un fondo: `background: var(--scene-red)`.

| Tela | Para qué |
|---|---|
| `--scene-red` | Botón principal, lo elegido |
| `--scene-dark` | Botón secundario sobre negro |
| `--scene-white` | Botón secundario sobre foto o negro |
| `--scene-blush` | Botón suave, casi siempre sobre blanco |
| `--scene-cafe` | Solo en la página del café |
| `...-wide` (`--scene-red-wide`, `--scene-dark-wide`) | Paneles grandes: tarjetas, cifras, planes |
| `...-knot` (`--scene-red-knot`, `--scene-dark-knot`) | Botones cuadrados o redondos solo con ícono |
| `--scene-more`, `--scene-less` | El más y el menos (ya vienen en `Step`) |
| `--scene-border` | Franja de rombos al pie de un panel o de una cifra |
| `--scene-ribbon` | Cinta de la que cuelgan cosas |
| `--scene-edge` | Orilla de una tela que se abre |
| `--scene-condor` | El cóndor grande: solo cuando algo se guarda o se envía |
| `--scene-sign-...` | Un signo suelto: corazón, visto, luna, olla, alas, rombo, estrella |

- El dibujo va **debajo** de las letras y en voz baja. Si cuesta leer, se quita el dibujo, no la letra.
- Lo tejido es lo que se toca o lo que celebra. Un texto largo va sobre fondo liso.
- Sobre rojo se escribe `--scene-living: var(--color-brand-black)`, para que la parte viva del ícono no se pierda.
- Un animal nuevo se dibuja punto por punto en `figures` (`config/loom.ts`), sacado de los tejidos de la marca.

## Piezas ya hechas

Antes de crear algo, mirar aquí. Están en `src/shared/loom/pieces.tsx`, salvo donde se dice.

| Hace falta | Se usa |
|---|---|
| Botón | clases `hm-btn` con `hm-btn--brand`, `--black`, `--ghost` o `--cafe`; en los paneles, `pn-btn` y `pn-btn--red` |
| **Más y menos** | `Step` (con `less` para el menos). Siempre tejidos, nunca un "+" escrito |
| Sí o no | `Switch`: la chinchilla rueda hecha bolita. Nunca una casilla |
| Un número que importa | `Figure`: números de la marca que giran como carretes |
| Cuánto falta, qué parte va | `Woven`: tela que se va tejiendo y ella encima |
| Aviso de algo que pasó | `Hanging`: cuelga de dos hilos (`bad` si salió mal) |
| Salir | `ExitButton`: puerta colonial que se abre |
| La chinchilla | `Chin` (`sit`, `run`, `sleep`): solo líneas, transparente |
| Desplegable | clase `pn-fold` con su nicho `pn-fold__nook`: tela doblada que cae por pliegues |
| Elegir entre varios | `Choice` (`shared/listings/Fields.tsx`) |
| Filtros de una galería | etiquetas que cuelgan de la cinta (`sh-groups`, `modules/shop/shop.css`) |
| Grupos con foto | arcos con foto y banderita en el elegido (`Groups`, `shared/listings/Filters.tsx`) |
| Buscar | `Search`: el ojo de rombo y las letras que se cosen |
| Ventana encima | `Sheet` (`shared/listings/Card.tsx`), con su cerrar de dos agujas |
| Cómo llegar | `GoButton` (`shared/listings/Way.tsx`) |
| Formulario largo | una pregunta por pantalla, camino de nudos y lo que se crea a la vista (`modules/join/Create.tsx`) |
| Barra de un panel | `AppShell` (`shared/brand/AppShell.tsx`): arcada blanca y ella en la cornisa |

Si una pieza de un módulo hace falta en otro, se pasa a `src/shared`; no se copia.

## Íconos

En `src/config/icons.ts`. Todos con la misma mano:

- Cuadro de 32 por 32, macizos, solo líneas rectas, con el dibujo **cortado** dentro, como el logo.
- Una sola parte pequeña viva, en rojo, que se mueve a su manera al tocar.
- Nada de emojis, íconos de línea fina ni bibliotecas de íconos.

## Letras y números

- Títulos: la letra de la marca, cortos, con la segunda mitad en rojo. De 28 px para arriba.
- Lo que se lee (frases, etiquetas, botones, fichas): la letra normal, de 13 px para arriba.
- Cifras sueltas: números de la marca. Precios, horas y teléfonos dentro de una frase: letra normal.

## Fotos y piedra

- Las fotos de la ciudad van en los portales de piedra de los dueños (`Portal`). El más común es el blanco (`recoleta`).
- Las fotos pequeñas van en un arco: redondo arriba y casi recto abajo.
- La tarjeta que se desliza conserva sus esquinas en escalera.
- Una foto que no es del lugar lo dice. No se inventan fotos, precios ni cifras.

## Movimiento

- Se mueve lo que se toca, una vez y corto: de 0,2 a 0,5 segundos. Solo lo que se celebra (guardar, enviar) llega a 1.
- La tela se teje (a pasos), el hilo rebota, la piedra no se mueve.
- Nada parpadea ni gira sin parar.
- La chinchilla aparece **una vez** por pantalla, dos como mucho. Nunca tapa letras ni botones.
- Quien pidió menos movimiento en su aparato lo ve todo quieto.

## Que no pese

- La tela es un dibujo pequeño que se hace una vez y el navegador repite. No se suben fotos de tela.
- Solo se animan `transform`, `opacity` y `clip-path`. Nada de un `canvas` por botón ni bibliotecas de animación.
- La onda de puntadas al tocar es una sola para toda la página (`shared/loom/touch.ts`): un botón nuevo no necesita nada.
- `npm run budget` tiene que pasar.

## Lo que no se hace

- Bordes punteados.
- Pantallas cargadas: si algo estorba, se esconde hasta que haga falta (los grupos se van mientras se escribe).
- Tarjetas dentro de tarjetas, sombras de colores, vidrio borroso.
- Cambiar la barra de abajo de "Qué hacer en Sucre", ni los portales.
- Botones de menos de 44 px.

## Antes de dar algo por terminado

1. ¿Usa las piezas de la tabla, y no una copia?
2. ¿Hay un solo botón rojo principal?
3. ¿Se lee todo, también encima de la tela?
4. ¿Entra en un celular de 360 px sin moverse a los lados?
5. ¿El texto está en español y en inglés?
6. ¿Funciona con el teclado y con el movimiento apagado?
7. ¿Pasa `npm run check`?
8. ¿La carta digital quedó igual?
