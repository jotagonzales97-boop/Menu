# Pasar de la demo a producción

Hoy la página está en Vercel (cada `git push` a `main` la publica). El directorio de negocios funciona en **modo de prueba**: las fichas, los pedidos y el panel viven solo en el navegador de quien los usa, y `/admin` se abre sin cuenta. No hay riesgo: nadie puede cambiar lo que ven los demás.

Con dos variables de entorno pasa a producción. No hay que tocar el código.

## Qué cambia al conectar el servidor

| | Demo (hoy) | Producción |
| --- | --- | --- |
| Fichas y pedidos | En el navegador de cada uno | En la base de datos, para todos |
| `/admin` | Abierto | Pide correo y contraseña, y solo entra el equipo |
| Bloquear un celular | Solo en ese navegador | Lo rechaza la base de datos |
| Avisos de "Modo de prueba" y "Cargar ejemplos" | Se ven | Desaparecen solos |

## Pasos

1. Crear el proyecto en Supabase (lo crea el dueño: la cuenta y la contraseña son suyas).
2. En **SQL Editor**, pegar y correr `supabase/schema.sql` una sola vez.
3. En **Authentication**, apagar los registros públicos y crear la cuenta de cada persona del equipo.
4. Dar acceso al panel a cada cuenta: `insert into admins (user_id) select id from auth.users where email = '<correo>';`
5. En **Vercel > Settings > Environment Variables**, poner `VITE_DIRECTORY_URL` y `VITE_DIRECTORY_KEY`. La clave es la pública (`anon`), **nunca** la `service_role`.
6. Volver a publicar.

## Qué revisar antes de anunciarlo

El esquema y el inicio de sesión están escritos y probados con un servidor simulado, **no con uno real**. En este orden:

- [ ] `/admin` pide cuenta; con una cuenta que no está en `admins` no deja entrar.
- [ ] Registrar un negocio desde un celular: aparece en el panel desde una computadora, y no en la app de la portada (`/#ahora`).
- [ ] Publicarlo: se ve en la app de la portada (`/#ahora`) desde otro aparato.
- [ ] Pedir una corrección desde la ficha: no cambia nada hasta aceptarla en el panel.
- [ ] Bloquear la ficha: desaparece, y ese celular no puede registrar otra.
- [ ] Borrarla: también desaparece su foto.
- [ ] Sin entrar, pedir `<url>/rest/v1/listing_private?select=*` con la clave pública: responde una lista vacía.

## Lo que falta decidir

- Precio de Destacado y Portada (`monthly` en `src/config/directory.ts`).
- Cómo se cobra. Hoy el equipo confirma el pago a mano y pone "Pagado hasta" en el panel.
- Verificar el celular con un código por SMS o WhatsApp tiene costo por mensaje. Sin eso, el celular es una pista y no una prueba: por eso el panel avisa si un pedido viene de otro número.
- Freno a los envíos en masa: hay tope de fichas y pedidos en espera, una trampa para programas y un tiempo mínimo. Si aun así llega basura, sumar un captcha.
