/** "BR" → 🇧🇷 */
export function flag(cc?: string | null): string {
  if (!cc || !/^[A-Z]{2}$/.test(cc)) return '';
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
export const COUNTRIES = ('AR AU AT BD BE BO BR BN KH CA CL CN CO CR HR CZ DK DO EC EG SV FI FR DE GR GT HN HK HU IN ID IE IL IT JP KZ KE KR KW LA MO MY MX MN MA MM NP NL NZ NI NG NO PK PA PY PE PH PL PT PR QA RO RU SA RS SG SK ZA ES LK SE CH TW TH TR UA AE GB US UY UZ VE VN').split(' ');
export function countryName(cc: string, lang: string): string {
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(cc) ?? cc; } catch { return cc; }
}
