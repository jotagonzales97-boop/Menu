# Plan: rediseño de Me Gusta Sucre

Fecha: 24 de diciembre de 2026. Sale de la reunión con los dueños y de revisar la página actual a 1440 px (compu) y 375 px (celular).

## La idea en una frase

Me Gusta Sucre es **el gancho**: enamora al viajero de Sucre y Chuquisaca, y lo lleva a la escuela, al hospedaje, al café y a los negocios aliados.

- **A quién le hablamos primero:** al extranjero que viaja o quiere aprender español. Después, al público latino y nacional.
- **De dónde sale la plata:** 1) escuela y hospedaje, 2) negocios aliados que pagan por aparecer, 3) ropa y recuerdos.
- **Cómo se diseña:** desde cero. Se rescata lo que gustó, no se copia la página anterior.

## Qué se queda, qué cambia, qué espera

| Parte | Decisión | Qué se le hace |
|---|---|---|
| Intro negra tipo cine | Se queda | Usa la chinchilla nueva |
| Chinchilla corriendo | Se queda, se corrige | Más chica, corre alrededor de las fotos y no las tapa; patas, lomo y cola nuevos |
| Chinchilla dormida | Se queda, se corrige | Se echa en una camita con tejido jalq'a |
| Las 4 puertas (Alma, Cocina, Crónicas, Carta) | Se quedan | Versión de compu de verdad; en celular se pulen |
| Tarjetas tipo Tinder (El Alma) | Se quedan | En compu, tarjeta y mapa lado a lado |
| Muestra de ropa | Se queda | Después pasa a ser tienda |
| Botones y tejido jalq'a | Se quedan | Son la identidad de la marca |
| Portada, cifras, hospedaje, reseñas, bloque de los 3 negocios | Se rediseñan | Ver "Nueva página de inicio" |
| Menú digital | En pausa | No se toca |
| Activities en Sucre | Primera versión hecha | `/explore` (qué hacer), `/join` (registro) y `/admin` (panel). Falta conectar el servidor |
| Recorrido 3D del hospedaje | Después | Primero video y fotos de la terraza |

## Lo que encontré en la página actual

1. **La chinchilla parece araña porque está hueca.** En la portada solo se dibujan sus líneas y la foto se ve a través del cuerpo. Además, al correr, la cola y las patas se separan. No se arregla moviendo valores: hay que rehacer el modelo.
2. **Las 4 páginas de la guía son de celular.** En compu quedan como una columna angosta en el centro.
3. **Las páginas de la marca están solo en español.** El menú tiene 5 idiomas, pero lo que ve el turista no. Es lo más urgente para el negocio.
4. **La escuela no tiene salida.** "Ver Cursos" lleva al contacto, no a la página de la escuela.
5. **El hospedaje sale dos veces** en el inicio, y las 4 puertas ocupan casi el 40 % del largo en celular.
6. **Google y WhatsApp no tienen qué mostrar:** falta descripción e imagen al compartir.
7. **La chinchilla pesa unos 780 KB** comprimida, más que cualquier foto de la página.

## La chinchilla nueva

Real en la forma y el movimiento; fiel a la marca en el dibujo. Sin pelo realista, porque ahí dejaría de ser el logo.

- **Cuerpo:** sólido, blanco por dentro, con los rombos, triángulos y espiral del logo sobre la piel.
- **Forma:** lomo curvo, ancas grandes, manos cortas, orejas grandes y cola unida al cuerpo.
- **Patas:** cuatro, con muslo, pie y dedos. Siempre pegadas al cuerpo y apoyando en el piso.
- **Correr:** se impulsa con las de atrás, vuela, cae con las de adelante. El lomo se dobla y la cola sigue el movimiento.
- **Vida:** respira, parpadea, mueve orejas y nariz, y a veces se para a mirar.
- **De perfil quieta tiene que calzar con el logo.** Esa es la prueba de que sigue siendo la marca.
- **Peso:** meta de 300 KB o menos.

**Portada:** mide más o menos un cuarto de lo que mide hoy y da vueltas alrededor de la foto, pasando por detrás y por delante del borde.

**Camita:** cojín redondo con tejido jalq'a rojo y negro. Entra saltando, da una vuelta, se enrosca, tapa la nariz con la cola y respira. El cojín se hunde un poco.

## Nueva página de inicio: "Un día en Sucre"

Hecha el 24 de diciembre. La página se recorre como un día: empieza de mañana en blanco y, al bajar, el fondo pasa por rosado, rojo y negro. Las huellitas de la chinchilla marcan el camino.

| # | Sección | Compu | Celular |
|---|---|---|---|
| 1 | **Portada**: "Ven por dos días, quédate un mes" | Tres arcos; la chinchilla corre alrededor de los tres | Un arco al centro y los otros asomando |
| 2 | **Las 4 puertas** | En fila; se abren al pasar el mouse | Se deslizan; se abre la del centro |
| 3 | **Un día en Sucre**: día 1, 2 o 3 | Foto, huellitas y texto, en zigzag | Huellitas a la izquierda |
| 4 | **Hospedaje**, de noche | La chinchilla dormida y los datos al lado | Uno debajo del otro |
| 5 | **Escuela**, a la mañana siguiente | Texto, foto y cifras | Foto, texto y cifras |
| 6 | **Café**: patio y cómo llegar | Foto y texto | Uno debajo del otro |
| 7 | **Ropa y recuerdos** | Igual que antes | Igual que antes |
| 8 | **Para negocios de Sucre** y contacto | Tejido con la invitación | Igual |

