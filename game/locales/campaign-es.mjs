export default {
  stations: [
    ['Ellicott’s Mills','Maryland','El depósito de piedra de la línea Baltimore y Ohio'],
    ['Hanover Junction','Pensilvania','Un porche de madera en la bifurcación'],
    ['Point of Rocks','Maryland','Una torre gótica donde se unen dos líneas'],
    ['Sacramento','California','La gran marquesina de madera de la Central Pacific'],
    ['Durango','Colorado','La estación amarilla del tren de montaña de vía estrecha'],
    ['Holly','Míchigan','Una estación de ladrillo con amplios aleros'],
    ['San Luis','Misuri','La torre del reloj sobre los arcos de Union Station','Chicago','Kansas City'],
    ['Boston','Massachusetts','La fachada curva de South Station','Albany','Providence'],
    ['Richmond','Virginia','El reloj bajo la cúpula de Main Street','Newport News','Raleigh'],
    ['Nueva York','Nueva York','Penn Station. Los trenes de vapor circulaban por los accesos exteriores.','Filadelfia','Pittsburgh']
  ],
  shifts: [
    ['La primera aguja','Toca la aguja A. Envía el tren de mercancías a la vía terminal 2 y el de pasajeros a la vía terminal 1.'],

    ['Sin parada','El primer tren pasa sin parar. Elige la vía 1 en la aguja B.'],
    ['El mensajero','Envía el tren correo a la vía terminal 2. Luego deja libre la vía 1.'],

    ['La alta torre','La aguja C lleva a la vía terminal 3 o a la aguja A. Fíjate en el número de la vía terminal.'],
    ['Primera clase','Para el coche de primera clase, elige la vía terminal 1 en la aguja A.'],
    ['A distinto ritmo','Jupiter es más rápida que General. Mira cuántos segundos faltan para llegar a la aguja.'],

    ['En sentido contrario','En la aguja B, desvía el primer tren al andén. Deja libre la vía 1 para el que viene de frente.'],
    ['Dos locomotoras','Union Pacific 119 y Jupiter tienen silbatos distintos. Envía primero el tren de mercancías a la vía terminal 3.'],
    ['Hacia el oeste','Dos veces en este turno tendrás que despejar la vía 1 para un tren que viene de frente.'],

    ['Carga de montaña','La pesada locomotora avanza despacio con su vagón cisterna. Tienes tiempo de revisar todas las agujas.'],
    ['El paso de montaña','Deja pasar por la vía 1 al tren que viene de frente. Luego envía el tren correo a la vía terminal 1.'],
    ['Bajada al atardecer','Toca una fila del horario para ir a la aguja indicada. Arrastra el mapa con el dedo.'],

    ['La segunda vía','En la aguja D, elige la vía terminal 4 para una parada o la vía 2 para un tren de paso.'],
    ['Dos silbatos','El segundo tren entra dos segundos después y llega primero a la aguja D. Déjale libre la vía 2.'],
    ['El patio postal','Los trenes correo usan ambas vías. Comprueba el número de vía en el horario.'],
    ['Turno de noche','Deja libre la vía 1 para el tren que viene de frente. Vigila también el tren de la vía 2.'],

    ['Expreso imperial','Empire 999 es más rápida que D&RG 278. Cambia las agujas con antelación.'],
    ['Billete de vuelta','Elige Kansas City en la aguja E. Tras la parada, espera la señal verde y toca «Dar salida».'],
    ['Rumbo a Chicago','Comprueba la ciudad en la aguja E. Toca «Dar salida» para que el tren se ponga en marcha.'],
    ['La gran estación','Revisa las dos vías. Vigila los trenes que vienen de frente y las horas de salida.'],

    ['¡A la mesa!','El tren ya tiene coche comedor. El primer tren de pasajeros va a la vía terminal 1.'],
    ['Correo del norte','Envía el tren correo a Albany. Luego deja libre la vía 1 para el tren que viene de frente.'],
    ['El corredor','Los dos primeros trenes pasan sin parar. Deja libres ambas vías.'],
    ['Último aviso','Tres salidas y dos destinos. Antes de cada salida, comprueba la ciudad en la aguja E.'],

    ['Bajo la cúpula','El vagón cisterna va a la vía terminal 3. El tren correo pasará sin parar por la vía 2.'],
    ['Rumbo al sur','Envía el primer tren a Raleigh. Para la segunda salida, elige Newport News.'],
    ['Entrega urgente','El tren de mercancías se detendrá en la vía terminal 4 antes de que el tren correo salga de la estación.'],
    ['Dos orillas','Deja libre la vía 1 para los trenes que vienen de frente. Toca «Dar salida» cuando el semáforo esté en verde.'],

    ['Luces de Nueva York','PRR 1223 llega a la vía terminal 1 junto a la estación. La vía terminal 4 está en el depósito, cerca de la aguja D.'],
    ['La línea principal','El primer tren sale hacia Filadelfia y el segundo hacia Pittsburgh. Cambia la aguja E entre ambas salidas.'],
    ['En ambas vías','Hay trenes en ambas vías. Escucha los silbatos de los que vienen de frente.'],
    ['Expreso del Hudson','Revisa la vía 1 tras la salida. Déjala libre para los trenes de paso.'],
    ['Jefe de tráfico','Guía todos los trenes según el horario. Envía el último a Filadelfia.']
  ],
  wagons: [
    'Vagón plataforma','Diligencia','Vagón cerrado','Coche correo','Coche de primera clase','Coche de segunda clase',
    'Vagón cisterna','Coche comedor','Plataforma con leña'
  ],
  engines: [
    ['Davis y Gartner','Va despacio. Hay tiempo para practicar con las agujas.','El movimiento de las palancas y las bielas les valió a estas locomotoras el apodo de «saltamontes».'],
    ['Stephenson & Co.','Algo más rápida que Atlantic.','Más tarde se añadieron dos ruedas delanteras para suavizar el paso por las curvas.'],
    ['Rogers · Paterson','Más rápida que John Bull.','Cada una de las cuatro ruedas motrices mide 1,57 m de diámetro.'],
    ['Schenectady Works','Más rápida que General. Prepara las agujas con tiempo.','En 1869, Jupiter quemaba leña y tenía una chimenea que se ensanchaba en la parte superior.'],
    ['Rogers · Paterson','Más rápida que General, algo más lenta que Jupiter.','En su encuentro con Jupiter en 1869, la n.º 119 llevaba una chimenea recta y carbón en el ténder.'],
    ['Baldwin · Filadelfia','La más lenta del depósito.','Ocho ruedas motrices ayudaban a la locomotora a arrastrar trenes pesados cuesta arriba.'],
    ['NYC · West Albany','La más rápida. Prepara la ruta con tiempo.','Con 2,18 m de diámetro, cada rueda motriz superaba la estatura de un adulto.'],
    ['Juniata · Altoona','Solo Empire 999 es más rápida.','Con ruedas motrices de 1,73 m de diámetro, remolcó trenes de pasajeros durante 45 años.']
  ]
}
