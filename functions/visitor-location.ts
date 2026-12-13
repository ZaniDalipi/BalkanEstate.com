/**
 * GET /visitor-location → { location: { lat, lng } | null }
 *
 * Where the visitor roughly is, so the site can mention an open house or
 * auction nearby without asking for the browser's location. See
 * _visitor-location.ts.
 */
import { visitorLocationResponse } from './_visitor-location';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const onRequestGet = async (context: any): Promise<Response> => visitorLocationResponse(context.request?.cf);
