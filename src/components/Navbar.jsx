import React from 'react';

export default function Navbar({
  logoUrl,
  cartCount,
  onOpenCart,
  session,
  onGoLogin,
  onLogout,
  onNavigateHome,
  onOpenDashboard,
}) {
  function scrollTo(id) {
    onNavigateHome();
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 30);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#2e1002] bg-[#180700]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => scrollTo('home')}
          className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-[#ff5d00]"
        >
          {logoUrl && (
            <img src={logoUrl} alt="logo" className="h-6 w-6 rounded-full object-cover" />
          )}
          <span>pizzashop</span>
        </button>

        <nav className="hidden items-center gap-7 text-xs font-medium text-stone-300 md:flex">
          <button type="button" onClick={() => scrollTo('home')} className="hover:text-[#ff5d00]">
            Home
          </button>
          <button type="button" onClick={() => scrollTo('menu')} className="hover:text-[#ff5d00]">
            Menu
          </button>
          <button type="button" onClick={() => scrollTo('events')} className="hover:text-[#ff5d00]">
            Events
          </button>
          <button type="button" onClick={() => scrollTo('about')} className="hover:text-[#ff5d00]">
            About us
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          {!session ? (
            <button
              type="button"
              onClick={onGoLogin}
              className="rounded-full bg-[#ff5d00] px-5 py-1.5 text-xs font-bold text-white shadow-md shadow-[#ff5d00]/25 transition hover:bg-[#e55200]"
            >
              Log in
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="rounded-full border border-[#ff5d00] px-3.5 py-1 text-[11px] font-bold uppercase text-[#ff5d00] transition hover:bg-[#ff5d00] hover:text-white"
              >
                {session.role === 'worker' ? 'Worker Panel' : 'Admin Panel'}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full bg-[#2b0e02] px-3 py-1 text-[11px] font-semibold text-stone-300 hover:text-white"
              >
                Chiqish
              </button>
            </div>
          )}

          {/* O'ngdagi savat ikonkasi: bosilganda chapdan Buyurtmalarim drawer chiqadi */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Buyurtmalarim savati"
            className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#ff5d00] text-white shadow-md shadow-[#ff5d00]/30 transition hover:scale-105 hover:bg-[#e55200]"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold text-[#180700]">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
