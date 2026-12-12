/** BayStay shared helpers — LN editorial coastal */
const PRICE_LABELS = {
  1: "經濟 $",
  2: "中檔 $$",
  3: "舒適 $$$",
  4: "豪華 $$$$",
  5: "奢華 $$$$$",
};
const REGION_LABELS = { gba: "大灣區", asia: "亞洲熱門" };
const COUNTRY_LABELS = { MO: "澳門", CN: "中國", HK: "香港", TH: "泰國", JP: "日本", KR: "韓國" };

const CITY_CHIPS = [
  { key: "", label: "全部" },
  { key: "macau", label: "澳門" },
  { key: "guangzhou", label: "廣州" },
  { key: "zhuhai", label: "珠海" },
  { key: "shenzhen", label: "深圳" },
  { key: "hongkong", label: "香港" },
  { sep: true },
  { key: "bangkok", label: "曼谷" },
  { key: "chiangmai", label: "清邁" },
  { key: "phuket", label: "普吉" },
  { key: "huahin", label: "華欣" },
  { key: "samui", label: "蘇梅" },
  { key: "krabi", label: "甲米" },
  { key: "tokyo", label: "東京" },
  { key: "osaka", label: "大阪" },
  { key: "kyoto", label: "京都" },
  { key: "hakone", label: "箱根" },
  { key: "okinawa", label: "沖繩" },
  { key: "seoul", label: "首爾" },
  { key: "jeju", label: "濟州" },
  { key: "busan", label: "釜山" },
  { key: "other", label: "其他" },
];

const FEATURES_LIST = [
  {
    slug: "2026-10-21-taipa-village-halfday.html",
    date: "2026-10-21",
    location: "澳門氹仔",
    title: "氹仔舊城半日：官也街、小吃與一晚歇腳",
    lead: "先在官也街慢慢吃、慢慢買，再走到龍環葡韻歇腳拍照。半日節奏，連回站內酒店。",
    image: "assets/features/taipa-village-16x9.jpg",
    webp: "assets/features/taipa-village-16x9.webp",
  },
  {
    slug: "2026-10-20-coloane-slow-halfday.html",
    date: "2026-10-20",
    location: "澳門路環",
    title: "路環半日慢步：碼頭、蛋撻與一晚海邊歇腳",
    lead: "從恩尼斯前地買蛋撻，沿十月初五馬路走到碼頭與譚公廟，再把晚上留給海邊泳池。",
    image: "assets/features/coloane-village-16x9.jpg",
    webp: "assets/features/coloane-village-16x9.webp",
  },
  {
    slug: "2026-10-19-peninsula-slow-morning.html",
    date: "2026-10-19",
    location: "澳門半島",
    title: "澳門半島慢晨：古堡海景與老城小吃",
    lead: "先在古堡與河畔住下來，再沿半島老城慢慢走、慢慢吃。三站節奏，連回站內住宿。",
    image: "assets/features/peninsula-fort-16x9.jpg",
    webp: "assets/features/peninsula-fort-16x9.webp",
  },
  {
    slug: "2026-10-19-cotai-food-walk.html",
    date: "2026-10-19",
    location: "澳門路氹",
    title: "路氹午後散步：從泳池走到餐桌",
    lead: "先在酒店泳池放鬆，再沿威尼斯人、倫敦人與銀河一帶慢慢用餐。三站節奏，連回站內住宿。",
    image: "assets/features/cotai-strip-16x9.jpg",
    webp: "assets/features/cotai-strip-16x9.webp",
  },
];

const SCRIPT_BASE = (function () {
  try {
    if (typeof document !== "undefined" && document.currentScript && document.currentScript.src) {
      return new URL("../", document.currentScript.src).href;
    }
  } catch (e) {}
  return "";
})();

const FALLBACK_IMG = SCRIPT_BASE ? SCRIPT_BASE + "assets/cover-fallback.jpg" : "assets/cover-fallback.jpg";
const CACHE_V = "20261212a";

let _listingsPromise = null;

async function loadListings() {
  if (_listingsPromise) return _listingsPromise;
  const dataUrl = (SCRIPT_BASE ? SCRIPT_BASE + "data/listings.json" : "data/listings.json") + "?v=" + CACHE_V;
  _listingsPromise = fetch(dataUrl)
    .then(async (res) => {
      if (!res.ok) throw new Error("無法載入住宿資料（請透過靜態伺服器或線上網址開啟）");
      const data = await res.json();
      const rows = Array.isArray(data) ? data : data.listings || [];
      const listings = rows.filter((l) => l.status !== "draft");
      return { site: data && data.site, listings };
    })
    .catch((err) => {
      _listingsPromise = null;
      throw err;
    });
  return _listingsPromise;
}

