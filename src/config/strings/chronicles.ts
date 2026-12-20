/**
 * The chronicles (Spanish), copied from captures of the current site: only the writing of each article,
 * without its banners and offers. The manual was in English and is translated here. Check facts and prices.
 * `photo` names a picture of assets.guide or assets.food; `tip` is the boxed note of a part.
 */
export interface Part {
  kicker: string;
  title: readonly [string, string];
  photo?: string;
  text: readonly string[];
  tip?: readonly [string, string];
}

export interface Chronicle {
  id: string;
  kind: string;
  name: string;
  photo: string;
  lead: string;
  /** Things at a glance: what, the figure, a word about it. */
  facts: readonly (readonly [string, string, string])[];
  parts: readonly Part[];
}

export const chronicles: readonly Chronicle[] = [
  {
    id: 'adentro',
    kind: 'La ciudad',
    name: 'Sucre contada desde adentro',
    photo: 'panorama',
    lead: 'Sucre tiene capas. La ciudad que ves hoy —blanca, tranquila, caminable— es el resultado de siglos acumulados uno sobre otro. Una recorrida en orden: desde donde nació hasta los domingos en que la plaza se llena de mesas y música.',
    facts: [
      ['La Recoleta', 'Siglo XVI', 'Donde nació la ciudad.'],
      ['La Glorieta', '1893–1897', 'El único principado.'],
      ['Parque Bolívar', 'Desde 1925', 'Torre y aguas danzantes.'],
      ['Peatonización', 'Cada domingo', 'La plaza sin autos.'],
    ],
    parts: [
      {
        kicker: 'La Recoleta',
        title: ['Donde nació', 'la ciudad'],
        photo: 'recoleta',
        text: [
          'Pocos visitantes lo saben: Sucre no nació en la Plaza 25 de Mayo. La ciudad fue fundada en el cerro de La Recoleta —el punto alto al sur del centro— y solo después, por razones de emplazamiento, el corazón urbano bajó hasta donde está hoy la plaza principal. La Recoleta es, en ese sentido, el origen real.',
          'Desde el mirador de La Recoleta se tiene la mejor vista panorámica de Sucre: la ciudad blanca desplegada abajo, los tejados coloniales, la catedral al fondo. Es el lugar al que van los sucrenses cuando quieren mostrarle la ciudad a alguien por primera vez.',
        ],
        tip: ['Qué explorar', 'El callejón de los gatos —una callecita angosta entre muros coloniales— y los cerros Sica Sica y Churuquella. Subir a cualquiera de los dos es salir del mapa turístico por completo.'],
      },
      {
        kicker: 'El centro histórico',
        title: ['Cinco siglos', 'que todavía se caminan'],
        photo: 'plaza',
        text: [
          'El centro histórico de Sucre es Patrimonio de la Humanidad, y se nota. Las fachadas blancas, las calles empedradas, las portadas coloniales que aparecen doblando cualquier esquina. Es una ciudad que se pensó para caminar y que, siglos después, sigue funcionando exactamente así.',
          'La Plaza 25 de Mayo es el centro de todo: la Catedral Metropolitana, la Casa de la Libertad donde Bolivia declaró su independencia y los portales con arcos que enmarcan el espacio desde el siglo XVII. A pocos metros, el Teatro Gran Mariscal de Ayacucho mantiene en pie una arquitectura que vale la pena mirar.',
          'Y la Facultad de Derecho de la USFX —universidad fundada en 1624, una de las más antiguas de América— tiene un patio interior que casi nadie conoce y que merece diez minutos de cualquier itinerario.',
        ],
        tip: ['Cómo recorrerlo', 'A pie, sin apuro. El centro histórico cabe entero en una mañana tranquila. Lo que no se planea encontrar suele ser lo más interesante.'],
      },
      {
        kicker: 'El Castillo de la Glorieta',
        title: ['Los únicos príncipes', 'de Sudamérica'],
        photo: 'glorieta',
        text: [
          'En 1893, Francisco Argandoña y su esposa Clotilde Urioste comenzaron un castillo en las afueras de Sucre. El arquitecto era italiano-argentino, el estilo una mezcla deliberada de todo lo que existía —gótico, bizantino, árabe, ruso— y el resultado es uno de los edificios más singulares de Bolivia.',
          'En 1898, el Papa León XIII les otorgó el título de Príncipes de La Glorieta mediante bula papal, en reconocimiento a su obra filantrópica: orfanatos, instituciones de beneficencia, el primer banco de Bolivia. Fue el único principado establecido en toda Sudamérica.',
        ],
        tip: ['Cómo llegar', 'Abierto de martes a domingo. Se llega en micro desde el Mercado Central. Vale la visita guiada: la historia que cuentan adentro no tiene equivalente.'],
      },
      {
        kicker: 'Parque Bolívar',
        title: ['El parque con', 'torre de Eiffel incluida'],
        photo: 'bolivar',
        text: [
          'El Parque Simón Bolívar es el pulmón del centro histórico: donde los sucrenses van a sentarse, caminar sin rumbo y dejar pasar la tarde. Tiene jardines de rosas, una piscina municipal, el Psicopedagógico, y frente a sus puertas la Heladería Sandra, que lleva décadas siendo la misma.',
          'Lo que sorprende a casi todo visitante es la torre. En 1906, el Instituto Médico de Sucre encargó una estructura metálica diseñada por la firma de Gustave Eiffel como observatorio meteorológico. Operó durante dieciséis años.',
          'En 1925, para el centenario de la República, fue trasladada al Parque Bolívar, donde permanece. A un costado está la Capilla de la Virgen del Carmen, uno de esos espacios pequeños y silenciosos que el paso acelerado suele dejar atrás.',
        ],
        tip: ['De noche', 'Las aguas danzantes del parque funcionan por las noches con iluminación. Un espectáculo tranquilo que la ciudad no anuncia demasiado. Vale quedarse a verlas.'],
      },
      {
        kicker: 'Domingos de peatonización',
        title: ['La plaza devuelta', 'a la gente'],
        photo: 'catedral',
        text: [
          'Cuatro veces al año, Sucre celebra el Día del Peatón: el centro histórico se cierra al tráfico. Pero no hace falta esperar esa fecha. Cada domingo, una cuadra alrededor de la plaza principal se peatoniza, y con eso basta para que ocurra algo distinto.',
          'Los restaurantes sacan sus mesas a la calle. Los artesanos instalan sus puestos. Hay grupos de danza, conciertos pequeños, vendedores de souvenirs. Una calle de tránsito se convierte en un espacio vivo, y parece obvio que siempre debería haber sido así.',
        ],
        tip: ['Cuándo ir', 'Cualquier domingo. Sin necesidad de saber el programa: lo que encuentres cuando llegues ya vale la visita.'],
      },
    ],
  },
  {
    id: 'comer',
    kind: 'Gastronomía',
    name: 'Lo que hay que comer en Sucre',
    photo: 'rooftops',
    lead: 'Sucre no presume de su gastronomía. No lo necesita. Las salteñas de la mañana, los chorizos, el api humeante en el mercado, los helados de Sandra: todo eso existe desde antes de que alguien pensara en escribir una guía. Esta es la nuestra.',
    facts: [
      ['Salteñas', 'Toda la mañana', 'Con papaya Salvietti.'],
      ['Mercado Central', 'Todo el día', 'El más económico.'],
      ['Chorizos', '7 Lunares', 'El referente.'],
      ['Postre', 'Heladería Sandra', 'Parque Bolívar.'],
    ],
    parts: [
      {
        kicker: 'Salteñas',
        title: ['El ritual', 'de la mañana'],
        photo: 'saltena',
        text: [
          'En Sucre, la salteña no es un snack. Es una institución con horario propio. Se come de pie en la vereda o en una mesa chica, con una servilleta y sin cubiertos, y el visitante cae en la misma rutina desde el primer día sin que nadie se lo explique.',
          'Lo que la diferencia de cualquier otra versión boliviana es el conjunto: la masa un poco más dulce, el relleno jugoso hasta casi caldoso, con aceitunas, huevo cocido y papa además de la carne.',
          'La técnica es inclinarse, morder por la punta y sorber el caldo con cuidado. Aquí aplica el chiste que todo sucrense conoce de memoria: si te manchas, es porque no sabes besar.',
          'La papaya Salvietti es una bebida refrescante que los sucrenses toman junto a la salteña como si las dos siempre hubieran venido juntas. Si la ves en la vitrina de una salteñería, estás en el lugar correcto.',
        ],
        tip: ['Dónde ir', 'Salteñería El Patio es la referencia local. Pídela con una papaya Salvietti al lado, que en Sucre ya es parte del mismo ritual.'],
      },
      {
        kicker: 'Mercado Central',
        title: ['Todo bajo', 'el mismo techo'],
        photo: 'aji',
        text: [
          'El Mercado Central vale la visita aunque no tengas hambre, aunque es difícil salir sin haber comido algo. El movimiento empieza temprano y no para: jugos naturales, api con pastel, desayunos completos con una velocidad y un precio que dejan sin palabras.',
          'A la hora del almuerzo, el menú del día —sopa, segundo, refresco y postre— cuesta menos que un café en cualquier ciudad europea. La variedad cambia cada día, y las señoras que atienden te tratan como si llevaras años yendo.',
          'El api no es solo comida: es temperatura. Una taza en la mañana fría de Sucre, con vapor subiendo del vaso, es una de esas experiencias pequeñas que uno recuerda. Si ves la olla humeante, no lo pienses.',
        ],
        tip: ['No te vayas sin probar', 'El api con pastel: bebida caliente de maíz morado, especiada y levemente dulce, con un pastel frito al lado. También en los puestos del Cementerio General en época de festividades.'],
      },
      {
        kicker: 'Chorizos chuquisaqueños',
        title: ['El plato emblema', 'de Chuquisaca'],
        photo: 'chorizo',
        text: [
          'El chorizo chuquisaqueño no tiene nada que ver con el que conoces de otros lados. Es una cosa propia, local, que define la cocina de Sucre mejor que cualquier otro plato, y admite dos formas de comerlo según el momento.',
          'En plato: ensalada fresca de lechuga, tomate, cebolla y rodajas de locoto, con un pan partido a la mitad que absorbe el jugo del chorizo. Ese pan —mojado, caliente, impregnado de todo— es la parte que más se recuerda.',
          'En sándwich: los mismos ingredientes dentro del pan, más compacto y directo. Distinta forma, misma esencia.',
        ],
        tip: ['Dónde encontrarlos', '7 Lunares es la referencia, en el Mercado Central y en otras ubicaciones. Frente a los puestos del mercado hay stands de soda: cierra con una papaya Salvietti bien fría.'],
      },
      {
        kicker: 'Cafés y postres',
        title: ['El mejor final', 'para cualquier día'],
        photo: 'chocolate',
        text: [
          'El centro histórico tiene una escena de cafés tranquila y bien establecida: lugares donde uno entra a tomar algo y se queda una hora. Para desayunos sin apuro, tardes con libro o un café antes de seguir caminando.',
          'El Café Me Gusta, en Bolívar #603, es nuestro espacio: buenos cafés, desayunos reales y el equipo local que escribió esta guía. Sin apuros.',
          'Para el postre, la Heladería Sandra, frente al Parque Bolívar, es la referencia que ningún sucrense discute. Décadas en el mismo lugar, los mismos helados artesanales, la misma fila de locales que vuelven siempre.',
        ],
        tip: ['La combinación perfecta', 'Café en el centro por la mañana, almuerzo en el Mercado, helado de Sandra al caer la tarde. El día perfecto en Sucre cuesta menos de lo que uno imagina.'],
      },
    ],
  },
  {
    id: 'fiestas',
    kind: 'Festividades',
    name: 'Las celebraciones que definen Sucre',
    photo: 'museum',
    lead: 'En Sucre, las festividades no son un espectáculo para el turista: son parte de la vida de la ciudad. Cinco fechas que vale la pena conocer y, si el calendario lo permite, vivir.',
    facts: [
      ['Carnaval', 'Feb / Mar', 'Cascarones perfumados.'],
      ['Pujllay', 'Marzo', 'Tercer domingo, Tarabuco.'],
      ['Muertos', '2 Nov', 'Cementerio General.'],
      ['Guadalupe', 'Septiembre', 'La fiesta más grande.'],
    ],
    parts: [
      {
        kicker: 'Carnaval',
        title: ['El carnaval', 'de antaño'],
        text: [
          'El carnaval de Sucre no compite con el de Oruro: es otra cosa. Aquí se celebra el carnaval de antaño: una entrada donde la gente se viste como en la antigüedad, con trajes tradicionales, y desfila reviviendo una forma de festejar que viene de generaciones atrás.',
          'La protagonista de la jornada es el huevo de cascarón perfumado. En lugar de globos con agua, los sucrenses se lanzan estos cascarones —pequeños, llenos de agua con esencia— como lo hacían sus abuelos.',
          'Detrás de la costumbre hay una historia romántica: si un joven mojaba a una mujer con su cascarón, era señal de que estaba interesado en ella. La tradición cambió, pero el ritual permanece.',
        ],
        tip: ['Lo que hay que saber', 'Si estás en Sucre durante el carnaval, prepárate para mojarte. Es parte del juego y nadie se salva; tampoco deberías querer salvarte.'],
      },
      {
        kicker: 'Pujllay de Tarabuco',
        title: ['Una celebración', 'que es patrimonio'],
        text: [
          'El tercer domingo de marzo, el pueblo de Tarabuco —a unos 65 km de Sucre— se convierte en el escenario del Pujllay, una de las festividades indígenas más importantes de Bolivia.',
          'La palabra en quechua significa «jugar» o «celebrar», y la festividad conmemora la batalla de Jumbate de 1816, en la que los yamparaes resistieron al ejército realista.',
          'Danzarines y músicos llegan desde comunidades de toda la región con sus trajes tradicionales: sombreros de cuero con monedas, ponchos de colores intensos. El mercado de textiles que rodea la celebración es uno de los más auténticos del país.',
        ],
        tip: ['Cómo llegar', 'Desde Sucre salen vans compartidas y tours organizados. Conviene salir temprano: la fiesta arranca con fuerza en la mañana y el regreso se hace antes de que caiga la tarde.'],
      },
      {
        kicker: 'Semana Santa',
        title: ['La mesa de ají', 'que espera todo el año'],
        photo: 'aji',
        text: [
          'En Sucre, la Semana Santa no se vive solo en procesiones: se vive también en la cocina. El ají es el ingrediente emblema de Chuquisaca, y en estas fechas toma el centro de la mesa.',
          'La mesa tradicional incluye papas rellenas, locro de zapallo, ají de sardina, ají de arveja, pastel de papa, huminta al horno y en olla, y ají de huevo. Cada familia tiene su versión, su orden, su receta heredada.',
          'Comer en una casa sucrense durante Semana Santa es entender algo de la ciudad que ningún restaurante puede enseñar.',
        ],
        tip: ['El ingrediente que lo define', 'El ají chuquisaqueño no es simplemente picante: es la base de sabor de toda una cocina. Sin ají, la Semana Santa en Sucre no existe.'],
      },
      {
        kicker: 'Día de los Muertos',
        title: ['El reencuentro', 'en el Cementerio General'],
        photo: 'cementerio',
        text: [
          'El 2 de noviembre, el Cementerio General de Sucre se transforma. Las familias llegan desde temprano para arreglar las tumbas, cubrirlas de flores y preparar la bienvenida.',
          'A mediodía, según la tradición, los difuntos regresan, y la familia los recibe con sus platos favoritos, dispuestos sobre la tumba como si fueran a sentarse juntos a comer.',
          'No es un acto melancólico. Es una celebración llena de color, música y conversación. El cementerio ese día es un lugar vivo, lleno de gente que celebra a sus muertos como lo que son: parte de la familia.',
        ],
        tip: ['Lo que se come', 'El plato de la jornada es el mondongo, emblema de la cocina sucrense, con tantawawas, panes con forma humana que se comparten como parte del ritual.'],
      },
      {
        kicker: 'Virgen de Guadalupe',
        title: ['La patrona', 'que mueve a la ciudad'],
        text: [
          'En septiembre, Sucre celebra a su patrona, la Virgen de Guadalupe. Es una de las festividades más grandes del calendario y la que mejor refleja la devoción popular.',
          'Las confraternidades —grupos organizados de fieles— se reúnen durante semanas para ensayar, preparar sus trajes y coordinar las entradas en honor a la Virgen.',
          'Las calles del centro se llenan de música, danzantes y procesiones que mezclan lo religioso con lo festivo. Para quien visita Sucre en septiembre, la experiencia cambia por completo la percepción de la ciudad.',
        ],
        tip: ['Por qué importa', 'No es solo una celebración religiosa: es el momento en que la identidad de Sucre se manifiesta más claramente. Vale mucho estar aquí en septiembre.'],
      },
    ],
  },
  {
    id: 'secretos',
    kind: 'Secretos locales',
    name: '10 cosas que solo los locales saben',
    photo: 'towers',
    lead: 'Hay cosas que ninguna guía turística te va a contar porque ningún algoritmo sabe preguntar por ellas. Estas diez las aprendimos viviendo aquí, para que tu primera semana en Sucre se sienta como la quinta.',
    facts: [
      ['Clima', 'Templado', 'Todo el año.'],
      ['A pie', '15 min', 'El centro histórico.'],
      ['Peatón', '4 veces', 'Al año.'],
      ['Acento', 'El más neutro', 'Se entiende en todas partes.'],
    ],
    parts: [
      {
        kicker: 'Las salteñas',
        title: ['El Patio,', 'antes de las 10'],
        photo: 'saltena',
        text: [
          'La salteña es el desayuno de Sucre. No el almuerzo, no la merienda: el desayuno. Y la más famosa de la ciudad es la del Patio, una salteñería con historia donde los sucrenses hacen fila desde temprano.',
          'La regla es simple: antes de las 10 de la mañana están recién hechas y en su punto. Después de las 10, ya no son lo mismo.',
          'Se come de pie, con cuidado: la salteña tiene caldo dentro y la primera mordida es un arte. Inclínala hacia arriba, muerde por la punta, y que no te caiga en la ropa.',
        ],
        tip: ['Cómo pedirla', '«Una salteña de carne, por favor», eso es todo. Se paga en efectivo. No hay menú ni opciones complicadas.'],
      },
      {
        kicker: 'El language exchange',
        title: ['Charlate,', 'el intercambio que funciona'],
        photo: 'flags',
        text: [
          'Si aprendes español en Sucre, el Charlate es obligatorio. Es el intercambio que organiza Me Gusta Spanish School: estudiantes de español se juntan con sucrenses que quieren practicar inglés, francés o simplemente conversar. Sin estructura, sin examen, sin presión.',
          'Es el lugar donde la clase se convierte en conversación real. Y la conversación real es donde el idioma finalmente hace clic.',
        ],
        tip: ['Dónde y cuándo', 'En Me Gusta Spanish School, Audiencia #97. Consulta el horario actual con la escuela: tiene fechas fijas pero a veces se ajusta según la temporada.'],
      },
      {
        kicker: 'La vista que nadie busca',
        title: ['San Felipe Neri,', 'el mirador secreto'],
        photo: 'neri',
        text: [
          'La mayoría de los turistas van a la Catedral o a la Casa de la Libertad. Los locales suben al techo del convento de San Felipe Neri. Desde arriba, Sucre se ve como debería verse: tejados blancos, la cordillera al fondo, y silencio.',
          'El convento está en el centro histórico y tiene horarios de visita: conviene consultar porque varían. La subida vale la pena a cualquier hora, pero la luz de la tarde es la mejor.',
        ],
        tip: ['Consejo local', 'Llega antes de las 4pm para tener la luz dorada sobre los tejados. Es una de las mejores fotos que te vas a llevar de Sucre.'],
      },
      {
        kicker: 'El ritual de las 3pm',
        title: ['La plaza,', 'a partir de las tres'],
        photo: 'plaza',
        text: [
          'Hay un ritual en Sucre que no está en ninguna app. A partir de las 3 de la tarde, la Plaza 25 de Mayo empieza a llenarse. Familias, estudiantes, jubilados, vendedores de globos: todo el mundo hace el paseo.',
          'Una vuelta a la plaza, un helado, una conversación en un banco. Es el corazón de la ciudad latiendo en tiempo real.',
          'Sentarse en las escaleras de la catedral a las 4pm un domingo es una de las mejores experiencias que ofrece Sucre. Gratuita, auténtica e ignorada por las guías turísticas.',
        ],
        tip: ['El mejor día', 'El domingo por la tarde la plaza está en su máximo esplendor, especialmente si coincides con el Domingo de Peatonalización.'],
      },
      {
        kicker: 'La ciudad sin autos',
        title: ['El Día del Peatón,', 'cuatro veces al año'],
        photo: 'catedral',
        text: [
          'Cuatro veces al año —las fechas varían según el calendario municipal— Sucre cierra sus calles principales a los vehículos. Las calles coloniales se llenan de músicos, vendedores y una energía distinta al resto del año.',
          'El Domingo de Peatonalización en la Plaza 25 de Mayo es una versión más frecuente: cada cierto domingo, el entorno de la plaza se libera del tráfico. Es el Sucre más fotogénico, más tranquilo y más él mismo.',
        ],
        tip: ['Cómo enterarse', 'El municipio anuncia las fechas con pocos días de anticipación. Pregunta en la recepción del Inn o en la escuela: siempre sabemos cuándo es el próximo.'],
      },
      {
        kicker: 'La ciudad a pie',
        title: ['Olvídate', 'del taxi'],
        photo: 'window',
        text: [
          'Sorprende lo caminable que es Sucre. El centro histórico completo —la plaza, los mercados, las iglesias, los cafés, la escuela de español, el Inn— está en un radio de 15 minutos a pie.',
          'Y caminar en Sucre no es solo práctico: es el paseo en sí mismo. Las fachadas blancas, los arcos, los patios que se adivinan detrás de portones entreabiertos. La ciudad está diseñada para recorrerse despacio.',
        ],
        tip: ['Qué usar', 'Un paraguas o una capa ligera es suficiente: las lluvias son cortas. Zapatos cerrados para el adoquín, no sandalias.'],
      },
      {
        kicker: 'Cafés con vista',
        title: ['Las terrazas,', 'el secreto a la vista'],
        photo: 'rooftops',
        text: [
          'Sucre tiene cafeterías y restaurantes con terraza que la mayoría de los visitantes no descubre hasta su último día. Hay terrazas sobre tejados coloniales, con vista a la catedral, a la cordillera y a las cúpulas de las iglesias.',
          'El café de la mañana o el vino de la tarde se transforman en algo distinto cuando los tomas desde arriba.',
          'La ciudad cuida su arquitectura, declarada Patrimonio de la Humanidad por la UNESCO, así que las terrazas no están tapadas por edificios modernos. Las vistas son reales.',
        ],
        tip: ['Consejo', 'Pregunta en el Inn por las terrazas actuales: la escena cambia y los locales siempre saben cuáles están en su mejor momento.'],
      },
      {
        kicker: 'La bebida local',
        title: ['Ajenjo,', 'no chicha'],
        text: [
          'Si preguntas por la bebida típica de Bolivia, todos dicen chicha. Pero en Sucre, la que merece probarse es el ajenjo: un licor de hierbas con historia local que encuentras en bares y restaurantes del centro. Es intenso, es distinto, y es genuinamente de aquí.',
          'La chicha existe pero no es tan común en Sucre como en otras partes. Si alguien te la ofrece en un contexto local, acepta. Pero si buscas algo con historia local que pedir en un bar, pide ajenjo.',
        ],
        tip: ['Dónde pedirlo', 'Cualquier bar o restaurante con carta de tragos en el centro lo tiene. No necesitas buscarlo: aparece solo cuando ya te sientes en casa.'],
      },
      {
        kicker: 'El patrimonio que se vive',
        title: ['La ciudad', 'que no cambió'],
        photo: 'libertad',
        text: [
          'Sucre es Ciudad Patrimonio de la Humanidad y se nota en cada calle. Pero lo que la hace especial es que el patrimonio aquí no está en un museo. Está en el correo, en la farmacia, en la panadería. Los edificios coloniales del siglo XVI son el escenario cotidiano de una ciudad que vive dentro de ellos.',
          'Hay una regla no escrita en el centro histórico: no se pintan las fachadas de otro color que no sea blanco. Eso crea esa uniformidad luminosa que te golpea cuando entras a la plaza por primera vez.',
        ],
        tip: ['Para los curiosos', 'El Archivo y Biblioteca Nacionales de Bolivia está en el centro histórico y tiene piezas del siglo XVI. La entrada es libre y casi nadie entra. Vale mucho la visita.'],
      },
      {
        kicker: 'El secreto mayor',
        title: ['Una semana', 'no es suficiente'],
        photo: 'recoleta',
        text: [
          'Es el consejo que más daría cualquier sucrense: planea quedarte más de lo que crees necesitar. Sucre es de esas ciudades que no te muestra todo de golpe.',
          'El primer día te parece tranquila. El tercer día ya encontraste tu café. El séptimo ya tienes conversaciones pendientes, una ruta favorita para caminar y algo que querías hacer y todavía no hiciste.',
          'Los estudiantes de español que vienen por una semana se quedan tres. Los que vienen por un mes se quedan dos. No es accidente: la ciudad tiene un ritmo que engancha sin que te des cuenta.',
        ],
      },
    ],
  },
  {
    id: 'llegar',
    kind: 'El manual',
    name: 'Todo lo que necesitas saber antes de llegar',
    photo: 'park',
    lead: 'Altura, moneda, transporte, clima y seguridad. La información práctica, completa y sin rodeos, escrita por gente que ha vivido en Sucre toda la vida.',
    facts: [
      ['Altitud', '2810 m', 'Aclimatarse toma un día.'],
      ['Moneda', 'Boliviano', 'Efectivo y QR.'],
      ['Mejor época', 'May – Oct', 'Temporada seca.'],
      ['Seguridad', 'Muy segura', 'De las mejores del país.'],
    ],
    parts: [
      {
        kicker: 'Altura',
        title: ['2810 metros,', 'la buena altura'],
        text: [
          'Sucre está a 2810 metros sobre el nivel del mar: lo bastante alto para sentir la luz andina y las noches frescas, lo bastante bajo para aclimatarse en un solo día. Frente a La Paz (3640 m) o Potosí (4090 m), la mayoría se siente normal al final de su primer día.',
          'Las primeras 24 horas hay que tomarlas en serio. Toma agua constantemente, más de la que crees necesitar. Evita el alcohol el primer día. Muévete despacio. Si viene un dolor de cabeza, descansa, toma agua y deja que el cuerpo se ponga al día.',
          'La altura también hace que el sol sea más fuerte de lo que parece. Trae protector solar de factor alto, incluso para días nublados. Una chaqueta ligera para la noche es indispensable todo el año.',
        ],
        tip: ['Consejo local', '«Regálate un primer día lento. Camina, come, duerme temprano. A la segunda mañana, la altura es tuya.»'],
      },
      {
        kicker: 'Moneda',
        title: ['El efectivo', 'sigue mandando'],
        text: [
          'La moneda de Bolivia es el boliviano (Bs). El cambio oficial ronda 1 USD = Bs 6,91, pero la mayoría de los viajeros consigue uno mejor con los librecambistas, que trabajan a la vista en el centro histórico.',
          'Para el día a día, el efectivo manda: comida en la calle, puestos del mercado, taxis y la mayoría de los restaurantes locales no aceptan tarjeta. Los pagos por QR son cada vez más comunes. El Inn acepta tarjetas, pero fuera de ahí no cuentes con ello.',
          'Los billetes falsos son raros pero existen. Revisa siempre los de Bs 100 y Bs 200 al recibir cambio. Si un billete te parece raro, puedes rechazarlo con amabilidad.',
        ],
        tip: ['Importante', 'Los cajeros del centro pueden quedarse sin efectivo los fines de semana. Retira el viernes; no esperes al sábado.'],
      },
      {
        kicker: 'Transporte',
        title: ['El centro', 'se recorre a pie'],
        photo: 'window',
        text: [
          'El centro histórico de Sucre es compacto: casi todo lo que vale la pena está a 15 minutos a pie de la plaza. Si te alojas en el Inn (La Paz #571), ya estás en el centro de todo.',
          'Hay taxis en todas partes y son baratos. La carrera mínima en el centro es de Bs 7: acuerda el precio antes de subir, porque no usan taxímetro. Los viajes más lejos, como a Cal Orck’o o a la terminal, cuestan más según la distancia y la hora.',
          'Los micros (buses pequeños) cubren toda la ciudad por Bs 3 y son una experiencia en sí mismos. El destino va escrito en el parabrisas o lo grita un ayudante en la puerta.',
        ],
      },
      {
        kicker: 'Clima',
        title: ['Primavera eterna,', 'con una condición'],
        photo: 'park',
        text: [
          'A Sucre la llaman la ciudad de la eterna primavera, y es cierto casi todo el año. La temporada seca va de mayo a octubre: cielo azul, tardes templadas (19–22 °C) y noches frías que bajan a 5–8 °C. Es la mejor época para visitar.',
          'La temporada de lluvias va de noviembre a abril. Las mañanas suelen ser claras; la lluvia llega por la tarde, entre las 2 y las 5, y se va al anochecer. Hace un poco más de calor y el campo se pone muy verde.',
        ],
        tip: ['Qué llevar', 'Ropa en capas, algo para la lluvia de noviembre a abril, protector solar todo el año y zapatos para adoquines, no sandalias.'],
      },
      {
        kicker: 'Seguridad',
        title: ['Una de las ciudades', 'más seguras de Bolivia'],
        text: [
          'Sucre figura siempre entre las ciudades más seguras de Bolivia y, para la región, el riesgo es bajo. Hay hurtos como en cualquier ciudad, pero los delitos violentos contra turistas son raros. El centro está bien iluminado y activo hasta tarde.',
          'Valen las precauciones de siempre: no muestres cámaras o teléfonos caros sin necesidad, usa los cajeros de día y evita zonas mal iluminadas. De noche, mejor un taxi pedido en tu hostal o tomado en una parada.',
          'Si algo sale mal, el equipo del Inn está disponible a toda hora: escríbenos por WhatsApp y te orientamos.',
        ],
      },
    ],
  },
  {
    id: 'espanol',
    kind: 'Clases de español',
    name: 'El secreto mejor guardado para aprender español',
    photo: 'flags',
    lead: 'Por qué miles de viajeros eligen esta pequeña ciudad blanca en los Andes para sumergirse en el idioma. La respuesta no está solo en sus fachadas, sino en algo que se siente en el aire: la claridad de sus palabras.',
    facts: [
      ['Acento', 'El más neutro', 'De Sudamérica.'],
      ['Universidad', 'Desde 1624', 'La USFX.'],
      ['Costo de vida', 'Muy bajo', 'Para quedarse meses.'],
      ['Tamaño', 'Ciudad pequeña', 'Inmersión real.'],
    ],
    parts: [
      {
        kicker: 'El acento',
        title: ['El acento más neutro', 'de Sudamérica'],
        text: [
          'Para un estudiante de español, no hay nada más frustrante que aterrizar donde la jerga o la velocidad del habla hacen que los años de estudio parezcan inútiles. En Sucre sucede lo contrario.',
          'Los sucrenses tienen uno de los acentos más claros, pausados y neutros del continente. Aquí se pronuncian todas las letras: no se «comen» las eses ni se acortan las palabras. El ritmo es natural pero comprensible, ideal para entrenar el oído.',
          'Cero voseo confuso, cero acortamientos costeros. El español que escucharás en Sucre es el de los libros de texto, excepto que es real, vivo y está en la calle.',
        ],
        tip: ['Por qué importa', '«Se utiliza un español estándar que te servirá desde México hasta Argentina. Lo que aprendes aquí funciona en cualquier parte.»'],
      },
      {
        kicker: 'La ciudad universitaria',
        title: ['Una universidad', 'desde 1624'],
        photo: 'towers',
        text: [
          'Sucre es el hogar de la Universidad San Francisco Xavier (USFX), una de las más antiguas de América, fundada en 1624. Esto impregna a la ciudad de una energía joven y culta que se siente en cada esquina.',
          'El intercambio es natural. Es fácil conocer estudiantes en los cafés o plazas, listos para conversar. La ciudad entera se siente como un campus: segura, caminable y llena de rincones tranquilos para leer y practicar.',
        ],
        tip: ['Nota local', 'El patio de la USFX, en el centro histórico, es uno de los lugares más hermosos para estudiar al aire libre, y siempre hay alguien dispuesto a charlar.'],
      },
      {
        kicker: 'La inversión',
        title: ['Inmersión total', 'a bajo costo'],
        photo: 'plaza',
        text: [
          'A diferencia de ciudades grandes como Buenos Aires o Medellín, en Sucre la inmersión es real. Al ser pequeña, te verás obligado a usar tu español en el mercado, en el micro o al pedir un café.',
          'Además, el costo de vida permite quedarse semanas o meses, la única forma real de alcanzar la fluidez. Las clases, el alojamiento y la comida cuestan menos, pero la calidad de la experiencia no tiene comparación.',
        ],
        tip: ['La diferencia clave', 'No es solo una clase de gramática. Es vivir el idioma en la ciudad donde mejor suena.'],
      },
      {
        kicker: 'Conclusión',
        title: ['Donde tu progreso', 'es tangible'],
        text: [
          'Si buscas un lugar donde tu progreso se note desde la primera semana, Sucre no tiene competencia. El acento neutro, la energía universitaria, el costo accesible y la inmersión son difíciles de replicar en otro lugar del mundo hispanohablante.',
          'Venimos diciendo lo mismo toda la vida, y los miles de estudiantes que pasan por aquí cada año nos siguen dando la razón.',
        ],
      },
    ],
  },
];
