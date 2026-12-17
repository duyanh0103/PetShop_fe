// Admin nav icons copied from the design (AdminNavStates): 24px grid, 2px round stroke.
function NavIcon({ size = 20, children, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const GridIcon = (props) => (
  <NavIcon {...props}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </NavIcon>
);

export const BoxIcon = (props) => (
  <NavIcon {...props}>
    <path d="M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10" />
  </NavIcon>
);

export const TagIcon = (props) => (
  <NavIcon {...props}>
    <path d="M3 12V4h8l10 10-8 8L3 12z" />
    <circle cx="7.5" cy="7.5" r="1.5" />
  </NavIcon>
);

export const ReceiptIcon = (props) => (
  <NavIcon {...props}>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6" />
  </NavIcon>
);

export const UsersIcon = (props) => (
  <NavIcon {...props}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 4 6" />
  </NavIcon>
);

export const StarIcon = (props) => (
  <NavIcon {...props}>
    <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9L12 3z" />
  </NavIcon>
);

export const TicketIcon = (props) => (
  <NavIcon {...props}>
    <path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4V6zM14 6v12" />
  </NavIcon>
);

export const ChartIcon = (props) => (
  <NavIcon {...props}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </NavIcon>
);

export const GearIcon = (props) => (
  <NavIcon {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />
  </NavIcon>
);
