// The pictures under Mini crucigrama's squares (games/crucigrama.tsx),
// uncovered as its words are found: paintings Hola already has, the views
// from its stories, each with its name and a line on what it shows.

export interface Postal {
  // The painting's name in data/pictures.ts
  img: string
  es: string
  no: string
  // Where the middle of it lies, across, in per cent
  x?: number
}

export const POSTALES: Array<Postal> = [
  {
    img: 'stories/viaje/viaje-alicante',
    es: 'La noche de San Juan, Alicante',
    no: 'Fyrverkeri over borgen Santa Bárbara',
  },
  {
    img: 'stories/viaje/viaje-barcelona',
    es: 'La Sagrada Familia, Barcelona',
    no: 'Gaudís søyler, som trær av stein',
  },
  {
    img: 'stories/viaje/viaje-cadaques',
    es: 'Cadaqués',
    no: 'Hvite hus og båter ved Costa Brava',
  },
  {
    img: 'stories/viaje/viaje-cordoba',
    es: 'La Mezquita, Córdoba',
    no: 'Skogen av søyler i den gamle moskeen',
  },
  {
    img: 'stories/viaje/viaje-creus',
    es: 'El cabo de Creus',
    no: 'Fyret der fastlands-Spania er lengst øst',
  },
  {
    img: 'stories/viaje/viaje-granada',
    es: 'La Alhambra, Granada',
    no: 'Det røde slottet under Sierra Nevada',
  },
  {
    img: 'stories/viaje/viaje-murcia',
    es: 'La huerta de Murcia',
    no: 'Sitroner og fersken fra Spanias kjøkkenhage',
    x: 70,
  },
  {
    img: 'stories/viaje/viaje-sevilla',
    es: 'El puente de Triana, Sevilla',
    no: 'Broen over Guadalquivir om natten',
    x: 60,
  },
  {
    img: 'stories/viaje/viaje-valencia',
    es: 'Una paella en la huerta, Valencia',
    no: 'Søndagsmiddag over bål av appelsintre',
    x: 62,
  },
  {
    img: 'stories/quijote/molinos',
    es: 'Los molinos de La Mancha',
    no: 'Don Quijote mot vindmøllene',
    x: 60,
  },
  {
    img: 'home/dusk',
    es: 'Atardecer en La Mancha',
    no: 'Solnedgang over sletten',
    x: 78,
  },
  {
    img: 'stories/caso/caso-portlligat',
    es: 'Portlligat',
    no: 'Bukta like ved Cadaqués',
  },
  {
    img: 'stories/leyendas/leyendas-manrique',
    es: 'Un claustro en ruinas, Soria',
    no: 'Klosterruinen i en av Bécquers legender',
  },
  {
    img: 'stories/leyendas/leyendas-rayo',
    es: 'La luna sobre el Duero',
    no: 'Elven ved Soria, i månelys',
  },
]
