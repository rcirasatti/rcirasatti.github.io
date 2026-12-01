import logos from './data/logos.json';

// Skills that have no logo of their own get a small line drawing of what they are.
const DRAWINGS = {
  sql: 'M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0',
  'rest api': 'M8 4C3 4 7 12 2 12c5 0 1 8 6 8M16 4c5 0 1 8 6 8-5 0-1 8-6 8',
  etl: 'M3 4h18l-7 8v6l-4 3v-9z',
  xgboost: 'M12 3v5M12 8L5 14M12 8l7 6M5 14v6M5 14l5 6M19 14v6M19 14l-5 6',
  matplotlib: 'M3 3v18h18M8 17v-5M13 17V7M18 17v-8',
  'time-series analysis': 'M3 3v18h18M6 16l4-6 4 4 6-9',
  'database design': 'M3 3h8v6H3zM13 15h8v6h-8zM7 9v9h6',
};

// The kawung petal stands in for anything that is not listed yet.
const FALLBACK = 'M12 12C3 10 3 3 3 3s7 0 9 9c2-9 9-9 9-9s0 7-9 9c9 2 9 9 9 9s-7 0-9-9c-2 9-9 9-9 9s0-7 9-9z';

// "Laravel 11", "MikroTik (MTCNA)" and "TensorFlow/Keras" are looked up by their first name.
const lookupKey = (name) =>
  name
    .toLowerCase()
    .replace(/\s*\(.*\)/, '')
    .replace(/\s+[\d.]+$/, '')
    .split('/')[0]
    .trim();

export default function TechIcon({ name }) {
  const key = lookupKey(name);
  const logo = logos[key];
  return (
    <svg className="tech-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {logo ? (
        <path d={logo} fill="currentColor" />
      ) : (
        <path
          d={DRAWINGS[key] || FALLBACK}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
