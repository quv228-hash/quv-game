/** Отображает флаг выбранной страны. */
export default function Flag({ color, className }) {
  switch (color) {
    case '#e74c3c':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <rect width="36" height="8" fill="#fff"/>
          <rect y="8" width="36" height="8" fill="#2455a4"/>
          <rect y="16" width="36" height="8" fill="#d52b1e"/>
        </svg>
      );
    case '#f39c12':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <rect width="36" height="8" fill="#ed2939"/>
          <rect y="8" width="36" height="8" fill="#fff"/>
          <rect y="16" width="36" height="8" fill="#ed2939"/>
        </svg>
      );
    case '#2ecc71':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <rect width="36" height="24" fill="#e30a17"/>
          <circle cx="15" cy="12" r="7" fill="#fff"/>
          <circle cx="18" cy="12" r="5.6" fill="#e30a17"/>
          <path d="M24 7.5l1.3 3.1 3.3.2-2.6 2.1.9 3.2-2.9-1.8-2.8 1.8.8-3.2-2.5-2.1 3.2-.2z" fill="#fff"/>
        </svg>
      );
    case '#8b5a2b':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <rect width="36" height="8" fill="#111"/>
          <rect y="8" width="36" height="8" fill="#d00"/>
          <rect y="16" width="36" height="8" fill="#ffce00"/>
        </svg>
      );
    case '#e056a0':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <rect width="36" height="24" fill="#17356b"/>
          <path d="M0 0l36 24M36 0L0 24" stroke="#fff" strokeWidth="6"/>
          <path d="M0 0l36 24M36 0L0 24" stroke="#c8102e" strokeWidth="2.5"/>
          <path d="M18 0v24M0 12h36" stroke="#fff" strokeWidth="9"/>
          <path d="M18 0v24M0 12h36" stroke="#c8102e" strokeWidth="5"/>
        </svg>
      );
    case '#9b59b6':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <rect width="12" height="24" fill="#002395"/>
          <rect x="12" width="12" height="24" fill="#fff"/>
          <rect x="24" width="12" height="24" fill="#ed2939"/>
        </svg>
      );
    case '#1abc9c':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <rect width="12" height="24" fill="#009246"/>
          <rect x="12" width="12" height="24" fill="#fff"/>
          <rect x="24" width="12" height="24" fill="#ce2b37"/>
        </svg>
      );
    case 'none':
      return (
        <svg className={className} viewBox="0 0 36 24" aria-hidden="true">
          <circle cx="18" cy="12" r="9" fill="#f4f4f4" stroke="#aeb8c8" strokeWidth="2"/>
        </svg>
      );
    default: return null;
  }
}
