import { Link } from 'react-router-dom';

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" className="brand" aria-label="Perisan Colors home" onClick={onClick}>
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="brand-word">
        perisan<span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
