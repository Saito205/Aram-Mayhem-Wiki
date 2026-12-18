const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round' };

const PATHS = {
  champions: <path d="M12 2C7 2 4 5.5 4 10v7l4 5v-8l-2-3 5 1.5V22h2v-9.5l5-1.5-2 3v8l4-5v-7c0-4.5-3-8-8-8z" />,
  augments: <path fillRule="evenodd" d="m12 1.500 9 5.500v10l-9 5.500L3 17V7zm0 5L7.500 12l4.500 5.500 4.500-5.500z" />,
  items: <path fillRule="evenodd" d="M8 6V5a4 4 0 0 1 8 0v1h2a3 3 0 0 1 3 3v2l-7 3v-1h-4v1l-7-3V9a3 3 0 0 1 3-3zm2 0h4V5a2 2 0 0 0-4 0zM3 13l7 3v1h4v-1l7-3v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" />,
  table: <path d="M3 4h18v4H3zm0 6h5v10H3zm7 0h11v10H10z" />,
  grid: <path d="M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z" />,
  chevron: <path d="m6 9 6 6 6-6" {...stroke} />,
  close: <path d="m6 6 12 12M18 6 6 18" {...stroke} />,
};

export const Icon = ({ name, size = 20 }) => (
  <svg className={`icon icon-${name}`} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {PATHS[name]}
  </svg>
);
