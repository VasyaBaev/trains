import {lang,pack} from '../locale.mjs'

// Сначала фиксируем исход смены. На передовице он становится подсказкой
// диспетчера, если для конкретной ошибки нет более точного совета.
export const report=pack.report??{
  ru:{
    late:city=>'Пропущено отправление. Направление — '+city+'. Когда семафор станет зелёным, нажмите «Отправить».',
    wrongExit:(key,city,target)=>'На стрелке '+key+' выбран город '+city+'. Пункт назначения по расписанию — '+target+'.',
    derail:(bay,route)=>'Скорый не успел затормозить в тупике '+bay+'. Выберите «'+route+'».',
    missed:target=>'Пропущена остановка в тупике '+target+'. Поезд прошёл насквозь.',
    wrongBay:(bay,target)=>'Поезд прибыл в тупик '+bay+'. Его ждали в тупике '+target+'.',
    collision:key=>'Лобовое столкновение на пути 1. Направьте поезд к перрону до прохода стрелки '+key+'.',
    win:'Все рейсы выполнены.'
  },
  en:{
    late:city=>'Missed departure for '+city+'. Tap Dispatch when the signal turns green.',
    wrongExit:(key,city,target)=>'Switch '+key+' led to '+city+'. The timetable called for '+target+'.',
    derail:(bay,route)=>'The express could not stop in Bay '+bay+'. Select “'+route+'”.',
    missed:target=>'The train ran straight through and missed its stop in Bay '+target+'.',
    wrongBay:(bay,target)=>'The train arrived in Bay '+bay+'. It was due in Bay '+target+'.',
    collision:key=>'Head-on collision on Track 1. Set switch '+key+' toward the platform before the train reaches it.',
    win:'All trains ran as scheduled.'
  },
  de:{
    late:city=>'Abfahrt nach '+city+' verpasst. Tippe auf „Abfahren“, sobald das Signal grün ist.',
    wrongExit:(key,city,target)=>'Weiche '+key+' führte nach '+city+'. Laut Fahrplan war '+target+' das Ziel.',
    derail:(bay,route)=>'Der Schnellzug konnte auf Stumpfgleis '+bay+' nicht mehr bremsen. Wähle „'+route+'“.',
    missed:target=>'Der Zug fuhr durch und verpasste den Halt auf Stumpfgleis '+target+'.',
    wrongBay:(bay,target)=>'Der Zug kam auf Stumpfgleis '+bay+' an. Erwartet wurde er auf Stumpfgleis '+target+'.',
    collision:key=>'Frontalzusammenstoß auf Gleis 1. Stelle Weiche '+key+' rechtzeitig in Richtung Bahnsteig.',
    win:'Alle Züge sind nach Fahrplan gefahren.'
  },
  es:{
    late:city=>'Se pasó la hora de salida hacia '+city+'. Toca «Dar salida» cuando el semáforo esté en verde.',
    wrongExit:(key,city,target)=>'La aguja '+key+' apuntaba a '+city+'. Según el horario, el destino era '+target+'.',
    derail:(bay,route)=>'El expreso no pudo frenar en la vía terminal '+bay+'. Elige «'+route+'».',
    missed:target=>'El tren pasó de largo sin parar en la vía terminal '+target+'.',
    wrongBay:(bay,target)=>'El tren llegó a la vía terminal '+bay+'. Lo esperaban en la vía terminal '+target+'.',
    collision:key=>'Choque frontal en la vía 1. Orienta la aguja '+key+' hacia el andén antes de que llegue el tren.',
    win:'Todos los trenes cumplieron el horario.'
  },
  fr:{
    late:city=>'Départ manqué pour '+city+'. Touchez « Départ » dès que le feu passe au vert.',
    wrongExit:(key,city,target)=>'L’aiguillage '+key+' menait à '+city+'. Les horaires indiquaient '+target+'.',
    derail:(bay,route)=>'L’express n’a pas pu freiner sur la voie en impasse '+bay+'. Choisissez « '+route+' ».',
    missed:target=>'Le train a traversé la gare sans s’arrêter sur la voie en impasse '+target+'.',
    wrongBay:(bay,target)=>'Le train est arrivé sur la voie en impasse '+bay+'. On l’attendait sur la voie en impasse '+target+'.',
    collision:key=>'Collision frontale sur la voie 1. Orientez l’aiguillage '+key+' vers le quai avant l’arrivée du train.',
    win:'Tous les trains ont respecté les horaires.'
  }
}[lang]

