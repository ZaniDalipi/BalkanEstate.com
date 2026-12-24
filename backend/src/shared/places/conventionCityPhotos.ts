import { CITY_CONVENTION_FOLDER } from '../media/mediaVariants';

/**
 * The cities whose photo is found by name alone (`city-{country}-{city}`), so
 * the frontend can build its address without asking. Copied in
 * src/infrastructure/media/seededCityImages.ts; a frontend test keeps the two equal.
 */
export const CITIES: Array<{ city: string; country: string; wikiAlt?: string }> = [
  // Kosovo
  { city: 'Prishtina', country: 'Kosovo', wikiAlt: 'Pristina' },
  { city: 'Prizren', country: 'Kosovo' },
  { city: 'Peja', country: 'Kosovo' },
  { city: 'Gjakova', country: 'Kosovo' },
  { city: 'Ferizaj', country: 'Kosovo' },
  { city: 'Mitrovica', country: 'Kosovo', wikiAlt: 'Mitrovicë' },
  { city: 'Gjilan', country: 'Kosovo' },
  // Albania
  { city: 'Tirana', country: 'Albania' },
  { city: 'Durres', country: 'Albania', wikiAlt: 'Durrës' },
  { city: 'Vlore', country: 'Albania', wikiAlt: 'Vlorë' },
  { city: 'Sarande', country: 'Albania', wikiAlt: 'Sarandë' },
  { city: 'Shkoder', country: 'Albania', wikiAlt: 'Shkodër' },
  { city: 'Fier', country: 'Albania' },
  { city: 'Berat', country: 'Albania' },
  { city: 'Elbasan', country: 'Albania' },
  { city: 'Korce', country: 'Albania', wikiAlt: 'Korçë' },
  // North Macedonia
  { city: 'Skopje', country: 'North Macedonia' },
  { city: 'Ohrid', country: 'North Macedonia' },
  { city: 'Bitola', country: 'North Macedonia' },
  { city: 'Tetovo', country: 'North Macedonia' },
  { city: 'Kumanovo', country: 'North Macedonia' },
  { city: 'Veles', country: 'North Macedonia', wikiAlt: 'Veles, North Macedonia' },
  { city: 'Strumica', country: 'North Macedonia' },
  { city: 'Kavadarci', country: 'North Macedonia' },
  // Serbia
  { city: 'Belgrade', country: 'Serbia' },
  { city: 'Novi Sad', country: 'Serbia' },
  { city: 'Nis', country: 'Serbia', wikiAlt: 'Niš' },
  { city: 'Kragujevac', country: 'Serbia' },
  { city: 'Subotica', country: 'Serbia' },
  { city: 'Zrenjanin', country: 'Serbia' },
  { city: 'Pancevo', country: 'Serbia', wikiAlt: 'Pančevo' },
  { city: 'Cacak', country: 'Serbia', wikiAlt: 'Čačak' },
  { city: 'Valjevo', country: 'Serbia' },
  { city: 'Smederevo', country: 'Serbia' },
  // Bosnia and Herzegovina
  { city: 'Sarajevo', country: 'Bosnia and Herzegovina' },
  { city: 'Banja Luka', country: 'Bosnia and Herzegovina' },
  { city: 'Mostar', country: 'Bosnia and Herzegovina' },
  { city: 'Tuzla', country: 'Bosnia and Herzegovina' },
  { city: 'Zenica', country: 'Bosnia and Herzegovina' },
  { city: 'Trebinje', country: 'Bosnia and Herzegovina' },
  { city: 'Bijeljina', country: 'Bosnia and Herzegovina' },
  { city: 'Brcko', country: 'Bosnia and Herzegovina', wikiAlt: 'Brčko' },
  // Croatia
  { city: 'Zagreb', country: 'Croatia' },
  { city: 'Split', country: 'Croatia' },
  { city: 'Dubrovnik', country: 'Croatia' },
  { city: 'Rijeka', country: 'Croatia' },
  { city: 'Osijek', country: 'Croatia' },
  { city: 'Zadar', country: 'Croatia' },
  { city: 'Pula', country: 'Croatia' },
  { city: 'Sibenik', country: 'Croatia', wikiAlt: 'Šibenik' },
  { city: 'Varazdin', country: 'Croatia', wikiAlt: 'Varaždin' },
  { city: 'Slavonski Brod', country: 'Croatia' },
  // Montenegro
  { city: 'Podgorica', country: 'Montenegro' },
  { city: 'Budva', country: 'Montenegro' },
  { city: 'Kotor', country: 'Montenegro' },
  { city: 'Niksic', country: 'Montenegro', wikiAlt: 'Nikšić' },
  { city: 'Herceg Novi', country: 'Montenegro' },
  { city: 'Bar', country: 'Montenegro', wikiAlt: 'Bar, Montenegro' },
  { city: 'Ulcinj', country: 'Montenegro' },
  { city: 'Tivat', country: 'Montenegro' },
  // Greece
  { city: 'Athens', country: 'Greece' },
  { city: 'Thessaloniki', country: 'Greece' },
  { city: 'Patras', country: 'Greece' },
  { city: 'Heraklion', country: 'Greece' },
  { city: 'Volos', country: 'Greece' },
  { city: 'Larissa', country: 'Greece' },
  { city: 'Ioannina', country: 'Greece' },
  { city: 'Kavala', country: 'Greece' },
  { city: 'Chania', country: 'Greece' },
  { city: 'Rhodes', country: 'Greece', wikiAlt: 'Rhodes (city)' },
  // Bulgaria
  { city: 'Sofia', country: 'Bulgaria' },
  { city: 'Plovdiv', country: 'Bulgaria' },
  { city: 'Varna', country: 'Bulgaria' },
  { city: 'Burgas', country: 'Bulgaria' },
  { city: 'Stara Zagora', country: 'Bulgaria' },
  { city: 'Pleven', country: 'Bulgaria' },
  { city: 'Ruse', country: 'Bulgaria' },
  { city: 'Sliven', country: 'Bulgaria' },
  { city: 'Dobrich', country: 'Bulgaria' },
  // Romania
  { city: 'Bucharest', country: 'Romania' },
  { city: 'Cluj-Napoca', country: 'Romania' },
  { city: 'Timisoara', country: 'Romania', wikiAlt: 'Timișoara' },
  { city: 'Brasov', country: 'Romania', wikiAlt: 'Brașov' },
  { city: 'Iasi', country: 'Romania', wikiAlt: 'Iași' },
  { city: 'Constanta', country: 'Romania', wikiAlt: 'Constanța' },
  { city: 'Galati', country: 'Romania', wikiAlt: 'Galați' },
  { city: 'Craiova', country: 'Romania' },
  { city: 'Ploiesti', country: 'Romania', wikiAlt: 'Ploiești' },
  { city: 'Oradea', country: 'Romania' },
];

function normalizeName(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

export function publicId(city: string, country: string): string {
  return `city-${normalizeName(country)}-${normalizeName(city)}`;
}

/** The R2 key the frontend builds for a convention city photo. */
export const conventionKey = (pid: string): string => `${CITY_CONVENTION_FOLDER}/${pid}`;
