import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { authService } from "../api/services/authService";
import { authStorage } from "../api/authStorage";
import type { Me } from "../api/types/auth";

export default function NavbarComponent() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const desktopMenuRef = useRef<HTMLDivElement>(null);

  const isLoggedIn = useSyncExternalStore(
    authStorage.subscribe,
    authStorage.isLoggedIn,
    () => false,
  );
  const [me, setMe] = useState<Me | null>(null);
  const [meError, setMeError] = useState<string | null>(null);

  // Login state change handling
  const [prevIsLoggedIn, setPrevIsLoggedIn] = useState(isLoggedIn);
  if (isLoggedIn !== prevIsLoggedIn) {
    setPrevIsLoggedIn(isLoggedIn);
    setMe(null);
    setMeError(null);
    setMenuOpen(false);
  }

  const shouldFetchMe = menuOpen && isLoggedIn && !me && !meError;
  const meLoading = shouldFetchMe;

  const handleLogout = () => {
    authService.logout();
    setMenuOpen(false);
    navigate("/", { replace: true });
  };

  const handleLogin = () => {
    setMenuOpen(false);
    navigate("/login");
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const isInsideMobile = mobileMenuRef.current?.contains(target);
      const isInsideDesktop = desktopMenuRef.current?.contains(target);

      if (!isInsideMobile && !isInsideDesktop) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [menuOpen]);

  // Escape key close
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Load Me data in hamburger menu. I like writing hamburger in code comments
  useEffect(() => {
    if (!shouldFetchMe) return;

    let ignore = false;

    (async () => {
      try {
        const result = await authService.getMe();
        if (!ignore) setMe(result);
      } catch (err) {
        if (!ignore) {
          setMeError(err instanceof Error ? err.message : "Load user failed.");
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, [shouldFetchMe]);

  const desktopNavItemClass = ({ isActive }: { isActive: boolean }) =>
    `rounded px-4 py-1.5 text-sm ${
      isActive
        ? "bg-[#F05B43] text-white"
        : "border border-gray-500 text-gray-800"
    }`;

  const mobileMenuLinkClass =
    "block w-full px-4 py-3 text-left text-sm font-medium text-gray-800 hover:bg-gray-100";

  const mobileMenuLinkActiveClass = ({ isActive }: { isActive: boolean }) =>
    `block w-full px-4 py-3 text-left text-sm font-medium ${
      isActive ? "text-[#F05B43] bg-gray-50" : "text-gray-800 hover:bg-gray-100"
    }`;

  const hamburgerIcon = (
    <button
      aria-label="Menu"
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      onClick={() => setMenuOpen((v) => !v)}
      className="flex flex-col gap-1.5 p-2 cursor-pointer focus:outline-none"
    >
      <span className="block h-0.5 w-6 bg-gray-800" />
      <span className="block h-0.5 w-6 bg-gray-800" />
      <span className="block h-0.5 w-6 bg-gray-800" />
    </button>
  );

  return (
    <header className="relative border-b border-gray-500 px-4 py-3 md:px-6">
      {/* Mobile */}
      <div className="md:hidden">
        {isLoggedIn ? (
          <div className="flex items-center justify-between">
            <NavLink to="/" className="text-2xl text-gray-600">
              IMAP
            </NavLink>
            <div ref={mobileMenuRef}>{hamburgerIcon}</div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="w-10" />
            <NavLink to="/" className="text-2xl text-gray-600">
              IMAP
            </NavLink>
            <div ref={mobileMenuRef}>{hamburgerIcon}</div>
          </div>
        )}

        {menuOpen && (
          <div
            role="menu"
            className="absolute left-0 top-full z-50 w-full border-b border-gray-300 bg-white shadow-md"
          >
            {isLoggedIn ? (
              <>
                <div className="border-b border-gray-200 px-4 py-3">
                  {meLoading && (
                    <p className="text-xs text-gray-500">Loading…</p>
                  )}
                  {meError && <p className="text-xs text-red-600">{meError}</p>}
                  {me && (
                    <>
                      <p className="text-sm font-semibold text-gray-800">
                        {me.username}
                      </p>
                      <p className="text-xs capitalize text-gray-500">
                        {me.role}
                      </p>
                    </>
                  )}
                </div>
                <NavLink
                  to="/"
                  className={mobileMenuLinkActiveClass}
                  onClick={() => setMenuOpen(false)}
                >
                  MAP
                </NavLink>
                <NavLink
                  to="/mytickets"
                  className={mobileMenuLinkActiveClass}
                  onClick={() => setMenuOpen(false)}
                >
                  MY TICKETS
                </NavLink>
                <NavLink
                  to="/admin"
                  className={mobileMenuLinkActiveClass}
                  onClick={() => setMenuOpen(false)}
                >
                  ADMIN
                </NavLink>
                <NavLink
                  to="/support"
                  className={mobileMenuLinkActiveClass}
                  onClick={() => setMenuOpen(false)}
                >
                  SUPPORT
                </NavLink>

                <div className="border-t border-gray-200 mt-1">
                  <button
                    onClick={handleLogout}
                    className={`${mobileMenuLinkClass} text-red-600`}
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <NavLink
                  to="/support"
                  className={mobileMenuLinkClass}
                  onClick={() => setMenuOpen(false)}
                >
                  SUPPORT
                </NavLink>
                <button onClick={handleLogin} className={mobileMenuLinkClass}>
                  LOGIN
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Desktop */}
      <div className="hidden md:flex items-center justify-between">
        <NavLink to="/" className="text-2xl text-gray-600">
          IMAP
        </NavLink>

        <nav className="flex items-center gap-3">
          {isLoggedIn && (
            <>
              <NavLink to="/admin" className={desktopNavItemClass}>
                ADMIN
              </NavLink>
              <NavLink to="/mytickets" className={desktopNavItemClass}>
                MY TICKETS
              </NavLink>
            </>
          )}
          <NavLink to="/support" className={desktopNavItemClass}>
            SUPPORT
          </NavLink>

          <div className="relative" ref={desktopMenuRef}>
            {hamburgerIcon}

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-56 rounded border border-gray-300 bg-white shadow-md"
              >
                {isLoggedIn ? (
                  <>
                    <div className="border-b border-gray-200 px-4 py-2">
                      {meLoading && (
                        <p className="text-xs text-gray-500">Loading…</p>
                      )}
                      {meError && (
                        <p className="text-xs text-red-600">{meError}</p>
                      )}
                      {me && (
                        <>
                          <p className="text-sm font-semibold text-gray-800">
                            {me.username}
                          </p>
                          <p className="text-xs capitalize text-gray-500">
                            {me.role}
                          </p>
                        </>
                      )}
                    </div>

                    <button
                      role="menuitem"
                      onClick={handleLogout}
                      className={`${mobileMenuLinkClass} py-2`}
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <button
                    role="menuitem"
                    onClick={handleLogin}
                    className={`${mobileMenuLinkClass} py-2`}
                  >
                    Login
                  </button>
                )}
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