// Каждый сюжет состоит из заголовка и текста. Имя поезда с номером
// открывает заметку, а тип груза определяет, кто его ждал на станции.
export const paper=pack.paper??{
  ru:{
    edition:'Срочный выпуск',issue:n=>'№ '+n+' · 2 цента',date:y=>'18 декабря '+y,telegram:'Из телеграммы диспетчера',
    alt:['Начальник станции у состава','Поезд проезжает мимо пассажиров','Два паровоза на одном пути','Паровоз у разбитого упора'],
    subject:(type,id,name)=>type+' поезд № '+id+' с паровозом «'+name+'»',
    crowd:{freight:'Грузчики ждали в',mail:'Почту ждали в',passenger:'Пассажиры ждали в'},
    collision:['Поезда столкнулись!',who=>who+' оказался на пути 1 со встречным составом.'],
    derail:['Экспресс сошёл с рельсов!',(who,track,bay)=>who+' вместо проезда по пути '+track+' попал в тупик '+bay+'.'],
    wrongExit:['Поезд ушёл в другую сторону',who=>who+' покинул станцию по соседней ветке.'],
    late:['Поезд остался у перрона',who=>who+' не получил сигнала к отправлению. Время вышло, а состав всё ещё стоит на станции.'],
    missed:['Мимо станции без остановки!',(who,track)=>who+' прошёл по пути '+track+'. На перроне его ждали напрасно.'],
    wrongBay:['Ошибка маршрута',(who,bay,crowd,target)=>who+' прибыл в тупик '+bay+'. '+crowd+' тупике '+target+'.'],
    platform:(key,target)=>'На стрелке '+key+' выберите ветку к перрону. Поезду нужен тупик '+target+'.',
    guide:key=>'Перед подходом поезда переведите стрелку '+key+'. Сверьте золотую линию с номером тупика.'
  },
  en:{
    edition:'Extra edition',issue:n=>'No. '+n+' · 2 cents',date:y=>'December 18, '+y,telegram:'Dispatcher’s telegram',
    alt:['Stationmaster beside the train','A train passes the waiting passengers','Two locomotives on one track','A locomotive at a broken buffer stop'],
    subject:(type,id,name)=>type+' train No. '+id+', hauled by '+name+',',
    crowd:{freight:'The porters',mail:'The postal clerks',passenger:'The passengers'},
    collision:['Head-on collision!',who=>who+' met an oncoming train on Track 1.'],
    derail:['Express derails!',(who,track,bay)=>who+' ran into Bay '+bay+' instead of passing through on Track '+track+'.'],
    wrongExit:['Train takes the wrong line',who=>who+' left the station on the wrong branch.'],
    late:['Train stranded at the platform',who=>who+' never got the signal to leave. Departure time came and went.'],
    missed:['Train speeds past station!',(who,track)=>who+' ran through on Track '+track+'. Those on the platform waited in vain.'],
    wrongBay:['Train pulls into wrong bay',(who,bay,crowd,target)=>who+' arrived in Bay '+bay+'. '+crowd+' were waiting in Bay '+target+'.'],
    platform:(key,target)=>'Set switch '+key+' toward the platform. The train is due in Bay '+target+'.',
    guide:key=>'Set switch '+key+' before the train arrives. Check that the gold line leads to the right bay.'
  },
  de:{
    edition:'Sonderausgabe',issue:n=>'Nr. '+n+' · 2 Cent',date:y=>'18. Dezember '+y,telegram:'Telegramm des Fahrdienstleiters',
    alt:['Bahnhofsvorsteher am Zug','Ein Zug fährt an den Reisenden vorbei','Zwei Lokomotiven auf einem Gleis','Eine Lok vor dem zerstörten Prellbock'],
    subject:(type,id,name)=>'Der '+type+' Nr. '+id+' mit der Lok '+name,
    crowd:{freight:'Die Ladearbeiter',mail:'Die Postbeamten',passenger:'Die Reisenden'},
    collision:['Zwei Züge kollidieren!',who=>who+' stieß auf Gleis 1 mit einem Gegenzug zusammen.'],
    derail:['Schnellzug entgleist!',(who,track,bay)=>who+' fuhr auf Stumpfgleis '+bay+' statt über Gleis '+track+' durch den Bahnhof.'],
    wrongExit:['Zug fährt in die falsche Richtung',who=>who+' verließ den Bahnhof auf der falschen Strecke.'],
    late:['Zug bleibt am Bahnsteig',who=>who+' wartete vergeblich auf das Abfahrtsignal. Die Abfahrtszeit verstrich.'],
    missed:['Zug fährt ohne Halt durch!',(who,track)=>who+' fuhr auf Gleis '+track+' durch. Am Bahnsteig wartete man vergeblich.'],
    wrongBay:['Zug auf falschem Gleis',(who,bay,crowd,target)=>who+' traf auf Stumpfgleis '+bay+' ein. '+crowd+' warteten an Stumpfgleis '+target+'.'],
    platform:(key,target)=>'Stelle Weiche '+key+' in Richtung Bahnsteig. Der Zug muss auf Stumpfgleis '+target+'.',
    guide:key=>'Stelle Weiche '+key+' vor der Ankunft. Prüfe, ob die goldene Linie zum richtigen Stumpfgleis führt.'
  },
  es:{
    edition:'Edición especial',issue:n=>'N.º '+n+' · 2 centavos',date:y=>'18 de diciembre de '+y,telegram:'Telegrama del jefe de circulación',
    alt:['Jefe de estación junto al tren','Un tren pasa de largo ante los pasajeros','Dos locomotoras en la misma vía','Una locomotora junto a la topera destrozada'],
    subject:(type,id,name)=>'El tren de '+type.toLowerCase()+' n.º '+id+', con la locomotora '+name+',',
    crowd:{freight:'Los mozos',mail:'Los carteros',passenger:'Los pasajeros'},
    collision:['¡Choque frontal!',who=>who+' chocó con otro tren que venía de frente por la vía 1.'],
    derail:['¡Descarrila el expreso!',(who,track,bay)=>who+' entró en la vía terminal '+bay+' en vez de seguir por la vía '+track+'.'],
    wrongExit:['El tren toma el ramal equivocado',who=>who+' salió de la estación en otra dirección.'],
    late:['El tren se queda en el andén',who=>who+' no recibió la señal de salida a tiempo y sigue en la estación.'],
    missed:['¡El tren pasa de largo!',(who,track)=>who+' pasó por la vía '+track+' sin parar. En el andén lo esperaron en vano.'],
    wrongBay:['El tren llega a otra vía',(who,bay,crowd,target)=>who+' llegó a la vía terminal '+bay+'. '+crowd+' esperaban en la vía terminal '+target+'.'],
    platform:(key,target)=>'Orienta la aguja '+key+' hacia el andén. El tren debe parar en la vía terminal '+target+'.',
    guide:key=>'Cambia la aguja '+key+' antes de que llegue el tren. Comprueba que la línea dorada lleve a la vía terminal correcta.'
  },
  fr:{
    edition:'Édition spéciale',issue:n=>'N° '+n+' · 2 cents',date:y=>'18 décembre '+y,telegram:'Télégramme du régulateur',
    alt:['Le chef de gare près du train','Un train passe devant les voyageurs','Deux locomotives sur la même voie','Une locomotive devant un heurtoir brisé'],
    subject:(type,id,name,kind)=>'Le train '+(kind==='mail'?'postal':'de '+type.toLowerCase())+' n° '+id+', tiré par '+name+',',
    crowd:{freight:'Les manutentionnaires',mail:'Les postiers',passenger:'Les voyageurs'},
    collision:['Collision frontale !',who=>who+' a heurté un train qui arrivait en sens inverse sur la voie 1.'],
    derail:['L’express déraille !',(who,track,bay)=>who+' a pris la voie en impasse '+bay+' au lieu de traverser la gare par la voie '+track+'.'],
    wrongExit:['Le train se trompe de direction',who=>who+' a quitté la gare par le mauvais embranchement.'],
    late:['Le train reste à quai',who=>who+' n’a pas reçu le signal de départ à temps et reste en gare.'],
    missed:['Le train passe sans s’arrêter !',(who,track)=>who+' a filé sur la voie '+track+'. Sur le quai, on l’a attendu en vain.'],
    wrongBay:['Le train se trompe de voie',(who,bay,crowd,target)=>who+' est arrivé sur la voie en impasse '+bay+'. '+crowd+' attendaient sur la voie en impasse '+target+'.'],
    platform:(key,target)=>'Orientez l’aiguillage '+key+' vers le quai. Le train doit s’arrêter sur la voie en impasse '+target+'.',
    guide:key=>'Réglez l’aiguillage '+key+' avant l’arrivée du train. La ligne dorée doit mener à la bonne voie en impasse.'
  }
}[lang]
