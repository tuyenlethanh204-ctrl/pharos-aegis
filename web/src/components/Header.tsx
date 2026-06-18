import { Link, NavLink } from 'react-router-dom';
import { Logo } from './Logo';

export function Header() {
  return (
    <header className="site-header">
      <Link to="/" className="brand">
        <Logo />
      </Link>
      <nav className="nav-links" aria-label="Primary navigation">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/demo">Live Demo</NavLink>
      </nav>
    </header>
  );
}
