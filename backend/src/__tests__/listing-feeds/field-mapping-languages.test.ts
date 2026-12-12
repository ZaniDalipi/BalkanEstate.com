process.env.SKIP_TEST_DB = 'true';

/**
 * Every language a listing can come in maps to the same fields and values:
 * labels ("Dhoma gjumi", "Υπνοδωμάτια"), with or without accents, and the
 * values behind them (furnished, heating, condition, view, orientation,
 * sale / rent, property type, rooms).
 */

import { fieldForFeedKey, fieldForLabel, LABEL_CONFLICTS } from '../../services/listingAttributes/labelMap';
import {
  mapConditionValue, mapFurnishingValue, mapHeatingValue, mapOrientationValue, mapViewValue,
} from '../../services/listingAttributes/attributeValues';
import { applyLabelValue } from '../../services/listingAttributes/applyAttribute';
import { bedsFromRooms } from '../../services/listingAttributes/valueWords/roomLayout';
import { explicitListingType, propertyTypeFromText, resolvePropertyType } from '../../services/listingNormalizerService';
import { enrichFromDetailHtml } from '../../services/listingHtmlEnricher';

describe('labels', () => {
  it('no label means two different fields in two languages', () => {
    expect(LABEL_CONFLICTS).toEqual([]);
  });

  it.each([
    // English
    ['Bedrooms', 'beds'], ['Living area', 'sqft'], ['Year built', 'yearBuilt'],
    // Croatian / Bosnian / Montenegrin / Serbian Latin, with and without accents
    ['Broj spavaćih soba', 'beds'], ['Broj spavacih soba', 'beds'], ['Namještenost', 'furnishing'], ['Namjestenost', 'furnishing'],
    ['Grejanje', 'heatingType'], ['Spratnost', 'totalFloors'], ['Vrsta ponude', 'listingType'], ['Udaljenost od mora', 'distanceToSea'],
    // Serbian / Montenegrin Cyrillic
    ['Број спаваћих соба', 'beds'], ['Квадратура', 'sqft'], ['Грејање', 'heatingType'], ['Спрат', 'floor'],
    // Macedonian
    ['Спални соби', 'beds'], ['Бањи', 'baths'], ['Греење', 'heatingType'], ['Состојба', 'condition'],
    // Bulgarian
    ['Брой спални', 'beds'], ['Площ', 'sqft'], ['Етаж', 'floor'], ['Година на строителство', 'yearBuilt'],
    // Albanian, with and without ë / ç
    ['Çmimi', 'price'], ['Cmimi', 'price'], ['Dhoma gjumi', 'beds'], ['Sipërfaqja', 'sqft'], ['Siperfaqja', 'sqft'],
    ['Viti i ndërtimit', 'yearBuilt'], ['Kati', 'floor'], ['Distanca nga deti', 'distanceToSea'],
    // Greek, with and without tonos
    ['Τιμή', 'price'], ['Τιμη', 'price'], ['Υπνοδωμάτια', 'beds'], ['Όροφος', 'floor'], ['Έτος κατασκευής', 'yearBuilt'], ['Θέα', 'viewType'],
    // Romanian, with and without diacritics
    ['Preț', 'price'], ['Pret', 'price'], ['Suprafață utilă', 'sqft'], ['Dormitoare', 'beds'], ['Încălzire', 'heatingType'], ['Etaj', 'floor'],
    // Languages coast agency sites add
    ['Wohnfläche', 'sqft'], ['Schlafzimmer', 'beds'], ['Camere da letto', 'beds'], ['Salle de bains', 'baths'], ['Hálószoba', 'beds'],
  ])('%s → %s', (label, field) => {
    expect(fieldForLabel(label)).toBe(field);
  });

  it.each([['Broj soba'], ['Dhoma'], ['Camere'], ['Δωμάτια'], ['Стаи'], ['Zimmer'], ['Pièces']])(
    '%s is total rooms, not bedrooms',
    (label) => {
      expect(fieldForLabel(label)).toBe('rooms');
    }
  );

  it('reads feed keys written in a language too', () => {
    expect(fieldForFeedKey('broj_spavacih_soba')).toBe('beds');
    expect(fieldForFeedKey('numri_i_banjove')).toBe('baths');
    expect(fieldForFeedKey('total_rooms')).toBe('rooms');
  });

  it('no longer reads a status as the condition', () => {
    expect(fieldForLabel('Status')).toBeUndefined();
  });
});

