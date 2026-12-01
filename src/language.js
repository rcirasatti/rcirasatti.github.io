import indonesian from './data/id.json';
import { usePreference } from './preferences';

const pickLanguage = (saved) => (saved === 'id' ? 'id' : 'en');

// Indonesian texts are looked up by the English text. A text edited in the CMS
// has no entry until id.json is updated, so it simply shows in English.
export function useLanguage() {
  const [lang, setLang] = usePreference('lang', pickLanguage, 'en');
  const t = (text, values = {}) =>
    Object.entries(values).reduce(
      (result, [name, value]) => result.replace(`{${name}}`, value),
      (lang === 'id' && indonesian[text]) || text || '',
    );
  return { lang, setLang, t };
}
