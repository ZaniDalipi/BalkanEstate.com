import type { WordTable } from './matchWord';

type ListingPropertyType = 'apartment' | 'luxury-villa' | 'villa' | 'house' | 'land' | 'commercial' | 'parking' | 'other';

/**
 * What a listing is, from its type field or its title, in every language.
 * Tried in this order, so "Stan s garažom" is an apartment and "Zemljište s
 * kućom" a house: the dwelling first, then land, then premises and garages.
 */
export const PROPERTY_TYPE_WORDS: WordTable<ListingPropertyType> = [
  ['apartment', [
    'apartment', 'apartman', 'apartament', 'appartament', 'appartement', 'flat$', 'flats$', 'stan$', 'stana$', 'stanovi', 'stanova',
    'garsonjer', 'garsonijer', 'garsonier', 'studio', 'jednosoban', 'jednoiposoban', 'dvosoban', 'dvoiposoban', 'trosoban',
    'troiposoban', 'cetverosoban', 'cetvorosoban', 'petosoban', 'penthouse', 'penthaus', 'loft$', 'duplex', 'maisonette',
    'banes', 'diamerism', 'wohnung', 'etagenwohnung', 'monolocal', 'bilocal', 'trilocal', 'quadrilocal', 'lakas',
    'διαμερισμ', 'γκαρσονιερ', 'στουντιο', 'стан$', 'станови', 'апартман', 'апартамент', 'гарсоњер', 'гарсониер', 'гарсониера',
    'мезонет', 'двособан', 'трособан', 'еднособен', 'двособен', 'трособен', 'едностаен', 'двустаен', 'тристаен', 'четиристаен',
    'многостаен',
  ]],
  ['luxury-villa', [
    'luxury villa', 'luksuzna vila', 'luksuzne vile', 'luksuzna villa', 'luxusvilla', 'luxus villa', 'villa di lusso',
    'vila luksoze', 'vila de lux', 'πολυτελης βιλα', 'луксузна вила', 'луксозна вила', 'луксозна вила',
  ]],
  ['villa', ['villa', 'vila$', 'vile$', 'vilu$', 'vili$', 'villen', 'βιλα', 'вила', 'вили$']],
  ['house', [
    'house', 'kuca', 'kuce', 'kucu', 'kuci$', 'vikendic', 'haus$', 'einfamilienhaus', 'doppelhaus', 'reihenhaus', 'maison', 'casa$',
    'case$', 'shtepi', 'μονοκατοικ', 'σπιτ', 'къща', 'кућа', 'куће', 'куќа', 'куќи', 'haz$', 'csaladi haz', 'bungalow', 'chalet',
    'cottage', 'farmhouse', 'townhouse', 'brvnar', 'vivienda', 'spiti$',
  ]],
  ['land', [
    'land$', 'lands$', 'plot$', 'plots$', 'imanje', 'zemljist', 'zemljista', 'plac$', 'placevi', 'parcel', 'teren$', 'terenuri', 'terreno', 'terrain',
    'grundstuck', 'baugrund', 'toka$', 'toke$', 'truall', 'οικοπεδ', 'αγροτεμαχ', 'плац', 'парцел', 'земјишт', 'земљишт', 'земя',
    'telek', 'njiva', 'oranica', 'maslinik', 'vinograd',
  ]],
  ['commercial', [
    'commercial', 'business premises', 'office', 'shop$', 'shops$', 'store$', 'retail', 'warehouse', 'restaurant', 'hotel', 'hostel',
    'poslovn', 'lokal$', 'lokali$', 'ured$', 'ureda$', 'kancelarij', 'magacin', 'magazin', 'skladist', 'ugostitelj', 'buro$',
    'gewerbe', 'geschaft', 'bureau', 'commerce', 'negozio', 'ufficio', 'capannone', 'spatiu comercial', 'birou', 'dyqan', 'zyre',
    'biznes', 'επαγγελματικ', 'καταστημα', 'γραφει', 'αποθηκ', 'деловен', 'деловни', 'пословн', 'локал', 'канцелари', 'офис',
    'магазин', 'склад', 'търговск', 'iroda', 'uzlet',
  ]],
  ['parking', [
    'garage', 'parking$', 'parking space', 'parking spot', 'garaz', 'parkirno mjesto', 'parking mjesto', 'parking mesto', 'garaj$',
    'tiefgarage', 'stellplatz', 'box auto', 'posto auto', 'γκαραζ', 'θεση σταθμευσ', 'гараж', 'паркинг', 'паркомясто', 'parcare',
    'loc de parcare',
  ]],
  ['other', ['room$', 'soba$', 'kamer$']],
];