/** Append UTM parameters safely at render time without mutating source objects. */
function withUtm(url, params) {
  if (!url) return "";
  try {
    const u = new URL(url, typeof location !== "undefined" ? location.href : "https://elvisvans.github.io/baystay/");
    Object.keys(params || {}).forEach((k) => {
      if (params[k] != null && params[k] !== "") u.searchParams.set(k, params[k]);
    });
    return u.toString();
  } catch (e) {
    return String(url);
  }
}

/** Outbound booking URL with consistent UTM attribution. */
function bookingUrlWithUtm(l) {
  const raw = l && l.booking_url ? String(l.booking_url).trim() : "";
  if (!raw) return "";
  return withUtm(raw, {
    utm_source: "baystay",
    utm_medium: "cta",
    utm_campaign: l.featured === true ? "featured" : "directory",
  });
}

function featuredBookingUrl(l) {
  return bookingUrlWithUtm(l);
}

function priceLabel(tier) {
  return PRICE_LABELS[tier] || `價位 ${tier}`;
}

function priceSymbols(tier) {
  const n = Math.min(5, Math.max(1, Number(tier) || 1));
  return "$".repeat(n);
}

function stars(score) {
  const n = Math.round(Number(score) || 0);
  return "★".repeat(Math.min(5, Math.max(0, n))) + "☆".repeat(Math.max(0, 5 - n));
}

function listingImage(l) {
  if (Array.isArray(l.photos) && l.photos.length) {
    const p = l.photos[0];
    if (typeof p === "string" && p) return p;
    if (p && (p.url || p.src)) return p.url || p.src;
  }
  const url = l.photo || l.image_url || l.cover_image || "";
  return url ? String(url).trim() : FALLBACK_IMG;
}

/** Rewrite full-size Wikimedia Commons originals to scaled thumbnail URLs. */
function toThumbUrl(url, width) {
  if (!url || url === FALLBACK_IMG) return FALLBACK_IMG;
  const w = width || 800;
  const clean = String(url).split("?")[0];
  const m = clean.match(/^https?:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)$/i);
  if (m && !/\.djvu$/i.test(m[1])) {
    return "https://commons.wikimedia.org/wiki/Special:FilePath/" + m[1] + "?width=" + w;
  }
  return url;
}

function nearbyFoodItems(l) {
  const raw = l.nearby_food || l.nearby_foods || [];
  const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return arr
    .map((x) => {
      if (!x) return "";
      if (typeof x === "string") return x.trim();
      return (x.name_zh || x.name || x.title || "").trim();
    })
    .filter(Boolean)
    .slice(0, 2);
}