describe('values', () => {
  it.each([
    ['Namješteno', 'furnished'], ['Nenamješteno', 'unfurnished'], ['Djelomično namješteno', 'semi-furnished'],
    ['I mobiluar', 'furnished'], ['I pamobiluar', 'unfurnished'], ['Επιπλωμένο', 'furnished'], ['Μερικώς επιπλωμένο', 'semi-furnished'],
    ['Обзаведен', 'furnished'], ['Необзаведен', 'unfurnished'], ['Намештен', 'furnished'], ['Mobilat', 'furnished'],
    ['Nemobilat', 'unfurnished'], ['Da', 'furnished'], ['Ne', 'unfurnished'],
  ])('furnishing: %s → %s', (value, expected) => {
    expect(mapFurnishingValue(value)).toBe(expected);
  });

  it.each([
    ['Centralno grijanje', 'central'], ['Centralno grijanje, klima', 'central'], ['Klima uređaj', 'heat-pump'],
    ['Ngrohje me gaz', 'gas'], ['Κεντρική θέρμανση', 'central'], ['Θέρμανση πετρελαίου', 'oil'], ['Газ', 'gas'],
    ['Локално парно', 'central'], ['Електрическо', 'electric'], ['Încălzire pe gaz', 'gas'], ['Gasno', 'gas'],
    ['Peć na drva', 'wood'], ['Toplinska pumpa', 'heat-pump'],
  ])('heating: %s → %s', (value, expected) => {
    expect(mapHeatingValue(value)).toBe(expected);
  });

  it.each([
    ['Novogradnja', 'new'], ['Za renoviranje', 'needs-renovation'], ['Renovirano', 'excellent'], ['Odlično', 'excellent'],
    ['Dobro', 'good'], ['Shkëlqyeshme', 'excellent'], ['E re', 'new'], ['Νεόδμητο', 'new'], ['Χρήζει ανακαίνισης', 'needs-renovation'],
    ['Ново строителство', 'new'], ['За ремонт', 'needs-renovation'], ['Renovat', 'excellent'], ['De renovat', 'needs-renovation'],
  ])('condition: %s → %s', (value, expected) => {
    expect(mapConditionValue(value)).toBe(expected);
  });

  it.each([
    ['Pogled na more', 'sea'], ['Pamje nga deti', 'sea'], ['Θέα θάλασσα', 'sea'], ['Изглед към морето', 'sea'], ['Vedere la mare', 'sea'],
    ['Pogled na planine', 'mountain'], ['Θέα βουνό', 'mountain'], ['Pogled na parking', undefined],
  ])('view: %s → %s', (value, expected) => {
    expect(mapViewValue(value)).toBe(expected);
  });

  it.each([
    ['Jugozapad', 'southWest'], ['Sjeveroistok', 'northEast'], ['Jug', 'south'], ['Verilindje', 'northEast'], ['Νότιος', 'south'],
    ['Югоизток', 'southEast'], ['Sud-Est', 'southEast'], ['SW', 'southWest'], ['Ostalo', undefined],
  ])('orientation: %s → %s', (value, expected) => {
    expect(mapOrientationValue(value)).toBe(expected);
  });
});

describe('sale or rent', () => {
  it.each([
    ['Prodaja', 'sale'], ['Najam', 'rent'], ['Izdavanje', 'rent'], ['Shitje', 'sale'], ['Me qira', 'rent'], ['Πώληση', 'sale'],
    ['Ενοικίαση', 'rent'], ['Vânzare', 'sale'], ['Închiriere', 'rent'], ['Продажба', 'sale'], ['Под наем', 'rent'], ['Издавање', 'rent'],
    ['Продава', 'sale'], ['http://purl.org/goodrelations/v1#LeaseOut', 'rent'],
  ])('%s → %s', (value, expected) => {
    expect(explicitListingType({ listingType: value })).toBe(expected);
  });

  it('does not read "at least" or Berlin as rent', () => {
    expect(explicitListingType({ listingType: 'najmanje 3 sobe' })).toBeUndefined();
    expect(explicitListingType({ listingType: 'Berlin' })).toBeUndefined();
  });
});

