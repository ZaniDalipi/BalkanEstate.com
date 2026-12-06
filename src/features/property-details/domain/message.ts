/**
 * Text the presentation translates: a translation key and its values (a `defaultValue`
 * among them when the English text is built here). Domain code cannot import i18next.
 */
export interface Message {
  key: string;
  values?: Record<string, unknown>;
}
