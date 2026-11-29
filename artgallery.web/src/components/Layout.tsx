import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

export function Layout() {
  const { pathname } = useLocation();
  const { session, signOut } = useAuth();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <NavLink className="site-header__brand" to="/" aria-label="Art Gallery home">
          Art Gallery
        </NavLink>
        <nav className="site-header__nav" aria-label="Main navigation">
          <NavLink to="/works">Works</NavLink>
          <NavLink to="/artist">Artist</NavLink>
        </nav>
        <div className="site-header__actions">
          {session ? (
            <>
              <span className="site-header__account">{session.fullName}</span>
              <button className="text-button" type="button" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>Art Gallery</span>
        <span>Original physical paintings · Demo Artist</span>
        <a href="mailto:artist@example.com">artist@example.com</a>
      </footer>
    </div>
  );
}