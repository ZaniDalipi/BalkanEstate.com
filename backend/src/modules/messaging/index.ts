/** What may be sent into a conversation. */
export { readMessage, MAX_MESSAGE_LENGTH } from './domain/messageInput';
export { messagePhoto } from './application/messagePhoto';
export { AGENT_INQUIRY_FIELDS, AREA_INQUIRY_FIELDS, PROPERTY_INQUIRY_FIELDS } from './domain/inquiryFields';
export { deliverLive, tellRecipient } from './application/messageDelivery';
