import {lang,pack} from '../locale.mjs'

const rules={
  ru:[
    ['Откройте расписание.','Тупик означает остановку, путь и город — проезд без остановки. Пока расписание открыто, время стоит.'],
    ['Нажмите стрелку с нужной буквой.','Золотая линия покажет направление. Под поездом стрелка заблокирована.'],
    ['Следите за отсчётом до стрелки.','Нажмите на строку поезда, чтобы найти её. Карту можно двигать пальцем или ползунком.'],
    ['Для отправления','выберите город на стрелке Д. Когда семафор станет зелёным, нажмите «Отправить».']
  ],
  en:[
    ['Open the timetable.','A bay means a stop. A track and city mean the train passes through. Time stands still while you read.'],
    ['Tap the switch with the matching letter.','The gold line shows the route. A switch locks while a train crosses it.'],
    ['Watch the countdown.','Tap a train’s row to find its next switch. Drag the map or use the slider to look around.'],
    ['For departures,','set switch E to the right city. When the signal turns green, tap Dispatch.']
  ],
  de:[
    ['Öffne den Fahrplan.','Am Stumpfgleis hält der Zug. Bei Gleis und Stadt fährt er durch. Beim Lesen steht die Zeit still.'],
    ['Tippe auf die Weiche mit dem passenden Buchstaben.','Die goldene Linie zeigt den Fahrweg. Unter dem Zug ist die Weiche gesperrt.'],
    ['Achte auf den Countdown.','Tippe auf die Zeile des Zugs, um die nächste Weiche zu finden. Bewege die Karte mit dem Finger oder dem Regler.'],
    ['Für die Abfahrt','stelle Weiche E auf die Zielstadt. Tippe bei Grün auf „Abfahren“.']
  ],
  es:[
    ['Abre el horario.','El tren para en una vía terminal. Si ves una vía y una ciudad, pasa de largo. El tiempo se detiene mientras lees.'],
    ['Toca la aguja con la letra indicada.','La línea dorada marca la ruta. La aguja se bloquea al pasar el tren.'],
    ['Vigila la cuenta atrás.','Toca la fila del tren para ver la siguiente aguja. Mueve el mapa con el dedo o el deslizador.'],
    ['Para dar salida,','elige la ciudad en la aguja E. Cuando el semáforo se ponga verde, toca «Dar salida».']
  ],
  fr:[
    ['Ouvrez les horaires.','Un train s’arrête sur une voie en impasse. Une voie et une ville indiquent un passage sans arrêt. La lecture met le jeu en pause.'],
    ['Touchez l’aiguillage de la lettre indiquée.','La ligne dorée montre le trajet. L’aiguillage se bloque sous le train.'],
    ['Surveillez le compte à rebours.','Touchez la ligne du train pour voir le prochain aiguillage. Déplacez la carte au doigt ou avec le curseur.'],
    ['Pour un départ,','choisissez la ville à l’aiguillage E. Au feu vert, touchez « Départ ».']
  ]
}
export const instructions=pack.help??rules[lang]
