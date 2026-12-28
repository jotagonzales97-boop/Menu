# Plan: la app de Sucre, mejor pensada

Fecha: 28 de diciembre de 2026. Sale de recorrer la página a 375 px como lo haría un extranjero.

## Estado (diciembre 2026)

- **Etapa 1, hecha:** app a pantalla completa con Descubrir, Mi viaje y Hoy; "¿Cuándo vienes?" con calendario; días con diseño nuevo; "Fui / No fui"; invitación a guardar el viaje (solo en este aparato); inglés en la página, la app, La Cocina, hospedaje, escuela y café. Falta en inglés: Crónicas, registro y perfil de negocios, panel del equipo.
- **Etapa 2, pendiente:** necesita un proyecto de Supabase del dueño (inicio de sesión real, "Voy" entre teléfonos, perfiles de negocios).
- **Etapa 3, pendiente:** guía con inteligencia artificial (clave de API de pago) y avisos.

## Lo que ve un extranjero hoy

1. **No entiende nada: todo está en español.** Es lo más grave. Nuestro público principal no habla español todavía.
2. **La página es muy larga:** casi 14 pantallas de celular. La escuela empieza en la pantalla 11.
3. **Demasiadas opciones juntas al entrar a la app:** ayuda, buscar, 4 grupos, La Cocina, Crónicas y la carta.
4. **Tres cosas preguntan casi lo mismo:** la guía ("te ayudo"), el plan ("¿cuántos días?") y el mazo.
5. **No sabe quiénes somos** ni por qué creernos.
6. **Faltan sus primeras preguntas:** altura, dinero, seguridad, cómo llegar y moverse.

## ¿Está bien meter la app dentro de la landing?

Para **mirar**, sí: se prueba sin registrarse. Para **usar** (guardar, mover días, perfil), no tanto: el dedo pelea entre bajar la página y deslizar cartas, el botón "atrás" no funciona como se espera y no hay un sitio a donde volver.

**Propuesta:** en la landing queda una muestra (el mazo y "Arma tu viaje"). Al tocar, **la app se abre a pantalla completa** sobre la misma página, sin otra web ni descarga, como ya hace La Cocina. Abajo, tres botones: **Descubrir · Mi viaje · Hoy**. Respeta lo que pidieron los dueños (una sola entrada).

## Inicio de sesión

- Sin cuenta se puede mirar, deslizar y guardar en el celular.
- Se invita a entrar **cuando ya hay algo que perder**: al guardar la tercera carta, o al armar los días. Con "Ahora no".
- El mensaje dice para qué sirve: "Guarda tu viaje y ábrelo en otro celular".
- Obligatorio solo para publicar (negocios) y para aparecer con nombre en "Voy".
- **Necesita el servidor.** Sin él, "iniciar sesión" no guarda nada más que hoy.

Alternativa pedida: pedirlo al mover la primera carta. Se puede, pero es el momento en que más gente se va.

## ¿Y si no voy?

Cada parada del día tiene tres estados: **pendiente, fui, no fui**.

| Qué pasa | Qué hace la app |
|---|---|
| Termina el día | Pregunta "¿Cómo te fue?" y se marca con un toque |
| No fui | Ofrece: pasarlo a otro día libre, dejarlo "para después" o quitarlo |
| Lloverá o está cerrado | Avisa antes y propone el cambio |
| Último día con cosas sin ver | "Te faltaron 3": quédate una noche más (hospedaje) |
| Evento con "Voy" y ya no va | Cambia a "No voy" y se descuenta |

"Voy / No voy" está bien, pero solo en lo que tiene fecha. Conviene mostrar "6 van" en la carta, no solo dentro.

## Los días, con mejor diseño

1. **Una pregunta, en grande:** "¿Cuándo vienes?" con atajos: 2 días, 3 días, una semana, aún no sé.
2. **Un solo calendario** para marcar llegada y salida.
3. **Los días como tarjetas** que se deslizan: foto, clima y cuántas paradas.
4. Dentro del día, **la línea con patitas** (se queda), más compacta.
5. La bandeja de guardados sale de en medio: un botón "+ Añadir".
6. "Ayúdame" pasa a ser el primer paso de esto, no un botón aparte.

## Qué tenemos que otras apps no

Guías y planificadores hay muchos. Lo nuestro es que **detrás hay una casa en Sucre**: escuela, hospedaje, café y gente de aquí.

- **Conocer gente:** quien viaja solo quiere saber quién va. "Hoy van 6" vale más que otra lista de museos.
- **Un encuentro fijo propio:** intercambio de idiomas semanal de la escuela en el café. Gratis, sale en la app, trae extranjeros a las dos casas y nadie lo puede copiar.
- **"Hoy en Sucre":** una razón para abrirla cada día.
- **Recomendado por gente de aquí**, con su cara y su nombre.
- **Funciona sin internet** y avisa de lluvia y lugares cerrados.

## Orden de la página

Portada, muestra de la app, hospedaje y "a dormir sin ruido", ropa, negocios, y al final café y escuela (hecho).

Aviso: la escuela y el hospedaje son lo que más plata deja, y la escuela quedó al final. Por eso conviene que también aparezca dentro de la app (el encuentro semanal).

## Orden de trabajo

**Etapa 1, sin servidor**
1. Inglés en toda la página de Sucre.
2. App a pantalla completa con Descubrir, Mi viaje y Hoy.
3. Días con el diseño nuevo y la guía como primer paso.
4. "Fui / no fui" y reacomodar.

**Etapa 2, con servidor**
5. Iniciar sesión y guardar el viaje.
6. "Voy" real entre celulares y perfiles de negocio.

**Etapa 3**
7. Guía con IA de verdad (se paga por uso) y avisos.

## Falta de los dueños

- ¿Hay encuentro semanal? ¿Qué día y a qué hora?
- ¿Quién confirma precios y horarios?
- Fotos de ellos y de la casa.
