
/**
 * Selected cities to feature across all Balkan countries
 * Chosen based on population, economic importance, and tourism
 */
export const FEATURED_CITIES = [
  // Kosovo - 7 cities
  { city: 'Prishtina', country: 'Kosovo', countryCode: 'XK' },
  { city: 'Prizren', country: 'Kosovo', countryCode: 'XK' },
  { city: 'Peja', country: 'Kosovo', countryCode: 'XK' },
  { city: 'Gjakova', country: 'Kosovo', countryCode: 'XK' },
  { city: 'Ferizaj', country: 'Kosovo', countryCode: 'XK' },
  { city: 'Mitrovica', country: 'Kosovo', countryCode: 'XK' },
  { city: 'Gjilan', country: 'Kosovo', countryCode: 'XK' },

  // Albania - 9 cities
  { city: 'Tirana', country: 'Albania', countryCode: 'AL' },
  { city: 'Durres', country: 'Albania', countryCode: 'AL' },
  { city: 'Vlore', country: 'Albania', countryCode: 'AL' },
  { city: 'Sarande', country: 'Albania', countryCode: 'AL' },
  { city: 'Shkoder', country: 'Albania', countryCode: 'AL' },
  { city: 'Fier', country: 'Albania', countryCode: 'AL' },
  { city: 'Berat', country: 'Albania', countryCode: 'AL' },
  { city: 'Elbasan', country: 'Albania', countryCode: 'AL' },
  { city: 'Korce', country: 'Albania', countryCode: 'AL' },

  // North Macedonia - 8 cities
  { city: 'Skopje', country: 'North Macedonia', countryCode: 'MK' },
  { city: 'Ohrid', country: 'North Macedonia', countryCode: 'MK' },
  { city: 'Bitola', country: 'North Macedonia', countryCode: 'MK' },
  { city: 'Tetovo', country: 'North Macedonia', countryCode: 'MK' },
  { city: 'Kumanovo', country: 'North Macedonia', countryCode: 'MK' },
  { city: 'Veles', country: 'North Macedonia', countryCode: 'MK' },
  { city: 'Strumica', country: 'North Macedonia', countryCode: 'MK' },
  { city: 'Kavadarci', country: 'North Macedonia', countryCode: 'MK' },

  // Serbia - 10 cities
  { city: 'Belgrade', country: 'Serbia', countryCode: 'RS' },
  { city: 'Novi Sad', country: 'Serbia', countryCode: 'RS' },
  { city: 'Nis', country: 'Serbia', countryCode: 'RS' },
  { city: 'Kragujevac', country: 'Serbia', countryCode: 'RS' },
  { city: 'Subotica', country: 'Serbia', countryCode: 'RS' },
  { city: 'Zrenjanin', country: 'Serbia', countryCode: 'RS' },
  { city: 'Pancevo', country: 'Serbia', countryCode: 'RS' },
  { city: 'Cacak', country: 'Serbia', countryCode: 'RS' },
  { city: 'Valjevo', country: 'Serbia', countryCode: 'RS' },
  { city: 'Smederevo', country: 'Serbia', countryCode: 'RS' },

  // Bosnia and Herzegovina - 8 cities
  { city: 'Sarajevo', country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { city: 'Banja Luka', country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { city: 'Mostar', country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { city: 'Tuzla', country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { city: 'Zenica', country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { city: 'Trebinje', country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { city: 'Bijeljina', country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { city: 'Brcko', country: 'Bosnia and Herzegovina', countryCode: 'BA' },

  // Croatia - 10 cities
  { city: 'Zagreb', country: 'Croatia', countryCode: 'HR' },
  { city: 'Split', country: 'Croatia', countryCode: 'HR' },
  { city: 'Dubrovnik', country: 'Croatia', countryCode: 'HR' },
  { city: 'Rijeka', country: 'Croatia', countryCode: 'HR' },
  { city: 'Osijek', country: 'Croatia', countryCode: 'HR' },
  { city: 'Zadar', country: 'Croatia', countryCode: 'HR' },
  { city: 'Pula', country: 'Croatia', countryCode: 'HR' },
  { city: 'Sibenik', country: 'Croatia', countryCode: 'HR' },
  { city: 'Varazdin', country: 'Croatia', countryCode: 'HR' },
  { city: 'Slavonski Brod', country: 'Croatia', countryCode: 'HR' },

  // Montenegro - 8 cities
  { city: 'Podgorica', country: 'Montenegro', countryCode: 'ME' },
  { city: 'Budva', country: 'Montenegro', countryCode: 'ME' },
  { city: 'Kotor', country: 'Montenegro', countryCode: 'ME' },
  { city: 'Niksic', country: 'Montenegro', countryCode: 'ME' },
  { city: 'Herceg Novi', country: 'Montenegro', countryCode: 'ME' },
  { city: 'Bar', country: 'Montenegro', countryCode: 'ME' },
  { city: 'Ulcinj', country: 'Montenegro', countryCode: 'ME' },
  { city: 'Tivat', country: 'Montenegro', countryCode: 'ME' },

  // Greece - 10 cities
  { city: 'Athens', country: 'Greece', countryCode: 'GR' },
  { city: 'Thessaloniki', country: 'Greece', countryCode: 'GR' },
  { city: 'Patras', country: 'Greece', countryCode: 'GR' },
  { city: 'Heraklion', country: 'Greece', countryCode: 'GR' },
  { city: 'Volos', country: 'Greece', countryCode: 'GR' },
  { city: 'Larissa', country: 'Greece', countryCode: 'GR' },
  { city: 'Ioannina', country: 'Greece', countryCode: 'GR' },
  { city: 'Kavala', country: 'Greece', countryCode: 'GR' },
  { city: 'Chania', country: 'Greece', countryCode: 'GR' },
  { city: 'Rhodes', country: 'Greece', countryCode: 'GR' },

  // Bulgaria - 9 cities
  { city: 'Sofia', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Plovdiv', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Varna', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Burgas', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Stara Zagora', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Pleven', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Ruse', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Sliven', country: 'Bulgaria', countryCode: 'BG' },
  { city: 'Dobrich', country: 'Bulgaria', countryCode: 'BG' },

  // Romania - 10 cities
  { city: 'Bucharest', country: 'Romania', countryCode: 'RO' },
  { city: 'Cluj-Napoca', country: 'Romania', countryCode: 'RO' },
  { city: 'Timisoara', country: 'Romania', countryCode: 'RO' },
  { city: 'Brasov', country: 'Romania', countryCode: 'RO' },
  { city: 'Iasi', country: 'Romania', countryCode: 'RO' },
  { city: 'Constanta', country: 'Romania', countryCode: 'RO' },
  { city: 'Galati', country: 'Romania', countryCode: 'RO' },
  { city: 'Craiova', country: 'Romania', countryCode: 'RO' },
  { city: 'Ploiesti', country: 'Romania', countryCode: 'RO' },
  { city: 'Oradea', country: 'Romania', countryCode: 'RO' },
];

/**
 * City metadata for realistic fallback data generation
 */
export const CITY_METADATA: Record<string, {
  type: 'capital' | 'coastal' | 'tourist' | 'industrial' | 'regional';
  tier: 1 | 2 | 3; // 1 = major, 2 = medium, 3 = smaller
  neighborhoods: string[];
}> = {
  // Kosovo
  'Prishtina': { type: 'capital', tier: 2, neighborhoods: ['Sunny Hill', 'Dragodan', 'Arberia'] },
  'Prizren': { type: 'tourist', tier: 3, neighborhoods: ['Old Town', 'Marash', 'Tusus'] },
  'Peja': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Vitomirica', 'Karagaq'] },
  'Gjakova': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Çarshia e Madhe', 'Hadum'] },
  'Ferizaj': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Municipalities', 'Kaçanik Road'] },
  'Mitrovica': { type: 'regional', tier: 3, neighborhoods: ['North Mitrovica', 'South Mitrovica', 'Bosniak Quarter'] },
  'Gjilan': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Gjilani i Ri', 'Shurdhan'] },

  // Albania
  'Tirana': { type: 'capital', tier: 1, neighborhoods: ['Blloku', 'Lake Park', 'New Bazaar'] },
  'Durres': { type: 'coastal', tier: 2, neighborhoods: ['Plazh', 'Currila', 'Port Area'] },
  'Vlore': { type: 'coastal', tier: 2, neighborhoods: ['Center', 'Radhima', 'Lungomare'] },
  'Sarande': { type: 'tourist', tier: 3, neighborhoods: ['Ksamil', 'Center', 'Lukove'] },
  'Shkoder': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Rus', 'Bahçallek'] },
  'Fier': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Apollonia', 'Seman'] },
  'Berat': { type: 'tourist', tier: 3, neighborhoods: ['Mangalem', 'Gorica', 'Kala'] },
  'Elbasan': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Qyteti Studenti', 'Labinot'] },
  'Korce': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Varoshi', 'Drililas'] },

  // North Macedonia
  'Skopje': { type: 'capital', tier: 1, neighborhoods: ['Centar', 'Aerodrom', 'Karpos'] },
  'Ohrid': { type: 'tourist', tier: 2, neighborhoods: ['Old Town', 'Lagadin', 'Sveti Stefan'] },
  'Bitola': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Magnolia', 'Bukovo'] },
  'Tetovo': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Kamenjane', 'Zelino'] },
  'Kumanovo': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Prolece', 'Stari Grad'] },
  'Veles': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Isar', 'Malo Konjari'] },
  'Strumica': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Banica', 'Kuklis'] },
  'Kavadarci': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Kavadarci North', 'Vatasha'] },

  // Serbia
  'Belgrade': { type: 'capital', tier: 1, neighborhoods: ['Savski Venac', 'Vracar', 'Novi Beograd'] },
  'Novi Sad': { type: 'regional', tier: 2, neighborhoods: ['Centar', 'Liman', 'Petrovaradin'] },
  'Nis': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Medijana', 'Palilula'] },
  'Kragujevac': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Aerodrom', 'Stanovo'] },
  'Subotica': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Palic', 'Aleksandrovo'] },
  'Zrenjanin': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Bagljas', 'Mikicevic'] },
  'Pancevo': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Vojlovica', 'Omoljica'] },
  'Cacak': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Ljubic', 'Konjevici'] },
  'Valjevo': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Petnica', 'Beloševac'] },
  'Smederevo': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Radinac', 'Kolari'] },

  // Bosnia and Herzegovina
  'Sarajevo': { type: 'capital', tier: 1, neighborhoods: ['Bascarsija', 'Marijin Dvor', 'Grbavica'] },
  'Banja Luka': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Borik', 'Mejdan'] },
  'Mostar': { type: 'tourist', tier: 2, neighborhoods: ['Old Town', 'Spanish Square', 'Rondo'] },
  'Tuzla': { type: 'industrial', tier: 2, neighborhoods: ['Center', 'Stupine', 'Lamela'] },
  'Zenica': { type: 'industrial', tier: 2, neighborhoods: ['Center', 'Radakovo', 'Crkvice'] },
  'Trebinje': { type: 'tourist', tier: 3, neighborhoods: ['Center', 'Luka', 'Zasad'] },
  'Bijeljina': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Amajlije', 'Patkovaca'] },
  'Brcko': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Brcko District', 'Arizona'] },

  // Croatia
  'Zagreb': { type: 'capital', tier: 1, neighborhoods: ['Centar', 'Novi Zagreb', 'Dubrava'] },
  'Split': { type: 'coastal', tier: 1, neighborhoods: ['Diocletian Palace', 'Bacvice', 'Meje'] },
  'Dubrovnik': { type: 'tourist', tier: 2, neighborhoods: ['Old Town', 'Lapad', 'Pile'] },
  'Rijeka': { type: 'coastal', tier: 2, neighborhoods: ['Center', 'Trsat', 'Pehlin'] },
  'Osijek': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Gornji Grad', 'Retfala'] },
  'Zadar': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Borik', 'Bili Brig'] },
  'Pula': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Veruda', 'Vidikovac'] },
  'Sibenik': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Crnica', 'Vidici'] },
  'Varazdin': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Biškupec', 'Jalkovec'] },
  'Slavonski Brod': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Brodsko Brdo', 'Korija'] },

  // Montenegro
  'Podgorica': { type: 'capital', tier: 2, neighborhoods: ['Center', 'Nova Varos', 'Stara Varos'] },
  'Budva': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Becici', 'Sveti Stefan'] },
  'Kotor': { type: 'tourist', tier: 2, neighborhoods: ['Old Town', 'Dobrota', 'Prcanj'] },
  'Niksic': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Gornja Varos', 'Mioce'] },
  'Herceg Novi': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Igalo', 'Njivice'] },
  'Bar': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Port Area', 'Sutomore'] },
  'Ulcinj': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Velika Plaza', 'Ada'] },
  'Tivat': { type: 'coastal', tier: 2, neighborhoods: ['Center', 'Porto Montenegro', 'Donja Lastva'] },

  // Greece
  'Athens': { type: 'capital', tier: 1, neighborhoods: ['Plaka', 'Kolonaki', 'Glyfada'] },
  'Thessaloniki': { type: 'regional', tier: 1, neighborhoods: ['Center', 'Kalamaria', 'Nea Krini'] },
  'Patras': { type: 'coastal', tier: 2, neighborhoods: ['Center', 'Rio', 'Psila Alonia'] },
  'Heraklion': { type: 'tourist', tier: 2, neighborhoods: ['Old Town', 'Nea Alikarnassos', 'Agia Marina'] },
  'Volos': { type: 'coastal', tier: 2, neighborhoods: ['Center', 'Nea Ionia', 'Agria'] },
  'Larissa': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Mezourlo', 'Nea Smyrni'] },
  'Ioannina': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Perama', 'Anatoli'] },
  'Kavala': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Kalamitsa', 'Tosca'] },
  'Chania': { type: 'tourist', tier: 2, neighborhoods: ['Old Town', 'Halepa', 'Nea Hora'] },
  'Rhodes': { type: 'tourist', tier: 2, neighborhoods: ['Old Town', 'Ixia', 'Ialyssos'] },

  // Bulgaria
  'Sofia': { type: 'capital', tier: 1, neighborhoods: ['Center', 'Lozenets', 'Studentski Grad'] },
  'Plovdiv': { type: 'regional', tier: 2, neighborhoods: ['Old Town', 'Kapana', 'Trakia'] },
  'Varna': { type: 'coastal', tier: 2, neighborhoods: ['Center', 'Sea Garden', 'Asparuhovo'] },
  'Burgas': { type: 'coastal', tier: 2, neighborhoods: ['Center', 'Lazur', 'Sea Garden'] },
  'Stara Zagora': { type: 'industrial', tier: 2, neighborhoods: ['Center', 'Zheleznicharski', 'Ayazmoto'] },
  'Pleven': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Kaylaka', 'Storgozia'] },
  'Ruse': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Druzhba', 'Zdravets'] },
  'Sliven': { type: 'industrial', tier: 3, neighborhoods: ['Center', 'Industrialna', 'Kvartala'] },
  'Dobrich': { type: 'regional', tier: 3, neighborhoods: ['Center', 'Balkanski', 'Dobrotitsa'] },

  // Romania
  'Bucharest': { type: 'capital', tier: 1, neighborhoods: ['Old Town', 'Dorobanti', 'Herastrau'] },
  'Cluj-Napoca': { type: 'regional', tier: 1, neighborhoods: ['Center', 'Marasti', 'Gheorgheni'] },
  'Timisoara': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Fabric', 'Iosefin'] },
  'Brasov': { type: 'tourist', tier: 2, neighborhoods: ['Historic Center', 'Schei', 'Tractorul'] },
  'Iasi': { type: 'regional', tier: 1, neighborhoods: ['Center', 'Tatarasi', 'Pacurari'] },
  'Constanta': { type: 'coastal', tier: 2, neighborhoods: ['Old Town', 'Mamaia', 'Tomis'] },
  'Galati': { type: 'industrial', tier: 2, neighborhoods: ['Center', 'Micro 17', 'Tiglina'] },
  'Craiova': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Craiovita', 'Rovine'] },
  'Ploiesti': { type: 'industrial', tier: 2, neighborhoods: ['Center', 'Mihai Bravu', 'Nord'] },
  'Oradea': { type: 'regional', tier: 2, neighborhoods: ['Center', 'Nufarul', 'Iosia'] },
};
