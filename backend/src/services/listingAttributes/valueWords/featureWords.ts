import type { WordTable } from './matchWord';

/**
 * Attribute values in every language → the values our Property model stores.
 * Narrower values come first: "nenamješteno" is unfurnished before
 * "namješteno" is furnished, "centralno grijanje, klima" is central heating, "za renoviranje" needs work before "renovirano"
 * is excellent, "sjeveroistok" is north-east before "sjever" is north.
 */

export const FURNISHING_WORDS: WordTable<'semi-furnished' | 'unfurnished' | 'furnished'> = [
  ['semi-furnished', [
    'semi', 'part furn', 'partly', 'partial', 'partiel', 'djelomicno', 'djelimicno', 'delimicno', 'polunamjest', 'polunamest',
    'teilmobl', 'parzialmente', 'felbutor', 'pjeserisht', 'μερικως', 'частично', 'делумно', 'полунамештен', 'полуобзавед', 'semimobilat',
  ]],
  ['unfurnished', [
    'unfurn', 'not furn', 'no furn', 'nenamjest', 'nenamest', 'nije namjest', 'nije namest', 'bez namjest', 'bez namest', 'neopremljen',
    'ohne mobel', 'unmobl', 'non meubl', 'non arredat', 'butorozatlan', 'i pamobiluar', 'pamobil', 'pa mobil', 'χωρις επιπλ',
    'μη επιπλωμ', 'необзавед', 'ненамештен', 'ненаместен', 'без мебел', 'nemobilat', 'fara mobil', 'none$', 'no$', 'ne$', 'nein$',
    'jo$', 'nu$', 'οχι$', 'не$',
  ]],
  ['furnished', [
    'furn', 'namjest', 'namest', 'opremljen', 'kompletno', 'vollmobl', 'mobliert', 'meubl', 'arredat', 'butoroz', 'mobilat',
    'mobiluar', 'επιπλωμ', 'обзавед', 'намештен', 'наместен', 'мебелиран', 'опремен', 'yes$', 'da$', 'ja$', 'po$', 'oui$', 'si$',
    'igen$', 'ναι$', 'да$',
  ]],
];

export const HEATING_WORDS: WordTable<'none' | 'central' | 'heat-pump' | 'electric' | 'oil' | 'gas' | 'solar' | 'wood'> = [
  ['none', [
    'none$', 'no heating', 'bez grijanja', 'bez grejanja', 'nema grijanja', 'ohne heizung', 'pa ngrohje', 'χωρις θερμανση',
    'без отопление', 'без греење', 'без грејања', 'fara incalzire',
  ]],
  ['central', [
    'central', 'daljinsk', 'district', 'toplana', 'fernwarme', 'telechauff', 'qendror', 'κεντρικ', 'централн', 'парно',
    'termoficare', 'riscaldamento centralizzato',
  ]],
  ['heat-pump', [
    'heat pump', 'toplinska pumpa', 'toplotna pumpa', 'dizalica topline', 'warmepumpe', 'pompe a chaleur', 'pompa di calore',
    'pompa de caldura', 'termopump', 'αντλια θερμοτητας', 'термопомпа', 'топлотна пумпа', 'klima', 'inverter', 'air condition',
    'aircon', 'κλιματισ', 'климатик', 'клима', 'kondicioner', 'ac$',
  ]],
  ['electric', ['electr', 'elektr', 'struj', 'ηλεκτρ', 'електр', 'termoakumul', 'tavanic']],
  ['oil', ['oil$', 'mazut', 'loz ulje', 'lozulje', 'heizol', 'fioul', 'gasoil', 'gasolio', 'πετρελαι', 'нафт', 'мазут']],
  ['gas', ['gas', 'gaz', 'plin', 'αερι', 'газ', 'metan']],
  ['solar', ['solar', 'solaire', 'ηλιακ', 'солар']],
  ['wood', [
    'wood', 'drva', 'drvo', 'bois', 'legna', 'holz', 'biomas', 'pellet', 'pelet', 'dru$', 'druri', 'ξυλ', 'дърва', 'дрва', 'дрво',
    'kamin', 'камин', 'kaminofen',
  ]],
];

