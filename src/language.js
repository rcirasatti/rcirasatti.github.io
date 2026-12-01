import manual from './data/id.json';
import automatic from './data/translations.json';
import { usePreference } from './preferences';

const pickLanguage = (saved) => (saved === 'id' ? 'id' : 'en');

// Indonesian texts are looked up by the English text. scripts/translate.mjs adds the texts
// edited in the CMS at deploy; one without an entry simply shows in English.
const indonesian = new Map([
  ...Object.entries(manual),
  ...(automatic.items || []).map((item) => [item.en, item.id]),
]);

export function useLanguage() {
  const [lang, setLang] = usePreference('lang', pickLanguage, 'en');
  const t = (text, values = {}) =>
    Object.entries(values).reduce(
      (result, [name, value]) => result.replace(`{${name}}`, value),
      (lang === 'id' && indonesian.get(text)) || text || '',
    );
  return { lang, setLang, t };
}