describe('property type', () => {
  it.each([
    ['Stan', 'apartment'], ['Banesë', 'apartment'], ['Διαμέρισμα', 'apartment'], ['Апартамент', 'apartment'], ['Apartament', 'apartment'],
    ['Kuća', 'house'], ['Shtëpi', 'house'], ['Μονοκατοικία', 'house'], ['Къща', 'house'], ['Куќа', 'house'], ['Casă', 'house'],
    ['Vila', 'villa'], ['Luksuzna vila', 'luxury-villa'], ['Zemljište', 'land'], ['Tokë', 'land'], ['Οικόπεδο', 'land'],
    ['Poslovni prostor', 'commercial'], ['Dyqan', 'commercial'], ['Κατάστημα', 'commercial'], ['Garaža', 'parking'],
    ['Garazh', 'parking'], ['Penthouse', 'apartment'],
  ])('%s → %s', (type, expected) => {
    expect(resolvePropertyType({ propertyType: type })).toBe(expected);
  });

  it('reads the dwelling first in a title', () => {
    expect(propertyTypeFromText('Stan s garažom, Split')).toBe('apartment');
    expect(propertyTypeFromText('Kuća s velikim zemljištem')).toBe('house');
  });

  it('never makes a flat a shop because its description mentions shops', () => {
    expect(resolvePropertyType({ title: 'Lijep pogled', description: 'Close to shops, offices and a garage.' })).toBeUndefined();
    expect(propertyTypeFromText('Odlično stanje, Istanbul')).toBeUndefined();
  });
});

describe('rooms → bedrooms', () => {
  it.each([
    ['Trosoban', 2], ['Dvoiposoban', 1], ['Garsonjera', 1], ['3', 2], ['2+1', 2], ['3 + 1', 3], ['Двустаен', 1], ['Тристаен', 2],
    ['Четворособан', 3], ['4 camere', 3], ['abc', null],
  ])('%s → %s bedrooms', (rooms, beds) => {
    expect(bedsFromRooms(rooms)).toBe(beds);
  });

  it('lets an explicit bedrooms count replace one worked out from rooms', () => {
    const target: Record<string, unknown> = {};
    applyLabelValue(target, 'Broj soba', '4');
    expect(target.beds).toBe(3);
    applyLabelValue(target, 'Spavaće sobe', '2');
    expect(target.beds).toBe(2);
  });

  it('keeps an explicit bedrooms count when rooms come later', () => {
    const target: Record<string, unknown> = {};
    applyLabelValue(target, 'Dhoma gjumi', '2');
    applyLabelValue(target, 'Dhoma', '5');
    expect(target.beds).toBe(2);
  });
});

describe('a detail page in each language', () => {
  const page = (rows: Array<[string, string]>) =>
    `<html><body><table>${rows.map(([l, v]) => `<tr><th>${l}</th><td>${v}</td></tr>`).join('')}</table></body></html>`;

  it('Albanian', () => {
    const html = page([['Çmimi', '120.000 €'], ['Sipërfaqja', '85 m²'], ['Dhoma gjumi', '2'], ['Banjo', '1'], ['Kati', '3'],
      ['Mobilimi', 'I mobiluar'], ['Ngrohja', 'Me gaz'], ['Viti i ndërtimit', '2018']]);
    expect(enrichFromDetailHtml(html, 'https://a.example/prona/1', {})).toMatchObject({
      price: '120.000 €', sqft: 85, beds: 2, baths: 1, furnishing: 'furnished', heatingType: 'gas', yearBuilt: 2018,
    });
  });

  it('Greek', () => {
    const html = page([['Τιμή', '250.000 €'], ['Εμβαδόν', '110 τ.μ.'], ['Υπνοδωμάτια', '3'], ['Μπάνια', '2'],
      ['Θέρμανση', 'Κεντρική θέρμανση'], ['Κατάσταση', 'Νεόδμητο'], ['Θέα', 'Θέα θάλασσα']]);
    expect(enrichFromDetailHtml(html, 'https://g.example/aggelia/1', {})).toMatchObject({
      price: '250.000 €', sqft: 110, beds: 3, baths: 2, heatingType: 'central', condition: 'new', viewType: 'sea',
    });
  });

  it('Serbian Cyrillic, with rooms instead of bedrooms', () => {
    const html = page([['Цена', '95.000 €'], ['Површина', '64 m²'], ['Собност', 'Трособан'], ['Купатило', '1'],
      ['Грејање', 'Централно грејање'], ['Намештеност', 'Намештен']]);
    expect(enrichFromDetailHtml(html, 'https://s.example/oglas/1', {})).toMatchObject({
      price: '95.000 €', sqft: 64, beds: 2, baths: 1, heatingType: 'central', furnishing: 'furnished',
    });
  });

  it('Romanian, without diacritics', () => {
    const html = page([['Pret', '140.000 EUR'], ['Suprafata utila', '72 mp'], ['Nr. camere', '3'], ['Bai', '2'],
      ['Incalzire', 'Centrala proprie pe gaz'], ['Stare', 'Renovat']]);
    expect(enrichFromDetailHtml(html, 'https://r.example/anunt/1', {})).toMatchObject({
      price: '140.000 EUR', sqft: 72, beds: 2, baths: 2, condition: 'excellent',
    });
  });
});
