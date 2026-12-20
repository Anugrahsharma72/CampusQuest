const paths = {
  explore:
    'M7 0h2v2h3v2h2v3h2v2h-2v3h-2v2H9v2H7v-2H4v-2H2V9H0V7h2V4h2V2h3z M5 3v2H3v6h2v2h6v-2h2V5h-2V3z M11 5v2h-1v2H8v1H7v1H5V9h1V7h2V6h1V5z',
  map: 'M0 3h2V2h2V1h2v1h2v1h2V2h2V1h4v12h-2v1h-2v1h-2v-1H8v-1H6v1H4v1H0z M2 5v8h1v-1h2V4H4v1z M7 4v7h1v1h2V5H8V4z M12 4v8h1v-1h1V3h-1v1z',
  eats: 'M0 1h2v4h1V1h2v4h1V1h2v6H6v1H5v7H3V8H2V7H0z M14 1h1v14h-2V9h-3V5h1V3h1V2h2z',
  profile:
    'M5 1h6v1h1v5h-2v1H6V7H4V2h1z M6 3v3h4V3z M4 9h8v1h2v2h1v3H1v-3h1v-2h2z M5 11v1H3v1h10v-1h-2v-1z',
  admin:
    'M7 0h2v1h3v1h3v7h-1v2h-2v2h-2v2H6v-2H4v-2H2V9H1V2h3V1h3z M7 2v1H4v1H3v4h1v2h2v2h4v-2h2V8h1V4h-1V3H9V2z',
  moon: 'M5 1h4v2H7v4h2v2h4V7h2v4h-1v2h-2v1h-2v1H5v-1H3v-2H1V5h1V3h2V2h1z M12 0h1v2h2v1h-2v2h-1V3h-2V2h2z',
  sun: 'M7 0h2v3H7z M7 13h2v3H7z M0 7h3v2H0z M13 7h3v2h-3z M2 2h2v2H2z M12 2h2v2h-2z M2 12h2v2H2z M12 12h2v2h-2z M6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z',
  pin: 'M5 0h6v1h2v2h1v6h-1v1h-1v1h-1v1h-1v2H9v2H7v-2H6v-2H5v-1H4v-1H3V9H2V3h1V1h2z M6 4v4h4V4z',
  arrow: 'M8 2h2v2h2v2h2v1h2v2h-2v1h-2v2h-2v2H8v-2h1v-2h2V9H0V7h11V6H9V4H8z',
  sound: 'M0 5h3V4h1V3h1V2h1V1h2v14H6v-1H5v-1H4v-1H3v-1H0z M10 5h2v6h-2z M14 3h2v10h-2z',
  mute: 'M0 5h3V4h1V3h1V2h1V1h2v14H6v-1H5v-1H4v-1H3v-1H0z M10 5h2v2h-2z M14 5h2v2h-2z M12 7h2v2h-2z M10 9h2v2h-2z M14 9h2v2h-2z',
};

export default function PixelIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 16 16"
      fill="currentColor"
      fillRule="evenodd"
      shapeRendering="crispEdges"
    >
      <path d={paths[name]} />
    </svg>
  );
}