function prefersReducedMotion() {
  return (
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function cardBits(l) {
  const bits = [];
  if ((l.tags || []).length) bits.push((l.tags || []).slice(0, 2).join(" · "));
  if (l.family_friendly) bits.push("親子友善");
  bits.push(priceSymbols(l.price_tier));
  return bits.join(" · ");
}

function cardMediaHTML(l, width, eager) {
  const orig = listingImage(l);
  const thumb = toThumbUrl(orig, width || 720);
  const loadingAttr = eager ? 'loading="eager"' : 'loading="lazy"';
  const badge = l.featured ? '<span class="card-badge-featured">精選</span>' : "";
  return `<div class="card-media">
    <img src="${escapeHtml(thumb)}" data-orig-src="${escapeHtml(orig)}" alt="${escapeHtml(l.name_zh)}" ${loadingAttr} decoding="async" />
    ${badge}
  </div>`;
}

/** Home Featured card (.feat-card). */
function featCardHTML(l) {
  const one = (l.highlights && l.highlights[0]) || l.one_liner_zh || cardBits(l);
  return `
    <a class="feat-card" href="listing.html?id=${encodeURIComponent(l.id)}">
      ${cardMediaHTML(l, 720, false)}
      <div class="body">
        <p class="city">${escapeHtml(l.city || "")}</p>
        <h3>${escapeHtml(l.name_zh)}</h3>
        <p>${escapeHtml(one)}</p>
      </div>
    </a>`;
}

/** Listings directory card (.dir-card). */
function dirCardHTML(l) {
  const tags = (l.tags || []).slice(0, 3);
  const tagHtml = tags.length
    ? `<div class="tags">${tags.map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>`
    : "";
  const one =
    (l.highlights && l.highlights[0]) ||
    l.one_liner_zh ||
    l.one_liner_en ||
    cardBits(l);
  const scoreHtml = l.editor_score
    ? `<span class="score" aria-label="編輯評分 ${escapeHtml(l.editor_score)} 分">★ ${escapeHtml(Number(l.editor_score).toFixed(1))}</span>`
    : "";
  return `
    <a class="dir-card" href="listing.html?id=${encodeURIComponent(l.id)}">
      ${cardMediaHTML(l, 720, false)}
      <div class="body">
        <p class="city">${escapeHtml(l.city || "")}</p>
        <h2>${escapeHtml(l.name_zh)}</h2>
        <p class="one">${escapeHtml(one)}</p>
        ${tagHtml}
        <div class="card-foot">
          <p class="price">${escapeHtml(priceLabel(l.price_tier))}</p>
          ${scoreHtml}
        </div>
      </div>
    </a>`;
}

/** Bind two-step fallback on native <img> elements: thumb -> original -> local fallback. */
function hydrateCardImages(root) {
  const scope = root && root.querySelectorAll ? root : document;
  scope.querySelectorAll("img[data-orig-src]").forEach((img) => {
    if (img.dataset.fbBound) return;
    img.dataset.fbBound = "1";
    img.addEventListener("error", function () {
      const orig = img.getAttribute("data-orig-src");
      if (orig && img.dataset.triedOrig !== "1" && img.src !== orig) {
        img.dataset.triedOrig = "1";
        img.src = orig;
      } else if (img.src !== FALLBACK_IMG) {
        img.src = FALLBACK_IMG;
      }
    });
  });
}

/** Scroll reveal via IntersectionObserver; unobserves after reveal. */
function initMotionReveal(selector) {
  const sel = selector || ".motion-reveal";
  const nodes = Array.prototype.slice.call(document.querySelectorAll(sel));
  if (!nodes.length) return;
  if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
    nodes.forEach((el) => el.classList.add("is-revealed"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -6% 0px" }
  );
  nodes.forEach((el) => io.observe(el));
}

/** Chapter-nav scroll-spy for editorial feature pages. */
function initChapterNavSpy(navSelector) {
  const nav = document.querySelector(navSelector || ".chapter-nav");
  if (!nav) return;
  const links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  if (!links.length) return;

  const pairs = links
    .map((a) => {
      const id = (a.getAttribute("href") || "").slice(1);
      const section = id ? document.getElementById(id) : null;
      return section ? { a, section, id } : null;
    })
    .filter(Boolean);
  if (!pairs.length) return;

  function setActive(id) {
    links.forEach((a) => {
      const match = (a.getAttribute("href") || "") === "#" + id;
      a.classList.toggle("is-active", match);
      a.classList.toggle("on", match);
      if (match) {
        a.setAttribute("aria-current", "location");
        try {
          a.scrollIntoView({
            inline: "nearest",
            block: "nearest",
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
        } catch (e) {}
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  if (typeof IntersectionObserver === "undefined") {
    setActive(pairs[0].id);
    return;
  }

  let current = "";
  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (!visible.length) return;
      const id = visible[0].target.id;
      if (id && id !== current) {
        current = id;
        setActive(id);
      }
    },
    { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.15, 0.35, 0.55] }
  );
  pairs.forEach((p) => io.observe(p.section));
}

function matchesCityChip(listing, cityKey) {
  if (!cityKey) return true;
  const raw = listing && listing.city_key != null ? String(listing.city_key) : "";
  return raw === cityKey;
}

function countByCityKey(listings) {
  const c = {};
  for (const l of listings) {
    const k = l.city_key || "other";
    c[k] = (c[k] || 0) + 1;
  }
  return c;
}

/** Render accessible city filter chips. */
function renderCityChips(container, opts = {}) {
  if (!container) return;
  const active = opts.active || "";
  const counts = opts.counts || {};
  const showCounts = !!opts.showCounts;
  container.innerHTML = CITY_CHIPS.map((c) => {
    if (c.sep) return `<span class="chip-sep" aria-hidden="true">｜</span>`;
    const isOn = c.key === active;
    const on = isOn ? " on" : "";
    const n = c.key === "" ? "" : showCounts ? ` <span class="chip-n">(${counts[c.key] || 0})</span>` : "";
    return `<button type="button" class="chip${on}" data-city="${c.key}" aria-pressed="${isOn ? "true" : "false"}">${c.label}${n}</button>`;
  }).join("");
  container.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (typeof opts.onSelect === "function") opts.onSelect(btn.getAttribute("data-city") || "");
    });
  });
}

function cityLabelByKey(key) {
  const item = CITY_CHIPS.find((c) => c.key === key);
  return item ? item.label : key || "其他";
}

/** Aggregate nearby_food entries from listings grouped by city_key in CITY_CHIPS order. */
function collectFoodByCity(listings) {
  const cityOrder = CITY_CHIPS.filter((c) => !c.sep && c.key).map((c) => c.key);
  const groupMap = {};

  (listings || []).forEach((l) => {
    const raw = l.nearby_food || l.nearby_foods || [];
    const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
    if (!arr.length) return;
    const ck = l.city_key || "other";
    if (!groupMap[ck]) {
      groupMap[ck] = {
        city_key: ck,
        label: cityLabelByKey(ck),
        stayIds: {},
        itemMap: {},
        items: [],
      };
    }
    const g = groupMap[ck];
    g.stayIds[l.id] = true;

    arr.forEach((entry) => {
      if (!entry) return;
      const name = (typeof entry === "string" ? entry : entry.name_zh || entry.name || entry.title || "").trim();
      const note = (typeof entry === "string" ? "" : entry.note || "").trim();
      if (!name) return;
      const key = name + "\u0000" + note;
      if (!g.itemMap[key]) {
        const rec = { name, note, stays: [], _staySeen: {} };
        g.itemMap[key] = rec;
        g.items.push(rec);
      }
      const rec = g.itemMap[key];
      if (!rec._staySeen[l.id]) {
        rec._staySeen[l.id] = true;
        rec.stays.push({
          id: l.id,
          name_zh: l.name_zh,
          city: l.city || "",
          featured: !!l.featured,
          editor_score: Number(l.editor_score) || 0,
        });
      }
    });
  });

  const keys = Object.keys(groupMap).sort((a, b) => {
    const ia = cityOrder.indexOf(a);
    const ib = cityOrder.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  return keys.map((ck) => {
    const g = groupMap[ck];
    g.items.forEach((it) => {
      it.stays.sort(
        (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.editor_score - a.editor_score
      );
      delete it._staySeen;
    });
    g.items.sort((a, b) => b.stays.length - a.stays.length);
    return {
      city_key: g.city_key,
      label: g.label,
      stayCount: Object.keys(g.stayIds).length,
      items: g.items,
    };
  });
}

/** Render editorial feature cards (used on features.html, food.html, and article cross-links). */
function renderFeatureCards(container, opts = {}) {
  if (!container) return;
  const exclude = opts.excludeSlug || "";
  const prefix = opts.prefix || "";
  const slugs = Array.isArray(opts.slugs) ? opts.slugs : null;
  let items = FEATURES_LIST.filter((f) => f.slug !== exclude);
  if (slugs && slugs.length) {
    const bySlug = {};
    items.forEach((f) => {
      bySlug[f.slug] = f;
    });
    items = slugs.map((s) => bySlug[s]).filter(Boolean);
  }
  container.innerHTML = items
    .map(
      (f) => `
      <a class="feature-card" href="${escapeHtml(prefix + "features/" + f.slug)}">
        <div class="card-media">
          <picture>
            <source srcset="${escapeHtml(prefix + f.webp)}" type="image/webp" />
            <img src="${escapeHtml(prefix + f.image)}" alt="${escapeHtml(f.title)}" loading="lazy" decoding="async" />
          </picture>
        </div>
        <div class="body">
          <p class="meta">${escapeHtml(f.date)} · ${escapeHtml(f.location)}</p>
          <h3>${escapeHtml(f.title)}</h3>
          <p class="lead">${escapeHtml(f.lead)}</p>
        </div>
      </a>`
    )
    .join("");
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

/* Explicit globals */
window.CITY_CHIPS = CITY_CHIPS;
window.FEATURES_LIST = FEATURES_LIST;
window.CACHE_V = CACHE_V;
window.FALLBACK_IMG = FALLBACK_IMG;
window.loadListings = loadListings;
window.withUtm = withUtm;
window.bookingUrlWithUtm = bookingUrlWithUtm;
window.featuredBookingUrl = featuredBookingUrl;
window.priceLabel = priceLabel;
window.priceSymbols = priceSymbols;
window.stars = stars;
window.listingImage = listingImage;
window.toThumbUrl = toThumbUrl;
window.nearbyFoodItems = nearbyFoodItems;
window.featCardHTML = featCardHTML;
window.dirCardHTML = dirCardHTML;
window.prefersReducedMotion = prefersReducedMotion;
window.hydrateCardImages = hydrateCardImages;
window.initMotionReveal = initMotionReveal;
window.initChapterNavSpy = initChapterNavSpy;
window.matchesCityChip = matchesCityChip;
window.countByCityKey = countByCityKey;
window.cityLabelByKey = cityLabelByKey;
window.collectFoodByCity = collectFoodByCity;
window.renderCityChips = renderCityChips;
window.renderFeatureCards = renderFeatureCards;
window.escapeHtml = escapeHtml;
window.qs = qs;
window.PRICE_LABELS = PRICE_LABELS;
window.REGION_LABELS = REGION_LABELS;
window.COUNTRY_LABELS = COUNTRY_LABELS;
