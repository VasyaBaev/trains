export default {
  stations: [
    ['Ellicott’s Mills','Maryland','Le dépôt en pierre de la Baltimore & Ohio'],
    ['Hanover Junction','Pennsylvanie','Une véranda en bois à la bifurcation'],
    ['Point of Rocks','Maryland','Une tour gothique à la jonction de deux lignes'],
    ['Sacramento','Californie','La grande halle en bois de la Central Pacific'],
    ['Durango','Colorado','La gare jaune de la ligne de montagne à voie étroite'],
    ['Holly','Michigan','Une gare en brique aux larges avant-toits'],
    ['Saint-Louis','Missouri','La tour de l’horloge au-dessus des arches d’Union Station','Chicago','Kansas City'],
    ['Boston','Massachusetts','La façade incurvée de South Station','Albany','Providence'],
    ['Richmond','Virginie','L’horloge sous le dôme de Main Street','Newport News','Raleigh'],
    ['New York','État de New York','Penn Station. Les trains à vapeur circulaient sur les voies d’approche extérieures.','Philadelphie','Pittsburgh']
  ],
  shifts: [
    ['Premier aiguillage','Touchez l’aiguillage A. Envoyez le fret sur la voie en impasse 2, puis les voyageurs sur la voie en impasse 1.'],

    ['Sans arrêt','Le premier train passe sans s’arrêter. Choisissez la voie 1 à l’aiguillage B.'],
    ['Le messager','Envoyez le train postal sur la voie en impasse 2. Libérez ensuite la voie 1.'],

    ['La haute flèche','L’aiguillage C mène à la voie en impasse 3 ou à l’aiguillage A. Vérifiez le numéro de voie.'],
    ['Première classe','Pour la voiture de première classe, choisissez la voie en impasse 1 à l’aiguillage A.'],
    ['À deux vitesses','Jupiter est plus rapide que General. Surveillez le décompte avant l’aiguillage.'],

    ['En sens inverse','À l’aiguillage B, dirigez le premier train vers le quai. Gardez la voie 1 libre pour le train qui arrive en face.'],
    ['Deux locomotives','Union Pacific 119 et Jupiter ont des sifflets distincts. Envoyez d’abord le fret sur la voie en impasse 3.'],
    ['Cap à l’ouest','Deux fois pendant le service, libérez la voie 1 pour un train venant en sens inverse.'],

    ['Fret en montagne','La lourde locomotive tire lentement son wagon-citerne. Vous avez le temps de tout vérifier.'],
    ['Le col','Laissez passer le train qui arrive en face sur la voie 1. Dirigez ensuite le train postal vers la voie en impasse 1.'],
    ['Descente au soir','Touchez une ligne des horaires pour rejoindre le bon aiguillage. Faites glisser la carte avec le doigt.'],

    ['Deuxième voie','À l’aiguillage D, choisissez la voie en impasse 4 pour un arrêt ou la voie 2 pour un passage sans arrêt.'],
    ['Deux coups de sifflet','Le second train entre deux secondes plus tard et atteint l’aiguillage D en premier. Gardez la voie 2 libre.'],
    ['La gare postale','Les trains postaux empruntent les deux voies. Vérifiez le numéro de voie dans les horaires.'],
    ['Service de nuit','Gardez la voie 1 libre pour le train qui arrive en face. Surveillez aussi le train de la voie 2.'],

    ['L’Express impérial','Empire 999 est plus rapide que D&RG 278. Réglez les aiguillages à l’avance.'],
    ['Billet de retour','Choisissez Kansas City à l’aiguillage E. Après l’arrêt, attendez le feu vert et touchez « Départ ».'],
    ['Cap sur Chicago','Vérifiez la ville à l’aiguillage E. Touchez « Départ » pour faire partir le train.'],
    ['La grande gare','Vérifiez les deux voies. Surveillez les trains venant en sens inverse et les heures de départ.'],

    ['À table !','Une voiture-restaurant rejoint le convoi. Le premier train de voyageurs va sur la voie en impasse 1.'],
    ['Courrier du Nord','Envoyez le train postal à Albany. Libérez ensuite la voie 1 pour le train qui arrive en face.'],
    ['Le corridor','Les deux premiers trains passent sans s’arrêter. Gardez les deux voies libres.'],
    ['Dernier appel','Trois départs, deux destinations. Vérifiez la ville à l’aiguillage E avant chaque départ.'],

    ['Sous le dôme','Le wagon-citerne va sur la voie en impasse 3. Le train postal passe sans arrêt sur la voie 2.'],
    ['Cap au sud','Envoyez le premier train à Raleigh. Pour le second départ, choisissez Newport News.'],
    ['Livraison express','Le train de fret s’arrêtera sur la voie en impasse 4 avant que le train postal quitte la gare.'],
    ['Les deux rives','Gardez la voie 1 libre pour les trains venant en sens inverse. Touchez « Départ » quand le feu passe au vert.'],

    ['Lueurs de New York','PRR 1223 arrive en gare sur la voie en impasse 1. La voie en impasse 4 est au dépôt, près de l’aiguillage D.'],
    ['La grande ligne','Le premier train part pour Philadelphie, le second pour Pittsburgh. Changez l’aiguillage E entre les deux départs.'],
    ['Sur les deux voies','Les trains roulent sur les deux voies. Écoutez les sifflets des trains venant en sens inverse.'],
    ['L’Express de l’Hudson','Après le départ, vérifiez la voie 1. Gardez-la libre pour les trains de passage.'],
    ['Chef de circulation','Faites respecter les horaires de tous les trains. Envoyez le dernier à Philadelphie.']
  ],
  wagons: [
    'Wagon plat','Diligence','Wagon couvert','Wagon postal','Voiture de première classe','Voiture de seconde classe',
    'Wagon-citerne','Voiture-restaurant','Wagon plat chargé de bûches'
  ],
  engines: [
    ['Davis et Gartner','Sa lenteur laisse le temps de découvrir les aiguillages.','Le mouvement des leviers et des bielles a valu à ces locomotives le surnom de « sauterelles ».'],
    ['Stephenson & Co.','Un peu plus rapide qu’Atlantic.','Deux roues avant ont été ajoutées par la suite pour adoucir le passage en courbe.'],
    ['Rogers · Paterson','Plus rapide que John Bull.','Les quatre roues motrices mesurent chacune 1,57 m de diamètre.'],
    ['Schenectady Works','Plus rapide que General. Préparez les aiguillages à l’avance.','En 1869, Jupiter brûlait du bois et sa cheminée s’évasait vers le haut.'],
    ['Rogers · Paterson','Plus rapide que General, juste derrière Jupiter.','Lors de sa rencontre avec Jupiter en 1869, la n° 119 avait une cheminée droite et du charbon dans son tender.'],
    ['Baldwin · Philadelphie','La plus lente du dépôt.','Huit roues motrices aidaient cette locomotive à tirer de lourds convois en montée.'],
    ['NYC · West Albany','La plus rapide. Préparez le trajet à l’avance.','Avec 2,18 m de diamètre, chaque roue motrice dépassait la taille d’un adulte.'],
    ['Juniata · Altoona','Seule Empire 999 est plus rapide.','Avec ses roues motrices de 1,73 m de diamètre, elle a tracté des trains de voyageurs pendant 45 ans.']
  ]
}