export const CONDITION_WORDS: WordTable<'needs-renovation' | 'new' | 'excellent' | 'good' | 'fair'> = [
  ['needs-renovation', [
    'needs renov', 'needs work', 'renovation needed', 'to renovate', 'za renovir', 'za adaptacij', 'potrebna adaptac',
    'potrebno renov', 'potrebna renov', 'za sredivanje', 'a renover', 'da ristruttur', 'felujitand', 'renovierungsbed',
    'sanierungsbed', 'umbaubedurf', 'per renovim', 'kerkon rinovim', 'χρηζει ανακαινισ', 'за ремонт', 'за реновирање',
    'за реновиране', 'de renovat', 'necesita renov',
  ]],
  ['new', [
    'new$', 'new build', 'newly built', 'novo$', 'nova$', 'novogradnj', 'novoizgrad', 'u izgradnji', 'neubau', 'neuf$', 'neuve',
    'nuovo', 'nuova', 'nuove', 'e re$', 'i ri$', 'ndertim i ri', 'νεοδμητ', 'καινουργ', 'ново строителство', 'новоградб',
    'новоградњ', 'нов$', 'ново$', 'нова$', 'nou$', 'noua$', 'constructie noua',
  ]],
  ['excellent', [
    'excellent', 'odlic', 'izvrsn', 'perfekt', 'savrsen', 'ausgezeichn', 'hervorragend', 'eccellent', 'ottim', 'kivalo',
    'shkelqyesh', 'εξαιρετικ', 'отличн', 'одлич', 'excelent', 'renovated', 'refurbished', 'renoviran', 'adaptiran', 'renove$',
    'ristrutturat', 'saniert', 'renoviert', 'felujitott', 'rinovuar', 'ανακαινισμεν', 'реновиран', 'ремонтиран', 'renovat$',
  ]],
  ['good', ['good', 'dobr', 'gut$', 'gute', 'bon$', 'bonne', 'buon', 'jo$', 'mire$', 'καλη', 'καλ$', 'добр', 'bun$', 'buna$']],
  ['fair', [
    'fair', 'average', 'srednj', 'prosjecn', 'prosecn', 'zadovoljava', 'befriedig', 'passable', 'discret', 'mesatar', 'μετρια',
    'средн', 'задоволит', 'acceptabil', 'mediocr',
  ]],
];

export const VIEW_WORDS: WordTable<'sea' | 'mountain' | 'city' | 'park' | 'garden' | 'street'> = [
  ['sea', [
    'sea', 'ocean', 'more$', 'moru$', 'mora$', 'morje', 'meer', 'mer$', 'mare$', 'tenger', 'θαλασσ', 'deti$', 'detin$', 'detit$',
    'море', 'морето', 'морск', 'deniz',
  ]],
  ['mountain', [
    'mountain', 'planin', 'brda', 'brdo', 'gora$', 'gore$', 'berg', 'montagn', 'monti$', 'hegy', 'mal$', 'malet', 'malin', 'βουν',
    'планин', 'munte', 'munti',
  ]],
  ['city', ['city', 'grad$', 'grada$', 'stadt', 'ville', 'citta', 'varos', 'qytet', 'πολη', 'град', 'oras', 'orasul']],
  ['park', ['park$', 'parka$', 'parku$', 'parkun', 'parco', 'parc$', 'parcul', 'парк$', 'парка$']],
  ['garden', ['garden', 'vrt', 'basta', 'gradin', 'garten', 'jardin', 'giardin', 'kert', 'kopsht', 'κηπ', 'градин']],
  ['street', ['street', 'ulic', 'strass', 'rue$', 'strad', 'utca', 'rrug', 'δρομ', 'улиц']],
];

type Orientation = 'northEast' | 'northWest' | 'southEast' | 'southWest' | 'north' | 'south' | 'east' | 'west';

export const ORIENTATION_WORDS: WordTable<Orientation> = [
  ['northEast', [
    'northeast', 'north east', 'severoistok', 'sjeveroistok', 'nordost', 'nordest', 'nord est', 'североисток', 'североизток',
    'βορειοανατολ', 'verilindj', 'ne$',
  ]],
  ['northWest', [
    'northwest', 'north west', 'severozapad', 'sjeverozapad', 'nordwest', 'nordovest', 'nord ouest', 'nord vest', 'северозапад',
    'βορειοδυτ', 'veriperendim', 'nw$',
  ]],
  ['southEast', [
    'southeast', 'south east', 'jugoistok', 'sudost', 'sudest', 'sud est', 'југоисток', 'югоизток', 'νοτιοανατολ', 'juglindj', 'se$',
  ]],
  ['southWest', [
    'southwest', 'south west', 'jugozapad', 'sudwest', 'sudovest', 'sud ouest', 'sud vest', 'југозапад', 'югозапад', 'νοτιοδυτ',
    'jugperendim', 'sw$',
  ]],
  ['north', ['north', 'sever', 'sjever', 'nord', 'север', 'βορει', 'βορρα', 'veri$', 'veriu', 'n$']],
  ['south', ['south', 'jug$', 'juzn', 'sud$', 'suden', 'sudl', 'југ', 'юг', 'νοτι', 'jugu', 's$']],
  ['east', ['east', 'istok', 'istocn', 'ost$', 'osten', 'est$', 'исток', 'изток', 'ανατολ', 'lindj', 'e$']],
  ['west', ['west', 'zapad', 'ovest', 'ouest', 'vest$', 'запад', 'δυτ', 'perendim', 'w$']],
];
