// Eco-regeling (GLB): punten, waarden en drempels per jaar. Bedragen staan alleen hier; sim.js en renderend.js lezen ze.
// Nagekeken op 22 december 2026 bij RVO. Nieuw jaar: blok onder `jaren` toevoegen en de punten opnieuw vergelijken.
window.NNL_REGELS={eco:{
  doelen:['Klimaat','Bodem en lucht','Water','Landschap','Biodiversiteit'],
  // Punten per ha, in de volgorde van `doelen`. Gelijk in 2026 en 2027.
  activiteiten:{
    bufferAkker:{naam:'Kruidenrijke bufferstrook langs bouwland',p:[2,4,4,30,20]},
    bufferGras:{naam:'Kruidenrijke bufferstrook langs grasland',p:[0,0,3,30,20]},
    braak:{naam:'Groene braak',p:[2,4,0,10,40]},
    kruidengras:{naam:'Grasland met kruiden',p:[2,4,1,3,1]},
    langjarig:{naam:'Langjarig grasland',p:[4,4,3,1,1]},
    groenbedekking:{naam:'Groenbedekking',p:[2,3,3,1,1]},
    rustgewas:{naam:'Rustgewas',p:[4,4,4,2,2]},
    eiwit:{naam:'Stikstofbindend gewas',p:[3,2,0,1,1]},
    weide1500:{naam:'Weidegang min. 1.500 uur',p:[2,3,0,2,1]},
    weide2500:{naam:'Weidegang min. 2.500 uur',p:[3,4,0,2,2]},
  },
  minTotaal:5, // punten per ha over het hele bedrijf, beide jaren
  jaren:{
    // waarde = euro per ha [regio 1, regio 2]; min = punten per ha per doel [regio 1, regio 2]
    2026:{
      bron:'RVO, Punten en waarde eco-activiteiten 2026 (november 2025)',
      url:'https://www.rvo.nl/subsidies-financiering/glb-2026/eco-regeling',
      waarde:{bufferAkker:[1026,1026],bufferGras:[642,642],braak:[2868,3961],kruidengras:[181,181],langjarig:[91,91],groenbedekking:[51,51],rustgewas:[105,60],eiwit:[415,585],weide1500:[45,45],weide2500:[45,45]},
      min:[[1.5,.75,.75,.5,1.5],[1.25,1.25,.75,.75,1]],
      niveaus:[['goud',200],['zilver',100],['brons',60]],
    },
    2027:{
      bron:'RVO, Punten en waarde eco-activiteiten 2027 (november 2026)',
      url:'https://www.rvo.nl/subsidies-financiering/glb/eco-regeling-2027',
      waarde:{bufferAkker:[1026,1026],bufferGras:[812,812],braak:[2868,3961],kruidengras:[184,184],langjarig:[115,115],groenbedekking:[51,51],rustgewas:[105,60],eiwit:[415,585],weide1500:[54,54],weide2500:[54,54]},
      min:[[1.5,.75,.75,.5,1],[1.25,1.25,.75,.75,.5]],
      maxPremie:200, // premie = gemiddelde waarde per ha, tot dit maximum; lager als het landelijke budget op is
    },
  },
}};
