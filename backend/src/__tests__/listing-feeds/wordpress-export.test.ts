process.env.SKIP_TEST_DB = 'true';

import { detectXmlFeed } from '../../modules/property-feeds/infrastructure/adapters/xmlFeed/detectXmlFeed';
import { buildJsonFieldMap } from '../../modules/property-feeds/domain/attributes/buildJsonFieldMap';
import { feedCoverage } from '../../modules/property-feeds/domain/attributes/feedCoverage';
import { fieldForFeedKey } from '../../modules/property-feeds/domain/attributes/labelMap';
import {
  coordinatePairOf,
  splitJoinedUrls,
  taxonomyTerms,
} from '../../modules/property-feeds/domain/attributes/joinedValues';
import { explicitListingType, resolvePropertyType } from '../../modules/property-feeds/domain/feedFields/listingKind';
import { collectImageUrls, extractMappedFields } from '../../modules/property-feeds/domain/feedFields/mapFields';
import { parsePriceAmount } from '../../modules/property-feeds/domain/feedFields/price';
import type { IListingSource } from '../../modules/property-feeds/infrastructure/models/ListingSource';

/**
 * A WordPress site on the RealHomes theme, exported with WP All Export: the
 * photos come joined by | in <ImageURL>, the details as theme post meta
 * (REAL_HOMES_property_*), the map position as "lat,lng,zoom", and the
 * categories as paths ("Stambeni prostori>Stanovi").
 */
const photo = (n: number) => `https://agency.example/wp-content/uploads/2024/05/photo-${n}.jpg`;
const WP_EXPORT = `<?xml version="1.0" encoding="UTF-8"?>
<data>
  <post>
    <id>101</id>
    <Title>Četverosobni stan | 89 m2 | Osijek</Title>
    <Content><![CDATA[Stan u centru grada.]]></Content>
    <PostType>property</PostType>
    <Permalink>https://agency.example/property/stan-89/</Permalink>
    <ImageURL>${[1, 2, 3].map(photo).join('|')}</ImageURL>
    <ImageFilename>photo-1.jpg|photo-2.jpg|photo-3.jpg</ImageFilename>
    <ImagePath>/home/site/public_html/wp-content/uploads/2024/05/photo-1.jpg</ImagePath>
    <ImageID>11|12|13</ImageID>
    <ImageFeatured>${photo(1)}</ImageFeatured>
    <PropertyFeatures>Centralno grijanje|Drveni parket</PropertyFeatures>
    <PropertyTypes>Stambeni prostori&gt;Stanovi</PropertyTypes>
    <PropertyLocations>Osijek&gt;Gornji grad</PropertyLocations>
    <PropertyStatuses>Prodaja</PropertyStatuses>
    <REAL_HOMES_property_price>260000</REAL_HOMES_property_price>
    <REAL_HOMES_property_price_postfix>EUR</REAL_HOMES_property_price_postfix>
    <REAL_HOMES_property_size>89</REAL_HOMES_property_size>
    <REAL_HOMES_property_bedrooms>4</REAL_HOMES_property_bedrooms>
    <REAL_HOMES_property_bathrooms>2</REAL_HOMES_property_bathrooms>
    <REAL_HOMES_property_id>GN-101</REAL_HOMES_property_id>
    <REAL_HOMES_property_location>45.5564237,18.6922549,14</REAL_HOMES_property_location>
    <REAL_HOMES_property_address>Ulica Dobriše Cesarića, Osijek, Croatia</REAL_HOMES_property_address>
    <REAL_HOMES_property_images>11|12|13</REAL_HOMES_property_images>
  </post>
  <post>
    <id>102</id>
    <Title>Oranica | 25.572 m2</Title>
    <Content>Oranica.</Content>
    <Permalink>https://agency.example/property/oranica/</Permalink>
    <ImageURL>${photo(4)}</ImageURL>
    <PropertyTypes>Zemljišta&gt;Oranice</PropertyTypes>
    <PropertyLocations></PropertyLocations>
    <PropertyStatuses>Zakup</PropertyStatuses>
    <REAL_HOMES_property_price>50000</REAL_HOMES_property_price>
    <REAL_HOMES_property_location>45.80,18.62,12</REAL_HOMES_property_location>
    <REAL_HOMES_property_address>Branjin Vrh, Osijek-Baranja County, Croatia</REAL_HOMES_property_address>
  </post>
</data>`;

const source = (fieldMap: Record<string, string>) => ({ fieldMap } as unknown as IListingSource);

