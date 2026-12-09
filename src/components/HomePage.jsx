import React, { useState } from "react";

function PizzaCard({ pizza, onOrderNow }) {
  const [selectedSize, setSelectedSize] = useState("28");
  const sizes = ["22", "28", "33"];

  const multiplier =
    selectedSize === "22" ? 0.8 : selectedSize === "33" ? 1.25 : 1;
  const displayPrice = (Number(pizza.price || 0) * multiplier).toFixed(2);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#3a1604] bg-[#1d0901] p-4 text-center transition hover:border-[#ff5d00]/70">
      <div>
        <div className="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 border-[#ff5d00]/40 bg-[#120500] sm:h-28 sm:w-28">
          {pizza.imageUrl ? (
            <img
              src={pizza.imageUrl}
              alt={pizza.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[11px] text-stone-500">
              No image
            </div>
          )}
        </div>

        <h3 className="mt-3.5 text-sm font-extrabold text-white">
          {pizza.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-[11px] text-stone-400">
          {pizza.description || "Fresh hot pizza"}
        </p>

        <div className="mt-3.5 flex items-center justify-center gap-2">
          {sizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSelectedSize(sz)}
              className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition ${
                selectedSize === sz
                  ? "bg-[#ff5d00] text-white"
                  : "border border-[#4a1c06] text-stone-300 hover:border-[#ff5d00]"
              }`}
            >
              {sz}
            </button>
          ))}
        </div>

        <div className="mt-3.5 flex items-center justify-between px-1 text-[11px]">
          <span className="font-extrabold text-white">{displayPrice}$</span>
          <span className="font-semibold text-[#ff5d00]">
            {selectedSize} sm
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          onOrderNow({
            ...pizza,
            price: Number(displayPrice),
            size: selectedSize,
          })
        }
        className="mt-3.5 w-full rounded-full bg-[#ff5d00] py-2 text-xs font-bold text-white shadow-md shadow-[#ff5d00]/25 transition hover:bg-[#e55200]"
      >
        Order Now
      </button>
    </article>
  );
}

export default function HomePage({
  branches = [],
  selectedBranchId = "",
  categories = [],
  products = [],
  loading,
  error,
  onOrderNow,
}) {
  const [selectedCategory, setSelectedCategory] = useState("Show All");

  const categoryTabs = [
    "Show All",
    ...categories
      .map((c) => (typeof c === "string" ? c : c.name || c.title))
      .filter(Boolean),
  ];

  const branchFiltered = selectedBranchId
    ? products.filter((p) => String(p.branchId) === String(selectedBranchId))
    : products;

  const visibleProducts =
    selectedCategory === "Show All"
      ? branchFiltered
      : branchFiltered.filter(
          (p) =>
            (p.categoryName || "").toLowerCase() ===
            selectedCategory.toLowerCase(),
        );

  const heroImage = products[0]?.imageUrl || branches[0]?.imageUrl || "";
  const aboutLeftImage = products[0]?.imageUrl || "";
  const aboutRightImage =
    products[3]?.imageUrl || products[1]?.imageUrl || heroImage;

  const eventsList = [
    { title: "HOW WE COOKING", img: products[1]?.imageUrl || "" },
    { title: "TWO PIZZA FOR 1 PRICE", img: products[2]?.imageUrl || "" },
    { title: "FREE COFFEE FOR 2 PIZZA", img: products[3]?.imageUrl || "" },
    { title: "FAMILY DINNER", img: products[0]?.imageUrl || "" },
    { title: "FRESH CHEESE PULL", img: "" },
    { title: "PIZZA WITH FRIENDS", img: products[2]?.imageUrl || "" },
  ];

  function scrollTo(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div>
      {/* 1. HERO SECTION (filiallarsiz) */}
      <section
        id="home"
        className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-12"
      >
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
          <div>
            <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-5xl">
              The Fastest Pizza <br />
              Delivery <span className="text-[#ff5d00]">⚡</span>
            </h1>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-stone-300 sm:text-sm">
              We will deliver juicy pizza for your family in 30 minutes, if the
              courier is late - pizza is free!
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => scrollTo("menu")}
                className="rounded-full bg-[#ff5d00] px-6 py-2 text-xs font-bold text-white shadow-md shadow-[#ff5d00]/25 hover:bg-[#e55200]"
              >
                To order
              </button>
              <button
                type="button"
                onClick={() => scrollTo("menu")}
                className="rounded-full border border-[#ff5d00] px-6 py-2 text-xs font-bold text-[#ff5d00] hover:bg-[#ff5d00]/10"
              >
                Pizza-Menu
              </button>
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <div className="aspect-[16/10] w-full max-w-md overflow-hidden rounded-2xl border border-[#3a1604] bg-[#220a01] shadow-xl">
              {heroImage ? (
                <img
                  src={heroImage}
                  alt="Hero"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-stone-500">
                  Backenddan rasm yuklanmoqda...
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-700/60 bg-red-950/40 p-3 text-xs text-red-200">
            Backend xatosi: {error}
          </div>
        )}
      </section>

      {/* 2. MENU SECTION */}
      <section
        id="menu"
        className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-10"
      >
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
            Menu
          </h2>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {categoryTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedCategory(tab)}
                className={`rounded-full px-5 py-1.5 text-xs font-bold transition ${
                  selectedCategory === tab
                    ? "bg-[#ff5d00] text-white shadow-md shadow-[#ff5d00]/25"
                    : "border border-[#3a1604] bg-[#1d0901] text-stone-300 hover:border-[#ff5d00]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-4 xs:grid-cols-2 md:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl bg-[#220a01]"
              />
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-[#3a1604] bg-[#1d0901] p-6 text-center text-xs text-stone-400">
            Backendda bu kategoriya yoki filial uchun mahsulot topilmadi.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 xs:grid-cols-2 md:grid-cols-4">
            {visibleProducts.map((pizza) => (
              <PizzaCard key={pizza.id} pizza={pizza} onOrderNow={onOrderNow} />
            ))}
          </div>
        )}
      </section>

      {/* 3. EVENTS SECTION */}
      <section
        id="events"
        className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-10"
      >
        <h2 className="text-center text-2xl font-extrabold text-white sm:text-3xl">
          Events
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {eventsList.map((ev, idx) => (
            <div
              key={idx}
              className="relative flex h-36 flex-col justify-between overflow-hidden rounded-2xl border border-[#3a1604] bg-[#220a01] p-4"
            >
              {ev.img && (
                <img
                  src={ev.img}
                  alt={ev.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-55"
                  loading="lazy"
                />
              )}
              <div className="relative z-10">
                <h3 className="max-w-[160px] text-xs font-extrabold uppercase tracking-wide text-white drop-shadow">
                  {ev.title}
                </h3>
              </div>
              <div className="relative z-10">
                <button
                  type="button"
                  onClick={() => scrollTo("menu")}
                  className="rounded-full bg-[#ff5d00] px-4 py-1 text-[10px] font-bold text-white hover:bg-[#e55200]"
                >
                  More
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ABOUT US SECTION */}
      <section
        id="about"
        className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-12"
      >
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
              About us
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-stone-300">
              In just a couple of years, we have opened 6 outlets in different
              cities and deliver fresh hot pizzas quickly.
            </p>

            <div className="mt-4 aspect-[16/10] w-full max-w-sm overflow-hidden rounded-2xl border border-[#3a1604] bg-[#220a01]">
              {aboutLeftImage && (
                <img
                  src={aboutLeftImage}
                  alt="About outlet"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              )}
            </div>
          </div>

          <div className="flex justify-center md:justify-end">
            <div className="aspect-[16/10] w-full max-w-md overflow-hidden rounded-2xl border border-[#3a1604] bg-[#220a01]">
              {aboutRightImage && (
                <img
                  src={aboutRightImage}
                  alt="About pizza"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. FOOTER */}
      <footer className="mt-8 border-t border-[#2e1002] bg-[#120500]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 py-4 text-xs sm:px-6">
          <span className="font-extrabold text-[#ff5d00]">pizzashop</span>
          <span className="text-[11px] text-stone-400">+7 (937) 333-55-33</span>
        </div>
      </footer>
    </div>
  );
}
