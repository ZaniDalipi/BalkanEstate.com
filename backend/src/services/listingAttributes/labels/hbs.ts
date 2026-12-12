import type { LanguageLabels } from './types';

/**
 * Croatian, Bosnian, Montenegrin and Serbian in Latin script: one language
 * for labels, with both the ijekavian (mjesto, grijanje) and the ekavian
 * (mesto, grejanje) forms.
 */
export const HBS_LABELS: LanguageLabels = {
  price: ['Cijena', 'Cena', 'Prodajna cijena', 'Prodajna cena', 'Cijena ponude', 'Cijena najma', 'Cena zakupa', 'Mjesečna najamnina', 'Kirija', 'Cjena'],
  sqft: [
    'Površina', 'Stambena površina', 'Neto površina', 'Korisna površina', 'Površina interijera', 'Površina stana',
    'Površina objekta', 'Bruto površina', 'Ukupna površina', 'Kvadratura', 'Kvadratura stana', 'Veličina', 'm2', 'kvm',
  ],
  plotSqm: [
    'Površina okućnice', 'Okućnica', 'Površina parcele', 'Površina zemljišta', 'Površina placa', 'Plac', 'Parcela',
    'Površina dvorišta', 'Dvorište', 'Okućnica m2',
  ],
  // Rooms in all ("trosoban": living room included), not bedrooms.
  rooms: ['Sobe', 'Broj soba', 'Broj prostorija', 'Sobnost', 'Struktura'],
  beds: ['Spavaće sobe', 'Spavaća soba', 'Spavaonica', 'Broj spavaćih soba', 'Broj spavaonica', 'Spavaona'],
  baths: ['Kupaonica', 'Kupaonice', 'Kupatilo', 'Kupatila', 'Broj kupaonica', 'Broj kupatila', 'Toalet', 'Toaleti', 'Broj toaleta'],
  livingRooms: ['Dnevna soba', 'Dnevni boravak', 'Boravak', 'Salon', 'Dnevne sobe'],
  city: ['Lokacija', 'Grad', 'Mjesto', 'Mesto', 'Naselje', 'Općina', 'Opština', 'Grad/Mjesto', 'Kvart', 'Četvrt'],
  address: ['Adresa', 'Ulica', 'Adresa nekretnine', 'Županija'],
  country: ['Država', 'Zemlja'],
  propertyType: [
    'Vrsta nekretnine', 'Tip nekretnine', 'Vrsta objekta', 'Tip objekta', 'Vrsta', 'Tip', 'Kategorija', 'Kategorija nekretnine', 'Kategorije'],
  listingType: ['Vrsta ponude', 'Tip oglasa', 'Vrsta oglasa', 'Transakcija', 'Vrsta prodaje', 'Način prodaje', 'Ponuda'],
  yearBuilt: ['Godina izgradnje', 'Godina gradnje', 'God. izgradnje', 'Izgrađeno', 'Godina izgradnje objekta', 'God. gradnje'],
  floor: ['Kat', 'Sprat', 'Etaža', 'Na katu', 'Na spratu'],
  totalFloors: [
    'Ukupno katova', 'Ukupno spratova', 'Ukupno etaža', 'Broj etaža', 'Broj katova', 'Broj spratova', 'Katnost', 'Spratnost', 'Etažnost',
  ],
  parking: [
    'Parking', 'Parkiralište', 'Parkirno mjesto', 'Parking mjesto', 'Parking mesto', 'Garaža', 'Garažno mjesto', 'Garažno mesto',
    'Broj parkirnih mjesta',
  ],
  furnishing: ['Namještenost', 'Namješteno', 'Namještaj', 'Nameštenost', 'Namešteno', 'Nameštaj', 'Opremljenost', 'Oprema'],
  heatingType: ['Grijanje', 'Grejanje', 'Vrsta grijanja', 'Tip grijanja', 'Način grijanja', 'Vrsta grejanja', 'Tip grejanja'],
  condition: ['Stanje', 'Stanje nekretnine', 'Stanje objekta', 'Uređenost'],
  viewType: ['Pogled', 'Vrsta pogleda', 'Pogled na'],
  energyRating: ['Energetski razred', 'Energetski certifikat', 'Energetska klasa', 'Energetski pasoš'],
  orientation: ['Orijentacija', 'Strana svijeta', 'Strana sveta'],
  distanceToSea: ['Udaljenost od mora', 'Udaljenost do mora', 'Od mora', 'Do mora', 'More', 'Udaljenost od plaže', 'Plaža', 'Do plaže'],
  distanceToCenter: ['Udaljenost od centra', 'Udaljenost do centra', 'Od centra', 'Do centra', 'Centar', 'Od centra grada'],
  propertyId: [
    'Šifra', 'Šifra oglasa', 'Šifra nekretnine', 'ID oglasa', 'ID nekretnine', 'Referenca', 'Referentni broj', 'Oznaka',
    'Oznaka oglasa', 'Broj oglasa',
  ],
};
