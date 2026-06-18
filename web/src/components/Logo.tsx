export function Logo() {
  return (
    <span className="logo-lockup" aria-label="Pharos Aegis logo">
      <svg className="logo-mark" viewBox="0 0 48 48" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="antibodyGradient" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#653AFF" />
            <stop offset="1" stopColor="#B266FF" />
          </linearGradient>
        </defs>
        <path
          d="M24 5.5 39 11v11.6c0 9.3-5.8 17.5-15 20-9.2-2.5-15-10.7-15-20V11l15-5.5Z"
          fill="url(#antibodyGradient)"
        />
        <path
          d="M16.5 24c0-4.1 3.4-7.5 7.5-7.5s7.5 3.4 7.5 7.5-3.4 7.5-7.5 7.5-7.5-3.4-7.5-7.5Z"
          fill="#FFFFFF"
          fillOpacity="0.94"
        />
        <path
          d="M24 13.5v21M13.5 24h21M17.8 17.8l12.4 12.4M30.2 17.8 17.8 30.2"
          stroke="#653AFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="24" cy="24" r="3.4" fill="#0B0C0F" />
      </svg>
      <span className="logo-copy">
        <strong>Pharos Aegis</strong>
        <small>Shared immune network</small>
      </span>
    </span>
  );
}
