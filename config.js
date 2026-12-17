/* =====================================================================
   CONFIGURACIÓN — aquí se subdivide por finca.
   Lo que dice (ejemplo) se reemplaza con los datos reales.
   meta = rendimiento esperado POR HORA efectiva (null = sin meta aún).
   ===================================================================== */
const CONFIG = {
  EMPRESA: "Mil Colinas",
  SYNC_URL: "https://script.google.com/macros/s/AKfycby6JICrtMzh_gQgNVcHPXUUrjmmc9Ep7YnAOSMenMWOVeaTtD5YKAmWGgbCs0C8D__J/exec",
  // Dirección del Apps Script de PROGRAMACIÓN (la misma para aguacate y arándano). Vacío = se guarda solo en el celular.
  PROG_URL: "https://script.google.com/macros/s/AKfycbwyokxmVEdNOlhlk-JdqIxiFSXaA3ND16oXyc-4pm7y68a5AB2saj_jsIZMeaTpfK9u2Q/exec",
  JORNADA_H: 8.5,   // horas de un jornal, para estimar jornales
  UNIDADES: ["árboles","plantas","kg","g","bultos","canastillas","m²","ha","metros","hoyos","puntos","litros","bombadas","tanques","camas","trampas","hormigueros","viajes","m³"],
  // La clave de supervisor ahora se revisa en la Google Sheet (Apps Script), no aquí.

  LABORES: {
    "Aguacate Hass": [
      {c:"H01", n:"Herbicida en plateo",                                   u:"árboles", meta:null},
      {c:"H02", n:"Herbicida por surco",                                   u:"árboles", meta:null},
      {c:"H03", n:"Herbicida en área completa",                            u:"m²",      meta:null},
      {c:"H04", n:"Deshierba manual de platos",                            u:"árboles", meta:null},
      {c:"H05", n:"Guadaña por parejo",                                    u:"árboles", meta:null},
      {c:"H06", n:"Guadaña en bandas",                                     u:"árboles", meta:null},
      {c:"H07", n:"Guadaña de vías, bordes y zonas comunes",               u:"metros",  meta:null},
      {c:"H08", n:"Fertilización granulada",                               u:"árboles", meta:null},
      {c:"H09", n:"Enmiendas (cal)",                                       u:"árboles", meta:null},
      {c:"H10", n:"Materia orgánica",                                      u:"árboles", meta:null},
      {c:"H30", n:"Descompactación",                                       u:"árboles", meta:null},
      {c:"H11", n:"Mulch",                                                 u:"árboles", meta:null},
      {c:"H12", n:"Despunte",                                              u:"árboles", meta:null},
      {c:"H13", n:"Poda (realce, abrir centro, altura, sanitaria)",        u:"árboles", meta:null},
      {c:"H14", n:"Poda sencilla (una rama)",                              u:"árboles", meta:null},
      {c:"H15", n:"Sellado y cicatrización",                               u:"árboles", meta:null},
      {c:"H29", n:"Recolección de madera de podas",                        u:"árboles", meta:null},
      {c:"H35", n:"Repicada de poda",                                      u:"árboles", meta:null},
      {c:"H27", n:"Drench",                                                u:"árboles", meta:null},
      {c:"H28", n:"Control de hormiga arriera",                            u:"hormigueros", meta:null},
      {c:"H16", n:"Monitoreo de plagas y enfermedades",                    u:"árboles", meta:null},
      {c:"H17", n:"Tanqueo de dron",                                       u:"ha",      meta:null},
      {c:"H31", n:"Piloto de dron",                                        u:"ha",      meta:null},
      {c:"H18", n:"Aspersión / fumigación con estacionaria",               u:"árboles", meta:null},
      {c:"H19", n:"Cosecha",                                               u:"canastillas", meta:null},
      {c:"H20", n:"Cargue y descargue de canastillas o fruta",             u:"canastillas", meta:null},
      {c:"H21", n:"Ahoyado",                                               u:"hoyos",   meta:null},
      {c:"H22", n:"Mecanización por punto",                                u:"puntos",  meta:null},
      {c:"H23", n:"Siembra",                                               u:"árboles", meta:null},
      {c:"H24", n:"Mantenimiento de vías (cunetas, embalastrado, zanjas)", u:"metros",  meta:null},
      {c:"H25", n:"Mantenimiento de drenajes",                             u:"metros",  meta:null},
      {c:"H26", n:"Infraestructura",                                       u:"",   meta:null},
      {c:"H32", n:"Caminos en lotes (retroexcavadora)",                    u:"metros",  meta:null},
      {c:"H33", n:"Mantenimiento de vías con retroexcavadora",            u:"metros",  meta:null},
      {c:"H34", n:"Reservorios (retroexcavadora)",                        u:"m³",      meta:null},
      {c:"H99", n:"Otra (describir en observaciones)",                     u:"",   meta:null}
    ],
    "Arándano": [
      {c:"A011", n:"Poda de mesa",                                    u:"plantas", meta:null},
      {c:"A012", n:"Poda de formación",                               u:"plantas", meta:null},
      {c:"A013", n:"Despunte / pinzado",                              u:"plantas", meta:null},
      {c:"A021", n:"Cosecha",                                      u:"kg",      meta:null},
      {c:"A022", n:"Selección y empaque",                          u:"kg",      meta:null},
      {c:"A031", n:"Deshierba de camas",                          u:"metros de cama", meta:null},
      {c:"A032", n:"Guadaña / limpieza de calles",                u:"m²",      meta:null},
      {c:"A041", n:"Aplicación fitosanitaria",                     u:"plantas", meta:null},
      {c:"A042", n:"Monitoreo de plagas y enfermedades",           u:"plantas", meta:null},
      {c:"A051", n:"Tutorado / amarre",                            u:"plantas", meta:null},
      {c:"A052", n:"Aplicación de sustrato / cascarilla",          u:"plantas", meta:null},
      {c:"A053", n:"Revisión y limpieza de goteros",               u:"camas",   meta:null},
      {c:"A99", n:"Otra (describir en observaciones)",                u:"",   meta:null}
    ]
  },

  // Rendimientos en ÁRBOLES:
  //  - marco = distancia de siembra (m x m) de la finca; marcoLote = lotes con otra distancia.
  //  - m² y ha se pasan a árboles con el marco; hoyos y puntos cuentan 1 por árbol.
  //  - kg/g de fertilización se pasan a árboles con la dosis por árbol (gramos).
  JORNAL_H: 8.5,
  DOSIS_G: {
    "H08": { // Fertilización granulada (g por árbol). Actualizar cuando cambie la dosis.
      "El Porvenir": {"Lote 1":914, "Lote 2":980, "Lote 3":980, "Lote 4":1000},
      "La Morelia": 650,
      "Huerto Palermo": 450
    }
  },

  // Programación conjunta de Paltacs: labores y lotes del OTRO cultivo (para programar los dos en una sola semana).
  OTRO_CULTIVO: {"cultivo":"Arándano","labores":[{"c":"A01","n":"Lavado de sustrato","u":"bolsas"},{"c":"A36","n":"Llenado de bolsas","u":"bolsas"},{"c":"A02","n":"Desarmar panelas","u":"panelas"},{"c":"A03","n":"Siembra","u":"plantas"},{"c":"A37","n":"Resiembra","u":"plantas"},{"c":"A04","n":"Toma de datos: CE, pH, aforos y lectura de drenajes","u":"puntos"},{"c":"A05","n":"Preparar tanques","u":"tanques"},{"c":"A06","n":"Pesaje de fertilizantes","u":"kg"},{"c":"A07","n":"Revisión de sistema de riego (goteros tapados, desconectados)","u":"camas"},{"c":"A08","n":"Mantenimiento de sistema de riego (abrir válvulas, abrir tapones, lavado del sistema)","u":"válvulas"},{"c":"A39","n":"Lavado de filtros y tanques","u":""},{"c":"A09","n":"Despunte","u":"plantas"},{"c":"A10","n":"Poda de mesa","u":"plantas"},{"c":"A11","n":"Poda continua","u":"plantas"},{"c":"A12","n":"Poda de ramillas","u":"plantas"},{"c":"A13","n":"Poda de formación","u":"plantas"},{"c":"A14","n":"Cicatrización de podas","u":"plantas"},{"c":"A38","n":"Recoger y sacar material de poda","u":"plantas"},{"c":"A15","n":"Desflore","u":"plantas"},{"c":"A16","n":"Desfrute","u":"plantas"},{"c":"A17","n":"Monitoreo de plagas y enfermedades","u":"plantas"},{"c":"A18","n":"Tanquear motobomba","u":"tanques"},{"c":"A19","n":"Fumigar con estacionaria","u":"plantas"},{"c":"A20","n":"Fumigar con bomba de espalda","u":"bombadas"},{"c":"A21","n":"Drench","u":"plantas"},{"c":"A22","n":"Aplicación de herbicida","u":"bombadas"},{"c":"A23","n":"Desmalezar bolsas","u":"bolsas"},{"c":"A24","n":"Desmalezar surcos y caminos","u":"metros"},{"c":"A25","n":"Guadañar camino central","u":"metros"},{"c":"A26","n":"Guadañar por parejo","u":"m²"},{"c":"A27","n":"Guadañar caminos","u":"metros"},{"c":"A28","n":"Guadañar zonas comunes","u":"m²"},{"c":"A29","n":"Guadañar perímetro de invernadero","u":"metros"},{"c":"A30","n":"Cosecha","u":"kg"},{"c":"A31","n":"Pesar y empacar arándano","u":"kg"},{"c":"A40","n":"Cargue y descargue de insumos o fruta","u":"viajes"},{"c":"A32","n":"Hacer zanjas","u":"metros"},{"c":"A33","n":"Mantenimiento de vías","u":"metros"},{"c":"A34","n":"Mantenimiento de invernadero","u":""},{"c":"A35","n":"Orden y aseo","u":""},{"c":"A41","n":"Caminos en lotes (retroexcavadora)","u":"metros"},{"c":"A42","n":"Mantenimiento de vías con retroexcavadora","u":"metros"},{"c":"A43","n":"Reservorios (retroexcavadora)","u":"m³"},{"c":"A99","n":"Otra (describir en observaciones)","u":""}],"paltacs":{"lotes":["Paltacs 1 - Válvula 6","Paltacs 1 - Válvula 7","Paltacs 1 - Válvula 8","Paltacs 2 - Válvula 1","Paltacs 2 - Válvula 2","Paltacs 2 - Válvula 3","Paltacs 2 - Válvula 4","Paltacs 2 - Válvula 5","Paltacs 2 - Válvula 6","Paltacs 2 - Válvula 7"],"operarios":["Marta","John","Diana Herrera","Don José"],"lider":"Juliana"}},

  FINCAS: [
    {nombre:"La Morelia", lider:"Edwin", marco:"6x6", lotes:["Lote 1","Lote 2","Lote 3","Lote 4","Lote 5","Lote 6"],     cultivo:"Aguacate Hass", operarios:["Adalberto","Santiago","Francisco","Edwin","James","Don José"]},
    {nombre:"Huerto Palermo", lider:"Edwin", marco:"6x6", marcoLote:{"Lote 4":"6x5"}, lotes:["Lote 1","Lote 2","Lote 3","Lote 4"], cultivo:"Aguacate Hass", operarios:["Adalberto","Edwin","James","Don José"]},
    {nombre:"El Porvenir", lider:"James", marco:"6x6", lotes:["Lote 1","Lote 2","Lote 3","Lote 4"],    cultivo:"Aguacate Hass", operarios:["Jorge","Alexis","Edwin","James","Don José"]},
    {nombre:"San Luis", lider:"Felipe", marco:"6x5", lotes:["Lote 1","Lote 2","Lote 3"],       cultivo:"Aguacate Hass", operarios:["Yeison","Don Albeiro","Edwin","James","Don José"]},
    {nombre:"Paltacs", lider:"Felipe", marco:"7x7", lotes:["Lote 1","Lote 2","Lote 3","Lote 4"],        cultivo:"Aguacate Hass", operarios:["John","Marta","Diana Herrera","Edwin","James","Don José"]}
  ]
};
/* ===================================================================== */

