/**
 * Wikipedia and Wikidata requests for one neighbourhood.
 */

import axios from 'axios';
import { parseSummary, parseWikidataEntity, type WikidataFacts, type WikiSummary } from '../domain/neighbourhoods/facts/wikiParsing';

const HEADERS = { 'User-Agent': 'BalkanEstate Research Bot/1.0 (real estate)', Accept: 'application/json' };
const TIMEOUT_MS = 8000;

export async function fetchWikidata(qid: string): Promise<WikidataFacts | null> {
  if (!/^Q\d+$/.test(qid)) return null;
  const res = await axios.get(`https://www.wikidata.org/wiki/Special:EntityData/${qid}.json`, {
    headers: HEADERS,
    timeout: TIMEOUT_MS,
  });
  return parseWikidataEntity(res.data, qid);
}

export async function fetchSummary(lang: string, title: string): Promise<WikiSummary | null> {
  if (!/^[a-z-]{2,12}$/.test(lang)) return null;
  const path = encodeURIComponent(title.replace(/ /g, '_'));
  const res = await axios.get(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${path}`, {
    headers: HEADERS,
    timeout: TIMEOUT_MS,
    validateStatus: s => s === 200 || s === 404,
  });
  return res.status === 200 ? parseSummary(res.data, lang) : null;
}
