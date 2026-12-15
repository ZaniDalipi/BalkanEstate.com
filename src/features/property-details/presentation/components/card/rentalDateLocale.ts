/** The locale a rental's free date is written in: Montenegrin and Albanian need their region. */
export const rentalDateLocale = (language: string) =>
  language === 'me' ? 'sr-Latn-ME' : language === 'sq' ? 'sq-AL' : language;
