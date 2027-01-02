import { email, number, objectId, optional, text } from '../../../shared/validation';
import { internationalPhone } from '../../identity';

/** What a visitor may send with an inquiry; it is stored and mailed to people, so everything has a length. */
const SENDER = {
  message: text({ max: 5_000 }),
  buyerName: text({ max: 100 }),
  buyerEmail: email(),
  buyerPhone: optional(internationalPhone),
};

export const PROPERTY_INQUIRY_FIELDS = { ...SENDER, propertyId: objectId() };
export const AGENT_INQUIRY_FIELDS = { ...SENDER, agentId: objectId() };
export const AREA_INQUIRY_FIELDS = {
  ...SENDER,
  location: text({ min: 2, max: 100 }),
  propertyType: optional(text({ max: 50 })),
  budget: optional(number({ min: 0, max: 1_000_000_000 })),
};