Las reseñas ya no van juntas: cada una está al lado de su negocio. Faltan el mapa y los recomendados, que dependen de la lista de los dueños.

Cada negocio propio se puede **apagar o mover desde un solo lugar**, sin rehacer la página (`src/config/home.ts`).

## Las 4 puertas en los dos formatos

| Puerta | Compu | Celular |
|---|---|---|
| **El Alma** | Filtros a la izquierda, tarjeta al centro, guardados y mapa a la derecha. También con las flechas del teclado | Igual que hoy, con menos botones arriba para que la foto sea más grande. Se une con "Qué hacer": ver `docs/PLAN-QUE-HACEMOS-HOY.md` |
| **La Cocina** | Carta abierta de dos hojas: platos a un lado, historia del plato al otro | Una hoja, como hoy. Cada plato dice dónde comerlo con confianza |
| **Crónicas** | Libro abierto de dos páginas | Una página por vez, como hoy |
| **La Carta** | Carta con sobre y fotos sobre la mesa | Como hoy, con letra más cómoda |

El texto se reescribe con alma: primera persona, detalles reales de Sucre y sin frases de folleto.

## Cómo gana plata

- **Escuela:** botón a su página actual, con mensaje de WhatsApp como segunda opción.
- **Hospedaje:** tranquilidad en pleno centro, terraza y cómo llegar. Reserva por WhatsApp o en la página que ya existe. Conviene tenerlo listo cuanto antes, porque la temporada fuerte es de enero a junio.
- **Café:** solo se promociona: patio, dirección y horario. Sin pedidos.
- **Aliados:** ficha con foto, por qué lo recomendamos, mapa y WhatsApp. Al inicio los cargamos nosotros.
- **Medición:** contar los clics a cada negocio. Con ese número se les vende el espacio.

**Regla para no perder confianza:** el que paga sale primero y lleva la etiqueta "Aliado". **Las estrellas no se compran.**

## Orden de trabajo

Decidido el 24 de diciembre: primero se termina **Me Gusta Sucre**. Después van las páginas de cada negocio, una por una: 1) Me Gusta Café, 2) el hostal, 3) Me Gusta Spanish.

### Etapa 1: lo que se enseña en la segunda demo
1. ~~Chinchilla nueva: cuerpo, galope alrededor de la foto y camita.~~ Hecha; falta la aprobación de los dueños.
2. ~~Página de inicio nueva en compu y celular.~~ Hecha; falta la aprobación de los dueños.
3. Las 4 puertas adaptadas a compu.
4. Español e inglés.
5. Escuela y hospedaje con salida real.

**Está lista cuando** se ve bien a 375, 768, 1280 y 1920 px, corre fluida en un celular de gama media y no tapa ni corta nada.

### Etapa 2: para publicar
Contenido real, aliados iniciales, más idiomas, imagen para compartir, Google y conteo de clics.

### Etapa 3: panel
Los dueños cambian textos, fotos, precios y aliados sin programador. Aquí entra el servidor, con roles de administrador y empleado.

### Etapa 4: tienda
Solo cuando exista la ropa. Existencias por talla, apartado mientras se paga, pago confirmado por el banco, aviso al empleado y envío. Con **tarjeta además de QR**, porque muchos extranjeros no pueden pagar por QR.

Mientras tanto, la muestra lleva un botón "Avísame cuando salga", que también sirve para saber qué producto fabricar primero.

### Etapa 5: Activities en Sucre
Los negocios se registran, pagan y publican solos, con revisión antes de salir. Usa el panel y los pagos de las etapas 3 y 4.

**Hecho (primera versión):** buscador de lugares, negocios y fechas; registro con formulario; panel para aprobar, elegir plan, dar empuje y estrellas, y ver visitas; portada pagada en el inicio.

**Falta para que sea de verdad:**
1. Crear el proyecto en Supabase y seguir los pasos de `supabase/schema.sql`. Hasta entonces cada ficha se guarda solo en el teléfono o computadora donde se escribió.
2. Decidir el precio de Destacado y Portada (`src/config/directory.ts`).
3. El cobro se confirma a mano en el panel. Cobro automático por QR: después, con el banco.

## Que sea liviana

- El texto y el botón se ven antes que el 3D. La chinchilla llega después y nunca frena la lectura.
- La intro sale una vez por visita y se puede saltar.
- Con internet lento, poca batería o movimiento reducido, sale una imagen fija de la chinchilla.
- Fuera de la pantalla, las animaciones se detienen.

## Lo que falta de los dueños

1. ¿Quién da la aprobación final?
2. Dirección de la página de la escuela y de la del hospedaje, y el número de WhatsApp.
3. Fotos nuevas de la casa y la terraza, y el video con dron.
4. Los primeros 5 a 10 negocios que recomiendan.
5. Idiomas para empezar. Propuesta: español e inglés.
6. ¿Se dice "chinchilla" o "conejillo"? Hoy la página dice "conejillo".
7. ¿Está bien que el café lleve al mapa y no al menú, mientras el menú está en pausa? Así quedó.
8. Fecha de la segunda demo, y precio y alcance por escrito.
