// The stamps of the week's challenge (lib/reto.ts): each week with all
// three games done gives the next, a year of Spanish feasts from New
// Year's Eve round to Christmas, and then round again

export interface Fiesta {
  id: string
  es: string
  no: string
}

export const FIESTAS: Array<Fiesta> = [
  { id: 'nochevieja', es: 'Nochevieja', no: 'Tolv druer ved midnatt' },
  { id: 'reyes', es: 'Los Reyes Magos', no: 'Hellige tre kongers kake' },
  { id: 'carnaval', es: 'El Carnaval', no: 'Karneval med masker' },
  { id: 'fallas', es: 'Las Fallas', no: 'Bål og fyrverkeri i Valencia' },
  { id: 'san-jordi', es: 'Sant Jordi', no: 'Roser og bøker i Barcelona' },
  {
    id: 'patios',
    es: 'Los patios de Córdoba',
    no: 'Bakgårder fulle av blomster',
  },
  { id: 'san-juan', es: 'La noche de San Juan', no: 'Sankthansbål på stranda' },
  { id: 'velas', es: 'La noche de las velas', no: 'Levende lys i Pedraza' },
  { id: 'paloma', es: 'La verbena de la Paloma', no: 'Lirekasse i Madrid' },
  { id: 'vendimia', es: 'La vendimia', no: 'Druehøsten i Jerez' },
  { id: 'castanada', es: 'La castañada', no: 'Ristede kastanjer om høsten' },
  { id: 'navidad', es: 'La Navidad', no: 'Julestjerner og turrón' },
]

// The stamp of the n-th challenge done, counting from 1
export const fiestaOf = (n: number): Fiesta =>
  FIESTAS[(Math.max(1, n) - 1) % FIESTAS.length]

export const fiestaPicture = (f: Fiesta) => `fiestas/${f.id}`

// Sopa de letras' murals: when every word is found the tiles turn over and
// show one, a trade each, as on the old tiles of Spanish and Catalan
// kitchens. They come in this order, one for each search done to the end.
export interface Oficio {
  id: string
  es: string
  no: string
}

export const OFICIOS: Array<Oficio> = [
  { id: 'panadera', es: 'La panadera', no: 'Bakeren' },
  { id: 'pescador', es: 'El pescador', no: 'Fiskeren' },
  { id: 'alfarera', es: 'La alfarera', no: 'Pottemakeren' },
  { id: 'jardinero', es: 'El jardinero', no: 'Gartneren' },
  { id: 'costurera', es: 'La costurera', no: 'Sydamen' },
  { id: 'pastor', es: 'El pastor', no: 'Gjeteren' },
  { id: 'apicultora', es: 'La apicultora', no: 'Birøkteren' },
  { id: 'guitarrero', es: 'El guitarrero', no: 'Gitarmakeren' },
]

export const oficioPicture = (o: Oficio) => `sopa/${o.id}`
export const MURAL = 960
