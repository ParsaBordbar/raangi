import { Link } from 'react-router-dom';

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" className="brand" aria-label="Raangi home" onClick={onClick}>
      <img className="brand-logo" src="/raangi.png" alt="" aria-hidden="true" width={36} height={36} />
      <span className="brand-word">Raangi</span>
    </Link>
  );
}