describe('a WordPress (WP All Export) listings feed', () => {
  it('maps the photos, theme fields and categories', async () => {
    const xml = await detectXmlFeed(WP_EXPORT);
    if (xml?.kind !== 'listings') throw new Error('feed not detected');
    const fieldMap = buildJsonFieldMap(xml.items[0]);
    expect(fieldMap).toMatchObject({
      images: 'ImageURL',
      price: 'REAL_HOMES_property_price',
      beds: 'REAL_HOMES_property_bedrooms',
      baths: 'REAL_HOMES_property_bathrooms',
      sqft: 'REAL_HOMES_property_size',
      address: 'REAL_HOMES_property_address',
      propertyType: 'PropertyTypes',
      listingType: 'PropertyStatuses',
      city: 'PropertyLocations',
      amenities: 'PropertyFeatures',
    });
    // The map position is not a place name.
    expect(Object.values(fieldMap)).not.toContain('REAL_HOMES_property_location');
  });

  it('shows every field as found in the wizard checklist', async () => {
    const xml = await detectXmlFeed(WP_EXPORT);
    if (xml?.kind !== 'listings') throw new Error('feed not detected');
    const coverage = feedCoverage(xml.items[0], buildJsonFieldMap(xml.items[0]));
    expect(coverage.filter((c) => !c.found).map((c) => c.field)).toEqual([]);
  });

  it('reads each listing in full', async () => {
    const xml = await detectXmlFeed(WP_EXPORT);
    if (xml?.kind !== 'listings') throw new Error('feed not detected');
    const fieldMap = buildJsonFieldMap(xml.items[0]);
    const [flat, field] = xml.items.map((item) => extractMappedFields({ id: 'x', raw: item }, source(fieldMap)));

    expect(collectImageUrls(flat)).toEqual([1, 2, 3].map(photo));
    expect(parsePriceAmount(flat.price)).toBe(260000);
    expect(resolvePropertyType(flat)).toBe('apartment');
    expect(explicitListingType(flat)).toBe('sale');
    expect(flat).toMatchObject({ lat: 45.5564237, lng: 18.6922549 });

    expect(collectImageUrls(field)).toEqual([photo(4)]);
    expect(resolvePropertyType(field)).toBe('land');
    expect(explicitListingType(field)).toBe('rent');
    expect(field).toMatchObject({ lat: 45.8, lng: 18.62 });
  });
});

describe('WordPress theme field names', () => {
  it.each([
    ['REAL_HOMES_property_price', 'price'],
    ['REAL_HOMES_property_bedrooms', 'beds'],
    ['REAL_HOMES_property_lot_size', 'plotSqm'],
    ['fave_property_bathrooms', 'baths'],
    ['houzez_geolocation_lat', 'lat'],
    ['PropertyStatuses', 'listingType'],
  ])('%s → %s', (key, field) => {
    expect(fieldForFeedKey(key)).toBe(field);
  });

  it('leaves SEO and layout meta alone', () => {
    expect(fieldForFeedKey('_yoast_wpseo_primary_property_city')).toBeUndefined();
    expect(fieldForFeedKey('REAL_HOMES_property_price_postfix')).toBeUndefined();
  });
});

describe('joined values', () => {
  it('splits photo URLs joined by | or commas, keeping commas inside a URL', () => {
    expect(splitJoinedUrls('https://a.example/1.jpg|https://a.example/2.jpg')).toHaveLength(2);
    expect(splitJoinedUrls('https://a.example/1.jpg, https://a.example/2.jpg')).toHaveLength(2);
    expect(splitJoinedUrls('https://a.example/img,w_800/1.jpg')).toEqual(['https://a.example/img,w_800/1.jpg']);
  });

  it('lists category terms most specific first', () => {
    expect(taxonomyTerms('Stambeni prostori>Stanovi|Stambeni prostori>Urbane vile'))
      .toEqual(['Stanovi', 'Urbane vile', 'Stambeni prostori']);
  });

  it('reads a map position with or without a zoom, and nothing else', () => {
    expect(coordinatePairOf('45.6611062,18.778578,12')).toEqual({ lat: 45.6611062, lng: 18.778578 });
    expect(coordinatePairOf('45.66, 18.77')).toEqual({ lat: 45.66, lng: 18.77 });
    expect(coordinatePairOf('Osijek, Croatia')).toBeUndefined();
    expect(coordinatePairOf('0.0,0.0')).toBeUndefined();
  });
});
