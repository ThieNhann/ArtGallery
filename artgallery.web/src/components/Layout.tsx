import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CSSProperties } from 'react';
import { getPublicSettings } from '../api/publicApi';
import { useAuth } from '../auth/AuthContext';
import { getCart } from '../api/cartApi';

export function Layout() {
  const { pathname } = useLocation();
  const { session, signOut } = useAuth();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: ['public-settings'],
    queryFn: getPublicSettings,
  });
  const settings = settingsQuery.data;
  const shellStyle = settings?.primaryColor
    ? ({ '--gallery-primary': settings.primaryColor } as CSSProperties)
    : undefined;
  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: ({ signal }) => getCart(signal),
    enabled: Boolean(session),
  });
  const cartCount = cartQuery.data?.items.length ?? 0;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="site-shell" style={shellStyle}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <NavLink className="site-header__brand" to="/" aria-label={`${settings?.shopName ?? 'Art Gallery'} home`}>
          {settings?.logoUrl ? (
            <img className="site-header__logo" src={settings.logoUrl} alt="" />
          ) : (
            settings?.shopName ?? 'Art Gallery'
          )}
        </NavLink>
        <nav className="site-header__nav" aria-label="Main navigation">
          <NavLink to="/works">Works</NavLink>
          <NavLink to="/artist">Artist</NavLink>
        </nav>
        <div className="site-header__actions">
          {session ? (
            <>
              <span className="site-header__account">{session.fullName}</span>
              {session.roles.includes('Admin') && (
                <NavLink className="site-header__admin" to="/admin/paintings">Admin</NavLink>
              )}
              <NavLink className="site-header__cart" to="/cart">
                Cart <span aria-label={`${cartCount} items`}>{String(cartCount).padStart(2, '0')}</span>
              </NavLink>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  signOut();
                  queryClient.removeQueries({ queryKey: ['cart'] });
                }}
              >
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
        <span>{settings?.shopName ?? 'Art Gallery'}</span>
        <span>Original physical paintings{settings?.artistName ? ` · ${settings.artistName}` : ''}</span>
        {settings?.contactEmail && <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>}
      </footer>
    </div>
  );
}