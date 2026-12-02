// @ts-check
// Small browser-only interactions for the static copies of the original reader pages.
// The storage keys below are where readers of a published snapshot keep their stars and marks: they
// stay as they are, whatever the site is called, so an existing reader's data remains readable.

/**
 * @typedef {{ url?: string; alt?: string }} SnapshotImage
 * @typedef {{
 *   id: string;
 *   title?: string;
 *   summary?: string;
 *   reason?: string | null;
 *   source?: string;
 *   category?: string;
 *   section?: string | null;
 *   platforms?: string[];
 *   tags?: string[];
 *   channel?: string;
 *   firstParty?: boolean;
 *   selected?: boolean;
 *   day?: string;
 *   original?: string | null;
 *   available?: boolean;
 *   image?: SnapshotImage | null;
 * }} SnapshotItem
 * @typedef {{ cards: Record<string, { html?: string }>; days: Record<string, string> }} SearchFeed
 * @typedef {{ key: string; label: string; children: Array<[string, string]>; all: Array<[string, string]> }} PlatformModeGroup
 * @typedef {{ game: PlatformModeGroup[]; hardware: PlatformModeGroup[]; industry: PlatformModeGroup[] }} PlatformModes
 * @typedef {{ id: string; title: string; source: string; original?: string | null; available?: boolean }} GroupReport
 * @typedef {{ reports: GroupReport[] }} GroupReportsData
 */

(() => {
  // Keep in sync with SITE_ROOT_META in site-root.ts (the pages-publish test checks both).
  const rootMeta = document.querySelector('meta[name="snapshot-site-root"]');
  const root = rootMeta instanceof HTMLMetaElement ? rootMeta.content : "";
  if (!root) return;
  const url = (part = "") => new URL(part, root).href;
  /**
   * @template T
   * @param {string} key
   * @param {T} fallback
   * @returns {T}
   */
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; } };
  /**
   * @param {string} key
   * @param {unknown} value
   */
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Reading remains available without storage. */ } };
  const savedKey = "gamehot.saved.v1";
  const readKey = "gamehot.read.v1";
  const MAX_READ = 5000;
  const MAX_SAVED = 500;
  /** @type {Record<string, "dark" | "system" | "light">} */
  const modes = { "深色": "dark", "跟随系统": "system", "浅色": "light" };
  /** @type {Array<[string, string]>} */
  const injectedPlatforms = [["PC","pc"],["Steam","steam"],["Epic","epic"],["Ubisoft","ubisoft"],["GOG","gog"],["EA App","ea-app"],["Battle.net","battlenet"],["其他 PC","pc-other"],["主机","console"],["PlayStation","playstation"],["Xbox","xbox"],["其他主机","console-other"],["手游","mobile"],["Google Play","google-play"],["App Store","apple-store"],["其他手游","mobile-other"],["掌机","handheld"],["Switch","switch"],["Switch 2","switch2"],["Steam Deck","steam-deck"],["PS Vita","ps-vita"],["其他掌机","handheld-other"],["VR","vr"],["Meta Quest","meta-quest"],["PS VR2","ps-vr2"],["SteamVR","steamvr"],["PICO","pico"],["其他 VR","vr-other"]];
  /** @type {PlatformModes | null} */
  const injectedPlatformModes = {"game":[{"key":"pc","label":"PC","children":[["Steam","steam"],["Epic","epic"],["Ubisoft","ubisoft"],["GOG","gog"],["EA App","ea-app"],["Battle.net","battlenet"]],"all":[["PC","pc"],["Steam","steam"],["Epic","epic"],["Ubisoft","ubisoft"],["GOG","gog"],["EA App","ea-app"],["Battle.net","battlenet"],["其他 PC","pc-other"]]},{"key":"console","label":"主机","children":[["PlayStation","playstation"],["Xbox","xbox"]],"all":[["主机","console"],["PlayStation","playstation"],["Xbox","xbox"],["其他主机","console-other"]]},{"key":"mobile","label":"手游","children":[["Google Play","google-play"],["App Store","apple-store"]],"all":[["手游","mobile"],["Google Play","google-play"],["App Store","apple-store"],["其他手游","mobile-other"]]},{"key":"handheld","label":"掌机","children":[["Switch","switch"],["Switch 2","switch2"],["Steam Deck","steam-deck"],["PS Vita","ps-vita"]],"all":[["掌机","handheld"],["Switch","switch"],["Switch 2","switch2"],["Steam Deck","steam-deck"],["PS Vita","ps-vita"],["其他掌机","handheld-other"]]},{"key":"vr","label":"VR","children":[["Meta Quest","meta-quest"],["PS VR2","ps-vr2"],["SteamVR","steamvr"],["PICO","pico"]],"all":[["VR","vr"],["Meta Quest","meta-quest"],["PS VR2","ps-vr2"],["SteamVR","steamvr"],["PICO","pico"],["其他 VR","vr-other"]]}],"hardware":[{"key":"hw-pc","label":"PC","children":[["显卡","hw-gpu"],["CPU","hw-cpu"],["主板","hw-motherboard"],["内存","hw-memory"],["硬盘","hw-storage"],["电源","hw-psu"],["机箱","hw-case"],["散热","hw-cooler"],["风扇","hw-fan"],["显示器","hw-monitor"],["笔记本","hw-laptop"],["整机","hw-desktop"],["键盘","hw-keyboard"],["鼠标","hw-mouse"],["音响耳机","hw-audio"],["手柄","hw-controller"]],"all":[["PC","hw-pc"],["显卡","hw-gpu"],["CPU","hw-cpu"],["主板","hw-motherboard"],["内存","hw-memory"],["硬盘","hw-storage"],["电源","hw-psu"],["机箱","hw-case"],["散热","hw-cooler"],["风扇","hw-fan"],["显示器","hw-monitor"],["笔记本","hw-laptop"],["整机","hw-desktop"],["键盘","hw-keyboard"],["鼠标","hw-mouse"],["音响耳机","hw-audio"],["手柄","hw-controller"],["其他 PC 硬件","hw-pc-other"]]},{"key":"hw-console","label":"主机","children":[["PlayStation","hw-playstation"],["Xbox","hw-xbox"]],"all":[["主机","hw-console"],["PlayStation","hw-playstation"],["Xbox","hw-xbox"],["其他主机","hw-console-other"]]},{"key":"hw-handheld","label":"掌机","children":[["Switch","hw-switch"],["Switch 2","hw-switch2"],["Steam Deck","hw-steam-deck"]],"all":[["掌机","hw-handheld"],["Switch","hw-switch"],["Switch 2","hw-switch2"],["Steam Deck","hw-steam-deck"],["其他掌机","hw-handheld-other"]]},{"key":"hw-vr","label":"VR","children":[["Meta Quest","hw-meta-quest"],["PS VR2","hw-ps-vr2"],["SteamVR","hw-steamvr"],["PICO","hw-pico"]],"all":[["VR","hw-vr"],["Meta Quest","hw-meta-quest"],["PS VR2","hw-ps-vr2"],["SteamVR","hw-steamvr"],["PICO","hw-pico"],["其他 VR","hw-vr-other"]]}],"industry":[{"key":"ind-studio","label":"厂商与人事","children":[],"all":[["厂商与人事","ind-studio"]]},{"key":"ind-sales","label":"财报与销量","children":[],"all":[["财报与销量","ind-sales"]]},{"key":"ind-policy","label":"政策与法务","children":[],"all":[["政策与法务","ind-policy"]]},{"key":"ind-events","label":"展会与奖项","children":[],"all":[["展会与奖项","ind-events"]]},{"key":"ind-esports","label":"电竞赛事","children":[],"all":[["电竞赛事","ind-esports"]]},{"key":"ind-tech","label":"开发与技术","children":[],"all":[["开发与技术","ind-tech"]]}]};
  /** @param {unknown} raw @returns {string} */
  const safeHttpUrl = (raw) => {
    if (typeof raw !== "string" || !raw.trim()) return "";
    try {
      const parsed = new URL(raw);
      return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : "";
    } catch { return ""; }
  };
  /** @returns {ScrollBehavior} */
  const scrollBehavior = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  const sameOriginReferrer = () => {
    try { return !!document.referrer && new URL(document.referrer).origin === location.origin; }
    catch { return false; }
  };
  /** @type {Promise<SnapshotItem[]> | null} */
  let indexPromise = null;
  /** @returns {Promise<SnapshotItem[]>} */
  const index = () => {
    if (!indexPromise) {
      const pending = fetch(url("search-index.json"), { credentials: "omit" })
        .then((r) => {
          if (!r.ok) throw new Error("搜索数据暂时不可用");
          return /** @type {Promise<SnapshotItem[]>} */ (r.json());
        })
        .catch((error) => {
          if (indexPromise === pending) indexPromise = null;
          throw error;
        });
      indexPromise = pending;
    }
    return indexPromise;
  };
  /** @param {Element} element @returns {string} */
  const itemId = (element) => {
    const holder = element.closest("[data-item-id]");
    return (holder instanceof HTMLElement ? holder.dataset.itemId : "") || document.body.dataset.snapshotItem || "";
  };
  /** @returns {Record<string, SnapshotItem>} */
  const saved = () => {
    const data = read(savedKey, /** @type {Record<string, SnapshotItem>} */ ({}));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  };
  /** @returns {Set<string>} */
  const readItems = () => {
    const list = read(readKey, /** @type {string[]} */ ([]));
    return new Set(Array.isArray(list) ? list : []);
  };
  /** @param {Record<string, SnapshotItem>} current */
  const writeSaved = (current) => {
    const entries = Object.entries(current);
    write(savedKey, entries.length > MAX_SAVED ? Object.fromEntries(entries.slice(-MAX_SAVED)) : current);
  };
  /** @param {string} mode */
  function theme(mode) {
    const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try { localStorage.setItem("gamehot-theme", mode); } catch { /* System theme still works. */ }
    document.querySelectorAll('[role="radiogroup"][aria-label="外观"]').forEach((group) => {
      const buttons = [...group.querySelectorAll('[role="radio"]')].filter((el) => el instanceof HTMLElement);
      buttons.forEach((button) => button.setAttribute("aria-checked", String(modes[button.title] === mode)));
      const indicator = group.querySelector(':scope > [aria-hidden="true"]');
      if (indicator instanceof HTMLElement) indicator.style.transform = `translateX(${Math.max(0, buttons.findIndex((button) => modes[button.title] === mode)) * 100}%)`;
    });
  }
  let chosenTheme = "system";
  try { chosenTheme = localStorage.getItem("gamehot-theme") || "system"; } catch { /* Keep system setting. */ }
  theme(chosenTheme);
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
    try { if ((localStorage.getItem("gamehot-theme") || "system") === "system") theme("system"); } catch { theme("system"); }
  });
  /** @param {string} mode */
  function font(mode) {
    const value = mode === "browser" ? "browser" : "system";
    document.documentElement.dataset.font = value;
    try { localStorage.setItem("gamehot-font", value); } catch { /* Keep the choice for this page. */ }
    document.querySelectorAll('select[aria-label="字体"]').forEach((select) => {
      if (select instanceof HTMLSelectElement) select.value = value;
    });
  }
  let chosenFont = "system";
  try { chosenFont = localStorage.getItem("gamehot-font") || "system"; } catch { /* Keep default. */ }
  font(chosenFont);
  document.querySelectorAll('select[aria-label="字体"]').forEach((select) => {
    if (select instanceof HTMLSelectElement) select.addEventListener("change", () => font(select.value));
  });
  function syncStars() {
    const current = saved();
    document.querySelectorAll('button[aria-label="收藏"], button[aria-label="取消收藏"], nav[aria-label="阅读工具"] button[aria-pressed]').forEach((button) => {
      if (!(button instanceof HTMLButtonElement)) return;
      const active = !!current[itemId(button)];
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", active ? "取消收藏" : "收藏");
      button.title = active ? "取消收藏" : "收藏";
      button.style.color = active ? "var(--accent)" : "";
      const mark = button.querySelector("svg path");
      if (mark) mark.setAttribute("fill", active ? "currentColor" : "none");
      if (button.closest('nav[aria-label="阅读工具"]')) {
        const caption = [...button.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? "").trim());
        if (caption) caption.textContent = active ? "已收藏" : "收藏";
      }
    });
  }
  /**
   * @template {keyof HTMLElementTagNameMap} K
   * @param {K} tag
   * @param {string} [className]
   * @param {string | null} [text]
   * @returns {HTMLElementTagNameMap[K]}
   */
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }
  /** @param {string} key */
  function filterParam(key) {
    if (key === "first-party") return { name: "channel", value: "firstParty" };
    if (key.startsWith("s-")) return { name: "section", value: key.slice(2) };
    if (key.startsWith("p-")) return { name: "platform", value: key.slice(2) };
    return { name: "category", value: key };
  }
  /** @param {URL} current */
  function feedLocation(current) {
    const path = current.pathname.slice(new URL(root).pathname.length);
    const filtered = path.match(/^filtered\/(all|selected)\/([^/]+)\//);
    const params = new URLSearchParams();
    for (const name of ["channel", "category", "section", "platform", "tag", "q"]) {
      const value = current.searchParams.get(name)?.trim();
      if (value && (name !== "channel" || value !== "all")) params.set(name, value);
    }
    if (filtered && filtered[2]) {
      const { name, value } = filterParam(filtered[2]);
      params.set(name, value);
    }
    const scope = filtered?.[1] || (!path || current.searchParams.get("scope") === "selected" ? "selected" : "all");
    return { params, scope };
  }
  /** @returns {Array<[string, string]>} */
  function platformFilterOptions() {
    if (injectedPlatforms.length) return injectedPlatforms;
    const meta = document.querySelector('meta[name="snapshot-platforms"]')?.getAttribute("content");
    if (meta) {
      try {
        const parsed = JSON.parse(meta);
        if (Array.isArray(parsed)) {
          /** @type {Array<[string, string]>} */
          const valid = [];
          for (const entry of parsed) {
            if (Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "string") {
              valid.push([entry[0], entry[1]]);
            }
          }
          if (valid.length) return valid;
        }
      } catch { /* Fall back to links rendered in the page. */ }
    }
    /** @type {Array<[string, string]>} */
    const fromDom = [];
    /** @type {Set<string>} */
    const seen = new Set();
    document.querySelectorAll('nav[aria-label="按平台找全部动态"] a[href]').forEach((el) => {
      if (!(el instanceof HTMLAnchorElement)) return;
      const key = feedLocation(new URL(el.href)).params.get("platform") || "";
      const label = el.textContent?.trim() || "";
      if (key && label && !seen.has(key)) {
        seen.add(key);
        fromDom.push([label, key]);
      }
    });
    return fromDom;
  }
  /** @param {URLSearchParams} params @returns {"hardware" | "industry" | "game"} */
  function platformMode(params) {
    if (params.get("section") === "platform" || params.get("category") === "platform-offers") return "hardware";
    if (params.get("section") === "industry" || params.get("category") === "industry") return "industry";
    return "game";
  }
  /** @param {"hardware" | "industry" | "game"} mode @returns {PlatformModeGroup[] | null} */
  function modePlatformGroups(mode) {
    if (injectedPlatformModes?.[mode]?.length) return injectedPlatformModes[mode];
    const metaName = mode === "hardware" ? "snapshot-hardware-platforms" : mode === "industry" ? "snapshot-industry-platforms" : "";
    if (!metaName) return null;
    const meta = document.querySelector(`meta[name="${metaName}"]`)?.getAttribute("content");
    if (meta) {
      try {
        const parsed = JSON.parse(meta);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      } catch { /* Ignore invalid test meta. */ }
    }
    return null;
  }
  /** @param {URLSearchParams} params @returns {Array<[string, string]>} */
  function platformFilterOptionsFor(params) {
    const mode = platformMode(params);
    const groups = modePlatformGroups(mode);
    if (groups) return groups.flatMap((g) => g.all);
    return platformFilterOptions();
  }
  /** @param {string} key @param {"hardware" | "industry" | "game"} mode */
  function isPlatformCompatible(key, mode) {
    const groups = modePlatformGroups(mode);
    if (groups?.length) return groups.some((g) => g.all.some(([, k]) => k === key));
    if (mode === "hardware") return key.startsWith("hw-");
    if (mode === "industry") return key.startsWith("ind-");
    return !key.startsWith("hw-") && !key.startsWith("ind-");
  }
  /**
   * @param {string} scope
   * @param {URLSearchParams} params
   * @param {number} [page]
   */
  function feedHref(scope, params, page) {
    const channel = params.get("channel");
    const platform = params.get("platform") || "";
    const searchOnlyPlatform = platform.startsWith("hw-") || platform.startsWith("ind-");
    if (page !== undefined || params.has("q") || params.has("tag") || params.size > 1 || channel === "news" || channel === "x" || searchOnlyPlatform) {
      const query = new URLSearchParams(params);
      if (scope === "selected") query.set("scope", scope);
      if (page !== undefined && page > 1) query.set("page", String(page));
      return url(`search/?${query}`);
    }
    const slug = params.has("section") ? `s-${params.get("section")}` : params.has("platform") ? `p-${params.get("platform")}`
      : params.get("category") || (channel === "firstParty" ? "first-party" : "");
    return url(slug ? `filtered/${scope}/${encodeURIComponent(slug)}/` : scope === "selected" ? "" : "all/");
  }
  /**
   * @param {string} scope
   * @param {URLSearchParams} params
   * @param {string} key
   */
  function tabHref(scope, params, key) {
    const next = new URLSearchParams(params);
    for (const name of ["section", "category", "channel"]) next.delete(name);
    if (key) {
      const { name, value } = filterParam(key);
      next.set(name, value);
    }
    const activePlatform = next.get("platform");
    if (activePlatform && !isPlatformCompatible(activePlatform, platformMode(next))) next.delete("platform");
    return feedHref(scope, next);
  }
  /**
   * @param {HTMLAnchorElement} link
   * @param {boolean} active
   */
  function activateTab(link, active) {
    if (active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    link.classList.toggle("text-ink", active);
    link.classList.toggle("text-ink-3", !active);
    const indicator = link.querySelector(":scope > span.absolute");
    if (indicator && !active) indicator.remove();
    else if (!indicator && active) link.prepend(node("span", "absolute inset-0 rounded-full bg-surface shadow-[var(--shadow-thumb)] ring-1 ring-line dark:bg-raised"));
  }
  /**
   * @param {SnapshotItem} item
   * @param {Set<string>} available
   */
  function card(item, available) {
    const article = node("article", "snapshot-result-card");
    article.dataset.itemId = item.id;
    const header = node("div", "snapshot-result-meta");
    header.append(node("span", "", item.source || "游戏资讯"));
    if (item.selected) header.append(node("span", "snapshot-badge", "精选"));
    const star = node("button", "snapshot-star", "☆");
    star.type = "button"; star.setAttribute("aria-label", "收藏"); star.setAttribute("aria-pressed", "false");
    header.append(star);
    const title = node("h2", "snapshot-result-title");
    const link = node("a", "", item.title || "查看资讯");
    const local = available.has(item.id);
    const external = safeHttpUrl(item.original);
    link.href = local ? url(`items/${encodeURIComponent(item.id)}/`) : (external || url());
    if (!local && external) { link.target = "_blank"; link.rel = "noopener noreferrer"; }
    title.append(link); article.append(header, title);
    if (item.summary) article.append(node("p", "snapshot-result-summary", item.summary));
    if (item.reason) article.append(node("p", "snapshot-result-reason", `推荐理由：${item.reason}`));
    // Saved records can outlive an export; only accept immutable assets from this snapshot.
    const image = item.image;
    if (image && typeof image.url === "string") {
      try {
        const asset = new URL(image.url);
        const base = new URL(root);
        if (asset.origin === base.origin && asset.pathname.startsWith(`${base.pathname}media/`) && !asset.search && !asset.hash) {
          const picture = node("img");
          picture.src = asset.href;
          picture.alt = typeof image.alt === "string" ? image.alt : "";
          picture.loading = "lazy"; picture.decoding = "async";
          picture.style.width = "100%"; picture.style.aspectRatio = "16 / 9"; picture.style.objectFit = "cover";
          article.append(picture);
        }
      } catch { /* Ignore malformed or obsolete saved images. */ }
    }
    return article;
  }
  async function searchCollection() {
    const page = document.querySelector("[data-feed-page]") || document.querySelector("main > div > div.pb-6");
    const results = page?.querySelector("[data-search-results]");
    const status = page?.querySelector("[data-search-status]");
    const desktopEl = page?.querySelector("#site-search");
    if (!page || !results || !status || !(desktopEl instanceof HTMLInputElement)) return collection("search");
    const desktop = desktopEl;

    const mobileForm = node("form", "snapshot-mobile-search");
    mobileForm.method = "get"; mobileForm.action = url("search/"); mobileForm.setAttribute("role", "search");
    const mobile = node("input", "snapshot-search-input");
    mobile.type = "search"; mobile.name = "q"; mobile.placeholder = "搜索标题、摘要或来源";
    mobile.setAttribute("aria-label", "搜索标题和摘要");
    mobileForm.append(mobile); page.querySelector("header[data-phone-bar]")?.after(mobileForm);

    /** @type {SnapshotItem[]} */
    let entries;
    /** @type {SearchFeed} */
    let feed = { cards: {}, days: {} };
    // Pre-rendered list cards are an optional visual enhancement; search still works from the index alone.
    const feedPromise = fetch(url("search-feed.json"), { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => (data && typeof data === "object"
        ? {
            cards: data.cards && typeof data.cards === "object" ? data.cards : {},
            days: data.days && typeof data.days === "object" ? data.days : {},
          }
        : { cards: {}, days: {} }))
      .catch(() => ({ cards: {}, days: {} }));
    try {
      [entries, feed] = await Promise.all([index(), feedPromise]);
    } catch { status.textContent = "资讯暂时无法加载，请稍后刷新。"; return; }

    const current = new URL(location.href);
    const { params, scope } = feedLocation(current);
    let pageNumber = Math.max(1, Math.min(Number.parseInt(current.searchParams.get("page") || "1", 10) || 1, 50));
    let query = params.get("q") || "";
    const tag = params.get("tag") || "";
    const category = params.get("category") || "";
    const section = params.get("section") || "";
    const platform = params.get("platform") || "";
    const channel = params.get("channel") || "";
    const heading = page.querySelector("h1");
    /** @type {HTMLAnchorElement | null} */
    let clearTag = null;
    if (tag) {
      const notice = node("p", "snapshot-search-status", `当前标签：#${tag} · `);
      clearTag = node("a", "", "取消标签");
      notice.append(clearTag); status.before(notice);
    }
    const nav = page.querySelector('nav[aria-label="筛选"]');
    const filterLinks = [...(nav?.querySelectorAll("a[href]") || [])]
      .filter((el) => el instanceof HTMLAnchorElement)
      .map((link) => {
        const match = new URL(link.href).pathname.match(/\/filtered\/(?:all|selected)\/([^/]+)\//);
        return { link, key: match?.[1] || "" };
      });
    const mode = platformMode(params);
    const platformNav = page.querySelector('nav[aria-label="按平台找全部动态"]');
    if (mode !== "game" && platformNav) {
      const groups = modePlatformGroups(mode);
      if (groups) {
        const chip = "inline-flex min-h-8 items-center rounded-full px-2.5 text-[12.5px] font-medium transition-colors";
        const topRow = node("div", "flex flex-wrap items-center gap-1.5");
        topRow.append(node("span", "mr-1 text-[13px] font-semibold text-ink", mode === "hardware" ? "按硬件：" : "按领域："));
        for (const g of groups) {
          const link = node("a", `${chip} bg-well text-ink-2 hover:text-accent`, g.label);
          link.dataset.platformGroup = g.key;
          link.href = url(`search/?platform=${encodeURIComponent(g.key)}`);
          topRow.append(link);
        }
        const rows = [topRow];
        for (const g of groups) {
          if (!g.children.length) continue;
          const row = node("div", "hidden");
          row.dataset.platformChildren = g.key;
          row.hidden = true;
          row.append(node("span", "mr-0.5 text-[12px] text-ink-4", `${g.label} 细分：`));
          for (const [label, key] of g.children) {
            const link = node("a", `${chip} text-ink-3 hover:bg-well hover:text-ink`, label);
            link.href = url(`search/?platform=${encodeURIComponent(key)}`);
            row.append(link);
          }
          rows.push(row);
        }
        platformNav.replaceChildren(...rows);
      }
    }
    const platformLinks = [...(platformNav?.querySelectorAll("a[href]") || [])]
      .filter((el) => el instanceof HTMLAnchorElement)
      .map((link) => ({ link, key: feedLocation(new URL(link.href)).params.get("platform") || "" }));
    if (platform && platformNav && !platformLinks.some(({ key }) => !key)) {
      const clearLabel = mode === "hardware" ? "全部硬件" : mode === "industry" ? "全部领域" : "全部平台";
      const clear = node("a", "inline-flex min-h-8 items-center rounded-full px-2.5 text-[12px] text-ink-3", clearLabel);
      (platformNav.querySelector("[data-platform-group]")?.parentElement || platformNav).append(clear);
      platformLinks.push({ link: clear, key: "" });
    }
    const selectedPlatformHolder = platformLinks.find(({ key }) => key === platform)?.link.closest("[data-platform-children]");
    const selectedPlatformGroup = selectedPlatformHolder instanceof HTMLElement ? selectedPlatformHolder.dataset.platformChildren : undefined;
    const scopeLinks = [...page.querySelectorAll('nav[aria-label="看精选或全部"] a[href]')]
      .filter((el) => el instanceof HTMLAnchorElement)
      .map((link) => ({ link, key: feedLocation(new URL(link.href)).scope }));
    const pagination = node("nav", "mt-6 flex flex-wrap items-center justify-center gap-3");
    pagination.setAttribute("aria-label", "分页");
    results.after(pagination);
    const updateLinks = () => {
      if (clearTag) {
        const next = new URLSearchParams(params);
        next.delete("tag");
        clearTag.href = feedHref(scope, next);
      }
      for (const { link, key } of filterLinks) {
        link.href = tabHref(scope, params, key);
        activateTab(link, key === (channel === "firstParty" ? "first-party" : section ? `s-${section}` : category));
      }
      for (const { link, key } of scopeLinks) {
        const next = new URLSearchParams(params);
        next.delete("q");
        link.href = feedHref(key, next);
        activateTab(link, key === scope);
      }
    };
    const available = new Set(entries.filter((entry) => entry.available).map((entry) => entry.id));
    /**
     * @param {string} label
     * @param {number} number
     */
    function pageLink(label, number) {
      const link = node("a", "inline-flex h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-5 text-[14px] text-ink-2", label);
      link.href = feedHref(scope, params, number);
      return link;
    }
    const draw = () => {
      desktop.value = mobile.value = query;
      // Set each tab's href and current state before reading the active one for the heading.
      updateLinks();
      for (const { link, key } of platformLinks) {
        const next = new URLSearchParams(params);
        if (key) next.set("platform", key); else next.delete("platform");
        link.href = feedHref(scope, next);
        if (!key) continue;
        const active = key === platform;
        const group = link.dataset.platformGroup;
        const isChild = !!link.closest("[data-platform-children]");
        const highlighted = active || (!!group && group === selectedPlatformGroup);
        if (active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
        link.classList.toggle("bg-accent-soft", !!highlighted);
        link.classList.toggle("text-accent", !!highlighted);
        if (isChild) {
          link.classList.toggle("text-ink-3", !highlighted);
          link.classList.remove("bg-well", "text-ink-2");
        } else {
          link.classList.toggle("bg-well", !highlighted);
          link.classList.toggle("text-ink-2", !highlighted);
        }
      }
      page.querySelectorAll("[data-platform-children]").forEach((row) => {
        if (!(row instanceof HTMLElement)) return;
        const groupKey = row.getAttribute("data-platform-children") || "";
        const open = !!platform && (groupKey === platform || !!row.querySelector('a[aria-current="page"]'));
        row.hidden = !open;
        row.className = open ? "mt-2 flex flex-wrap items-center gap-1.5 border-t border-line-soft pt-2" : "hidden";
      });
      const currentTab = filterLinks.find(({ link, key }) => key && link.getAttribute("aria-current") === "page")?.link;
      const activePlatform = page.querySelector('nav[aria-label="按平台找全部动态"] a[aria-current="page"]')?.textContent?.trim();
      const headingPrefix = mode === "hardware" ? "硬件" : mode === "industry" ? "领域" : "平台";
      if (heading) heading.textContent = query.trim() ? `搜索“${query.trim()}”` : tag ? `#${tag}` : currentTab?.textContent?.trim() || (activePlatform ? `${headingPrefix}：${activePlatform}` : "搜索");
      const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      const hasFilters = words.length || tag || category || channel || section || platform;
      const matched = hasFilters ? entries.filter((item) => {
        if (scope === "selected" && !item.selected) return false;
        if (category && item.category !== category) return false;
        if (section && item.section !== section) return false;
        if (platform && !(item.platforms || []).includes(platform)) return false;
        if (channel && (channel === "firstParty" ? !item.firstParty : item.channel !== channel)) return false;
        if (tag && !(item.tags || []).includes(tag)) return false;
        const text = [item.title, item.summary, item.source, item.reason, ...(item.tags || [])].filter(Boolean).join(" ").toLocaleLowerCase();
        return words.every((word) => text.includes(word));
      }) : [];
      const pageSize = 40;
      const lastPage = Math.max(1, Math.ceil(matched.length / pageSize));
      const displayedPage = Math.min(pageNumber, lastPage);
      const visible = matched.slice((displayedPage - 1) * pageSize, displayedPage * pageSize);
      /** @type {Map<string, SnapshotItem[]>} */
      const days = new Map();
      for (const item of visible) {
        const day = item.day || "";
        const list = days.get(day);
        if (list) list.push(item);
        else days.set(day, [item]);
      }
      results.replaceChildren();
      for (const [day, items] of days) {
        const daySection = node("section");
        daySection.setAttribute("aria-label", day);
        const dayHeader = feed.days[day];
        if (dayHeader) {
          // Fragments come from the site's own escaped, sanitized static reader pages.
          const template = document.createElement("template"); template.innerHTML = dayHeader;
          daySection.append(template.content.cloneNode(true));
          daySection.querySelectorAll(".num").forEach((count) => { count.textContent = String(items.length); });
        }
        const list = node("ol", "lg:pt-1");
        for (const item of items) {
          const cardHtml = feed.cards[item.id]?.html;
          if (cardHtml) {
            const template = document.createElement("template"); template.innerHTML = cardHtml;
            list.append(template.content.cloneNode(true));
          } else {
            const row = node("li"); row.append(card(item, available)); list.append(row);
          }
        }
        daySection.append(list); results.append(daySection);
      }
      status.textContent = hasFilters ? (matched.length ? `找到 ${matched.length} 条 · 已收录资讯` : "没有找到相关资讯，试试其他筛选或关键词。") : "输入关键词开始搜索。";
      pagination.replaceChildren();
      if (lastPage > 1) {
        if (displayedPage > 1) pagination.append(pageLink("上一页", displayedPage - 1));
        pagination.append(node("span", "num px-1 text-[13px] text-ink-4", `${displayedPage} / ${lastPage}`));
        if (displayedPage < lastPage) pagination.append(pageLink("下一页", displayedPage + 1));
      }
      syncStars();
    };
    for (const input of [desktop, mobile]) input.addEventListener("input", () => {
      query = input.value;
      const next = new URL(location.href);
      if (query.trim()) params.set("q", query.trim()); else params.delete("q");
      if (query.trim()) next.searchParams.set("q", query.trim()); else next.searchParams.delete("q");
      next.searchParams.delete("page");
      pageNumber = 1;
      history.replaceState(null, "", next);
      draw();
    });
    for (const form of [desktop.form, mobileForm]) form?.addEventListener("submit", (event) => event.preventDefault());
    draw();
  }
  let collectionRender = 0;
  /** @param {string} view */
  async function collection(view) {
    const main = document.querySelector("#main");
    if (!main) return;
    const token = ++collectionRender;
    const phoneBar = main.querySelector("header[data-phone-bar]");
    let content = main.querySelector("[data-snapshot-collection]");
    if (phoneBar && phoneBar.parentElement) {
      const container = phoneBar.parentElement;
      if (!content) {
        for (const child of [...container.children]) {
          if (child !== phoneBar) child.remove();
        }
        const created = node("div", "snapshot-page");
        created.dataset.snapshotCollection = "";
        container.append(created);
        content = created;
      } else {
        content.replaceChildren();
      }
    } else {
      main.replaceChildren();
      const created = node("div", "snapshot-page");
      created.dataset.snapshotCollection = "";
      main.append(created);
      content = created;
    }
    const heading = node("h1", "snapshot-title", view === "search" ? "搜索" : "收藏");
    const description = node("p", "snapshot-caption", view === "search" ? "搜索已收录的游戏资讯" : "收藏保存在当前浏览器中");
    content.append(heading, description);
    /** @type {HTMLInputElement | null} */
    let input = null;
    if (view === "search") {
      const form = node("form", "snapshot-search-form");
      form.method = "get"; form.action = url("search/"); form.setAttribute("role", "search");
      input = node("input", "snapshot-search-input");
      input.type = "search"; input.name = "q"; input.placeholder = "搜索标题、摘要或来源"; input.setAttribute("aria-label", "搜索标题和摘要");
      input.value = new URL(location.href).searchParams.get("q") || "";
      form.append(input); content.append(form);
    }
    const status = node("p", "snapshot-caption snapshot-status", "正在加载…");
    const list = node("div", "snapshot-results");
    content.append(status, list);
    /** @param {SnapshotItem[]} entries */
    const draw = (entries) => {
      const available = new Set(entries.filter((entry) => entry.available).map((entry) => entry.id));
      /** @type {SnapshotItem[]} */
      let displayed;
      if (view === "starred") {
        const current = new Map(entries.map((entry) => [entry.id, entry]));
        displayed = Object.values(saved()).reverse().map((item) => ({ ...item, image: current.get(item.id)?.image ?? null }));
      } else {
        const rawQuery = input?.value ?? "";
        const words = rawQuery.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        displayed = words.length ? entries.filter((entry) => {
          const text = [entry.title, entry.summary, entry.source, entry.reason].filter(Boolean).join(" ").toLocaleLowerCase();
          return words.every((word) => text.includes(word));
        }) : [];
      }
      list.replaceChildren(...displayed.map((item) => card(item, available)));
      status.textContent = view === "starred"
        ? (displayed.length ? `${displayed.length} 条收藏` : "还没有收藏，点击新闻旁边的书签即可保存。")
        : (input?.value.trim() ? (displayed.length ? `找到 ${displayed.length} 条相关资讯` : "没有找到相关资讯，试试其他关键词。") : "输入关键词开始搜索。");
      syncStars();
    };
    if (view === "starred") {
      // Show local bookmarks immediately, then enrich availability and snapshot images once the index arrives.
      draw([]);
      index().then((entries) => {
        if (token === collectionRender) draw(entries);
      }).catch(() => { /* Keep locally saved bookmarks usable when the index cannot be loaded. */ });
      return;
    }
    /** @type {SnapshotItem[]} */
    let entries = [];
    try { entries = await index(); } catch { if (token === collectionRender) status.textContent = "资讯暂时无法加载，请稍后刷新。"; return; }
    if (token !== collectionRender) return;
    if (input) input.addEventListener("input", () => draw(entries));
    draw(entries);
  }
  /** @param {HTMLElement} container @returns {HTMLElement[]} */
  function focusableIn(container) {
    /** @type {HTMLElement[]} */
    const result = [];
    for (const el of container.querySelectorAll('a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]')) {
      if (el instanceof HTMLElement && el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[inert]") && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden") {
        result.push(el);
      }
    }
    return result;
  }
  /** @type {((restoreFocus?: boolean) => void) | null} */
  let closeActiveModal = null;
  let modalSeq = 0;
  /**
   * @param {"search" | "filter" | "participants" | "outline" | "share" | "heat"} kind
   * @param {string} [detail]
   * @param {HTMLElement | null} [trigger]
   */
  function modal(kind, detail = "", trigger = null) {
    if (closeActiveModal) closeActiveModal(true);
    const opener = trigger instanceof HTMLElement ? trigger : (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const overlay = node("div", "snapshot-modal");
    const panel = node("div", "snapshot-modal-panel");
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.tabIndex = -1;
    const title = node("h2", "snapshot-modal-title", kind === "search" ? "搜索资讯" : kind === "filter" ? "筛选" : kind === "participants" ? "参与报道的来源" : kind === "outline" ? detail : kind === "share" ? "分享链接" : "热度怎么算");
    title.id = `snapshot-modal-title-${++modalSeq}`;
    panel.setAttribute("aria-labelledby", title.id);
    const close = node("button", "snapshot-modal-close", "关闭"); close.type = "button";
    const top = node("div", "snapshot-modal-top"); top.append(title, close); panel.append(top);
    const prevOverflow = document.documentElement.style.overflow;
    /** @param {KeyboardEvent} event */
    const onModalKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      } else if (event.key === "Tab") {
        const focusable = focusableIn(panel);
        event.preventDefault();
        if (!focusable.length) {
          panel.focus({ preventScroll: true });
          return;
        }
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const at = active ? focusable.indexOf(active) : -1;
        const next = event.shiftKey ? (at <= 0 ? focusable.length - 1 : at - 1) : (at + 1) % focusable.length;
        focusable[next]?.focus();
      }
    };
    /** @param {FocusEvent} event */
    const onFocusIn = (event) => {
      if (!overlay.isConnected) return;
      if (event.target instanceof Node && !panel.contains(event.target)) {
        const focusable = focusableIn(panel);
        (focusable[0] ?? panel).focus({ preventScroll: true });
      }
    };
    /** @param {boolean} [restoreFocus] */
    const closeModal = (restoreFocus = true) => {
      if (!overlay.isConnected) return;
      document.removeEventListener("keydown", onModalKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      document.documentElement.style.overflow = prevOverflow;
      overlay.remove();
      if (closeActiveModal === closeModal) closeActiveModal = null;
      if (restoreFocus && opener?.isConnected) opener.focus({ preventScroll: true });
    };
    closeActiveModal = closeModal;
    /** @type {HTMLInputElement | null} */
    let initialFocus = null;
    if (kind === "search") {
      const form = node("form", "snapshot-search-form"); form.method = "get"; form.action = url("search/");
      const { params, scope } = feedLocation(new URL(location.href));
      if (scope === "selected" && document.body.dataset.snapshotView === "search") params.set("scope", scope);
      for (const [name, value] of params) {
        if (name === "q") continue;
        const hidden = node("input"); hidden.type = "hidden"; hidden.name = name; hidden.value = value; form.append(hidden);
      }
      const input = node("input", "snapshot-search-input"); input.type = "search"; input.name = "q"; input.placeholder = "搜索标题、摘要或来源"; input.setAttribute("aria-label", "搜索标题和摘要");
      const submit = node("button", "snapshot-submit", "搜索"); submit.type = "submit";
      form.append(input, submit); panel.append(form); initialFocus = input;
    } else if (kind === "share") {
      panel.append(node("p", "snapshot-caption", "复制下面的链接即可分享："));
      const input = node("input", "snapshot-search-input");
      input.type = "text"; input.readOnly = true; input.value = location.href; input.setAttribute("aria-label", "页面链接");
      input.addEventListener("focus", () => input.select());
      panel.append(input); initialFocus = input;
    } else if (kind === "outline") {
      overlay.classList.add("snapshot-outline-sheet");
      const list = node("ol", "snapshot-outline-list");
      const reportStart = document.querySelector("main #report-start");
      const headings = reportStart ? [reportStart, ...document.querySelectorAll('main section[id^="s-"]')] : [...document.querySelectorAll("main h2[id], main h3[id]")];
      for (const element of headings) {
        const id = element.id;
        const text = element === reportStart ? "头版" : (element.matches("section") ? element.querySelector("h2, h3")?.textContent : element.textContent)?.trim();
        if (!id || !text) continue;
        const row = node("li");
        const link = node("a", "snapshot-outline-link", text);
        link.href = `#${encodeURIComponent(id)}`;
        link.addEventListener("click", () => closeModal(false));
        row.append(link); list.append(row);
      }
      if (list.children.length) panel.append(list); else panel.append(node("p", "snapshot-caption", "暂无目录。"));
    } else if (kind === "filter") {
      const group = node("div", "snapshot-filter-list");
      const { params, scope } = feedLocation(new URL(location.href));
      const activeFilter = params.get("channel") === "firstParty" ? "first-party" : params.get("section") ? `s-${params.get("section")}` : params.get("category") || "";
      const activePlatform = params.get("platform") || "";
      /** @type {Array<[string, string]>} */
      const sectionFilters = [
        ["不限", ""],
        ["新作发售", "s-releases"], ["版本更新", "s-updates"], ["优惠与订阅", "s-offers"], ["游戏硬件", "s-platform"],
        ["行业与赛事", "s-industry"], ["评测与深度", "s-reviews"],
        ["官方公告", "first-party"],
      ];
      for (const [label, key] of sectionFilters) {
        const on = key === activeFilter;
        const link = node("a", `snapshot-filter-link${on ? " bg-accent-soft font-semibold text-accent" : ""}`, label);
        link.href = tabHref(scope, params, key);
        if (on) link.setAttribute("aria-current", "true");
        group.append(link);
      }
      panel.append(group);
      const mode = platformMode(params);
      const sheetHeading = mode === "hardware" ? "按硬件" : mode === "industry" ? "按领域" : "按平台";
      const clearLabel = mode === "hardware" ? "全部硬件" : mode === "industry" ? "全部领域" : "全部平台";
      panel.append(node("p", "snapshot-filter-heading", sheetHeading));
      const platforms = node("div", "snapshot-filter-platforms");
      if (activePlatform) {
        const clearParams = new URLSearchParams(params);
        clearParams.delete("platform");
        const clear = node("a", "inline-flex min-h-9 items-center rounded-full bg-well px-3 text-[13px] font-medium text-ink-3", clearLabel);
        clear.href = feedHref(scope, clearParams);
        platforms.append(clear);
      }
      for (const [label, key] of platformFilterOptionsFor(params)) {
        const on = key === activePlatform;
        const next = new URLSearchParams(params);
        next.set("platform", key);
        const link = node("a", `inline-flex min-h-9 items-center rounded-full px-3 text-[13px] font-medium ${on ? "bg-accent-soft text-accent" : "bg-well text-ink-2"}`, label);
        link.href = feedHref("all", next);
        if (on) link.setAttribute("aria-current", "page");
        platforms.append(link);
      }
      panel.append(platforms);
    } else panel.append(node("p", "snapshot-caption", kind === "participants" ? (detail || "暂无来源名单") : "热度按近期不同来源对同一事件的报道计算，较新的报道权重更高。"));
    close.addEventListener("click", () => closeModal());
    overlay.addEventListener("click", (event) => { if (event.target === overlay) closeModal(); });
    document.documentElement.style.overflow = "hidden";
    overlay.append(panel); document.body.append(overlay);
    document.addEventListener("keydown", onModalKeyDown);
    document.addEventListener("focusin", onFocusIn);
    if (initialFocus) {
      initialFocus.focus({ preventScroll: true });
      if (kind === "share") initialFocus.select();
    } else {
      panel.focus({ preventScroll: true });
    }
  }
  /** @type {Map<string, Promise<GroupReportsData>>} */
  const groupCache = new Map();
  /** @param {HTMLButtonElement} button */
  async function toggleGroup(button) {
    const groupId = button.dataset.snapshotGroup;
    const parent = button.parentElement;
    const article = button.closest("article[data-item-id]");
    if (!groupId || !parent || !(article instanceof HTMLElement)) return;
    const existing = parent.querySelector(":scope > [data-snapshot-group-panel]");
    if (existing instanceof HTMLElement) {
      existing.hidden = !existing.hidden;
      button.setAttribute("aria-expanded", String(!existing.hidden));
      return;
    }
    const panel = node("div", "snapshot-group-panel anim-collapse-in");
    panel.dataset.snapshotGroupPanel = "";
    panel.append(node("p", "snapshot-caption", "正在加载…"));
    parent.append(panel); button.setAttribute("aria-expanded", "true");
    try {
      let request = groupCache.get(groupId);
      if (!request) {
        request = fetch(url(`groups/${encodeURIComponent(groupId)}.json`), { credentials: "omit" }).then((r) => {
          if (!r.ok) throw new Error("Group unavailable");
          return /** @type {Promise<GroupReportsData>} */ (r.json());
        });
        groupCache.set(groupId, request);
      }
      const data = await request;
      const others = data.reports.filter((report) => report.id !== article.dataset.itemId);
      panel.replaceChildren();
      if (!others.length) panel.append(node("p", "snapshot-caption", "暂无其他报道。"));
      for (const report of others) {
        const row = node("div", "snapshot-group-row"); row.dataset.itemId = report.id;
        const source = node("span", "snapshot-group-source", report.source);
        const title = node("a", "snapshot-group-title", report.title);
        const external = safeHttpUrl(report.original);
        if (report.available) title.href = url(`items/${encodeURIComponent(report.id)}/`);
        else if (external) { title.href = external; title.target = "_blank"; title.rel = "noopener noreferrer"; }
        row.append(source, title); panel.append(row);
      }
    } catch {
      groupCache.delete(groupId);
      panel.remove(); button.setAttribute("aria-expanded", "false");
    }
  }
  let unread = false;
  function syncUnread() {
    const seen = readItems();
    document.querySelectorAll("article[data-item-id]").forEach((article) => {
      if (!(article instanceof HTMLElement)) return;
      const row = article.closest("li") || article;
      if (!(row instanceof HTMLElement)) return;
      /** @type {string[]} */
      let members = [];
      try {
        const parsed = JSON.parse(row.dataset.snapshotMemberIds || "[]");
        if (Array.isArray(parsed)) members = parsed;
      } catch { /* A plain report has no group. */ }
      const id = article.dataset.itemId || "";
      row.hidden = unread && seen.has(id) && !members.some((memberId) => !seen.has(memberId));
    });
  }
  function setupTimeline() {
    const loaderEl = document.querySelector("[data-snapshot-feed]");
    if (!(loaderEl instanceof HTMLElement)) return;
    const loader = loaderEl;
    const buttonEl = loader.querySelector("[data-snapshot-more]");
    const statusEl = loader.querySelector('[role="status"]');
    /** @type {unknown} */
    let parsedChunks;
    try { parsedChunks = JSON.parse(loader.dataset.snapshotChunks || "null"); } catch { return; }
    if (!(buttonEl instanceof HTMLButtonElement) || !statusEl || !Array.isArray(parsedChunks)) return;
    const button = buttonEl;
    const status = statusEl;
    const chunks = parsedChunks.filter((chunk) => typeof chunk === "string");
    let next = 0;
    let loading = false;
    /** @type {IntersectionObserver | undefined} */
    let observer;
    async function more() {
      if (loading || next >= chunks.length) return;
      const targetChunk = chunks[next];
      if (!targetChunk) return;
      loading = true; button.disabled = true; status.textContent = "正在加载…";
      try {
        const response = await fetch(url(targetChunk), { credentials: "omit" });
        if (!response.ok) throw new Error("Feed chunk unavailable");
        const fragments = await response.json();
        if (!Array.isArray(fragments)) throw new Error("Invalid feed chunk");
        const parent = loader.parentElement;
        if (!parent) return;
        for (const html of fragments) {
          if (typeof html !== "string") continue;
          const template = document.createElement("template"); template.innerHTML = html;
          const section = template.content.querySelector("section[aria-label]");
          const day = section?.getAttribute("aria-label");
          if (!section || !day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
          const existing = [...parent.querySelectorAll("section[aria-label]")].find((el) => el.getAttribute("aria-label") === day);
          if (existing) {
            const list = existing.querySelector("ol");
            const added = section.querySelector("ol");
            if (list && added) list.append(...added.children);
          } else loader.before(section);
        }
        next++; status.textContent = "";
        syncStars(); syncUnread();
        if (next >= chunks.length) { observer?.disconnect(); loader.remove(); }
      } catch {
        observer?.disconnect(); status.textContent = "加载失败，请重试。";
      } finally { loading = false; button.disabled = false; }
    }
    button.addEventListener("click", () => { void more(); });
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) void more(); }, { rootMargin: "600px 0px" });
      observer.observe(loader);
    }
  }
  function setupChangelog() {
    if (!document.body.hasAttribute("data-snapshot-changelog")) return;
    const buttons = [...document.querySelectorAll("[data-changelog-filter]")].filter((el) => el instanceof HTMLButtonElement);
    const rows = [...document.querySelectorAll("[data-changelog-kind]")].filter((el) => el instanceof HTMLElement);
    if (!buttons.length || !rows.length) return;
    const sections = [...new Set(rows.map((row) => row.closest("section[id^='d-']")).filter((el) => el instanceof HTMLElement))];
    const notice = node("p", "snapshot-caption snapshot-changelog-empty", "这个类型暂时没有更新。");
    notice.hidden = true; sections.at(-1)?.after(notice);
    for (const button of buttons) button.addEventListener("click", () => {
      const kind = button.dataset.changelogFilter || "全部";
      buttons.forEach((other) => {
        const active = other === button;
        other.setAttribute("aria-pressed", String(active));
        other.classList.toggle("bg-well", active); other.classList.toggle("font-medium", active);
        other.classList.toggle("text-ink", active); other.classList.toggle("text-ink-2", !active);
      });
      rows.forEach((row) => { row.hidden = kind !== "全部" && row.dataset.changelogKind !== kind; });
      sections.forEach((section) => {
        section.hidden = ![...section.querySelectorAll("[data-changelog-kind]")].some((row) => row instanceof HTMLElement && !row.hidden);
      });
      notice.hidden = sections.some((section) => !section.hidden);
      document.querySelectorAll('nav[aria-label="按月份"] a').forEach((link) => {
        if (!(link instanceof HTMLAnchorElement)) return;
        const month = link.hash.slice(3, 10);
        const matches = rows.filter((row) => !row.hidden && row.closest("section")?.id.slice(2, 9) === month);
        link.hidden = !matches.length;
        const count = link.querySelector(".num"); if (count) count.textContent = `${matches.length} 条`;
        const first = matches[0]?.closest("section"); if (first) link.hash = first.id;
      });
    });
  }
  /** @param {HTMLElement} button */
  function chooseTab(button) {
    const group = button.closest('[role="tablist"]');
    if (!group) return;
    const tabs = [...group.querySelectorAll('[role="tab"]')].filter((el) => el instanceof HTMLElement);
    const thumb = tabs.map((tab) => tab.querySelector(":scope > span.absolute")).find(Boolean);
    for (const tab of tabs) {
      const active = tab === button;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      tab.classList.toggle("text-ink", active); tab.classList.toggle("text-ink-3", !active);
    }
    if (thumb) button.prepend(thumb);
  }
  function setupTablists() {
    document.querySelectorAll('[role="tablist"]').forEach((group) => {
      const tabs = [...group.querySelectorAll('[role="tab"]')].filter((el) => el instanceof HTMLElement);
      if (!tabs.length) return;
      const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true"));
      tabs.forEach((tab, index) => { tab.tabIndex = index === activeIndex ? 0 : -1; });
      group.addEventListener("keydown", (event) => {
        if (!(event instanceof KeyboardEvent)) return;
        const current = event.target instanceof HTMLElement ? event.target.closest('[role="tab"]') : null;
        if (!(current instanceof HTMLElement)) return;
        const index = tabs.indexOf(current);
        if (index < 0) return;
        let next = -1;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        if (next < 0) return;
        event.preventDefault();
        const targetTab = tabs[next];
        if (!targetTab) return;
        targetTab.focus();
        targetTab.click();
      });
    });
  }
  function setupStory() {
    const storyRoot = document.querySelector("#event-reports");
    const tabs = [...document.querySelectorAll("[data-story-filter]")].filter((el) => el instanceof HTMLButtonElement);
    if (!storyRoot || !tabs.length) return;
    const rows = [...storyRoot.querySelectorAll("[data-story-report]")].filter((el) => el instanceof HTMLElement);
    const days = [...storyRoot.querySelectorAll("[data-story-day]")].filter((el) => el instanceof HTMLElement);
    const afterDays = days.at(-1)?.nextSibling || null;
    const dayParent = days[0]?.parentElement;
    const notice = node("p", "py-10 text-center text-[13px] text-ink-4", "这个筛选下没有报道。");
    notice.hidden = true;
    if (dayParent) dayParent.insertBefore(notice, afterDays);
    else storyRoot.lastElementChild?.append(notice);
    let filter = "all";
    let order = "desc";
    const selects = [...document.querySelectorAll('select[aria-label="报道时间线排序"], select[aria-label="事件进展排序"]')].filter((el) => el instanceof HTMLSelectElement);
    function draw() {
      rows.forEach((row) => { row.hidden = filter === "official" ? row.dataset.storyOfficial !== "true" : filter === "selected" ? row.dataset.storySelected !== "true" : false; });
      for (const day of days) {
        const list = day.querySelector("ol");
        if (list) {
          [...list.querySelectorAll(":scope > [data-story-report]")]
            .filter((el) => el instanceof HTMLElement)
            .sort((a, b) => (order === "desc" ? -1 : 1) * (Date.parse(a.dataset.storyAt || "") - Date.parse(b.dataset.storyAt || "")))
            .forEach((row) => list.append(row));
        }
        day.hidden = ![...day.querySelectorAll("[data-story-report]")].some((row) => row instanceof HTMLElement && !row.hidden);
      }
      if (dayParent) {
        [...days]
          .sort((a, b) => (order === "desc" ? -1 : 1) * (a.dataset.storyDay || "").localeCompare(b.dataset.storyDay || ""))
          .forEach((day) => dayParent.insertBefore(day, notice));
      }
      notice.hidden = rows.some((row) => !row.hidden);
      const developments = [...document.querySelectorAll("[data-story-development-at]")].filter((el) => el instanceof HTMLElement);
      if (developments.length) {
        developments
          .sort((a, b) => (order === "desc" ? -1 : 1) * (Date.parse(a.dataset.storyDevelopmentAt || "") - Date.parse(b.dataset.storyDevelopmentAt || "")))
          .forEach((row) => row.parentElement?.append(row));
      }
      selects.forEach((select) => { select.value = order; });
    }
    for (const button of tabs) button.addEventListener("click", () => { filter = button.dataset.storyFilter || "all"; chooseTab(button); draw(); });
    for (const select of selects) select.addEventListener("change", () => { order = select.value === "asc" ? "asc" : "desc"; draw(); });
    document.querySelector("[data-story-show-official]")?.addEventListener("click", () => {
      tabs.find((button) => button.dataset.storyFilter === "official")?.click();
      storyRoot.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    });
  }
  function setupBackToTop() {
    const button = document.querySelector('button[aria-label="回到顶部"]');
    if (!button) return;
    const update = () => {
      const shown = window.scrollY > window.innerHeight * 1.2;
      button.classList.toggle("opacity-100", shown);
      button.classList.toggle("translate-y-0", shown);
      button.classList.toggle("pointer-events-none", !shown);
      button.classList.toggle("translate-y-2", !shown);
      button.classList.toggle("opacity-0", !shown);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
  }
  /** @param {string} message */
  function toast(message) {
    document.querySelector(".snapshot-toast")?.remove();
    const status = node("div", "snapshot-toast", message);
    status.setAttribute("role", "status"); document.body.append(status);
    setTimeout(() => status.remove(), 2500);
  }
  /** @param {HTMLElement} trigger */
  async function share(trigger) {
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url: location.href }); return; }
      catch (error) { if (error instanceof Error && error.name === "AbortError") return; }
    }
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(location.href); toast("链接已复制");
    } catch { modal("share", "", trigger); }
  }
  document.addEventListener("click", async (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const link = target.closest("a[href]");
    if (link instanceof HTMLAnchorElement) {
      const article = link.closest("[data-item-id]");
      if (article instanceof HTMLElement && link.href.includes("/items/")) {
        const id = article.dataset.itemId;
        if (id) {
          const seen = readItems(); seen.delete(id); seen.add(id);
          const list = [...seen];
          write(readKey, list.length > MAX_READ ? list.slice(-MAX_READ) : list);
        }
      }
    }
    const button = target.closest("button");
    if (!(button instanceof HTMLButtonElement)) return;
    if (button.dataset.snapshotGroup) { event.preventDefault(); event.stopPropagation(); await toggleGroup(button); return; }
    if (button.hasAttribute("data-snapshot-back")) {
      /** @type {URL | null} */
      let previous = null;
      try { previous = document.referrer ? new URL(document.referrer) : null; } catch { previous = null; }
      const siteRoot = new URL(root);
      if (previous && previous.origin === siteRoot.origin && previous.pathname.startsWith(siteRoot.pathname)) history.back();
      else location.href = url(button.dataset.snapshotBack || "");
      return;
    }
    if (button.dataset.storyNav) {
      const scrollTarget = document.getElementById(button.dataset.storyNav);
      if (scrollTarget) { chooseTab(button); scrollTarget.scrollIntoView({ behavior: scrollBehavior(), block: "start" }); }
      return;
    }
    const radioMode = button.getAttribute("role") === "radio" ? modes[button.title] : undefined;
    if (radioMode) { theme(radioMode); return; }
    const label = button.getAttribute("aria-label") || button.title || (button.textContent ?? "").trim();
    if (label === "收藏" || label === "取消收藏") {
      event.preventDefault(); event.stopPropagation();
      const id = itemId(button); if (!id) return;
      const current = saved();
      if (current[id]) delete current[id];
      else {
        /** @type {SnapshotItem | undefined} */
        let item;
        try { item = (await index()).find((entry) => entry.id === id); } catch { /* Fall back to the visible card. */ }
        const article = button.closest("article");
        item ||= { id, title: article?.querySelector("h2, h3")?.textContent?.trim() || document.querySelector("h1")?.textContent?.trim() || "游戏资讯", summary: article?.querySelector("p")?.textContent?.trim() || "", source: "游戏资讯" };
        delete current[id];
        current[id] = item;
      }
      writeSaved(current); syncStars();
      if (document.body.dataset.snapshotView === "starred") void collection("starred");
      return;
    }
    if (label === "搜索" && button.type !== "submit") { modal("search", "", button); return; }
    if (label === "本期目录" || label === "目录") { modal("outline", label, button); return; }
    if (label === "筛选" || label === "筛选（已选）") { modal("filter", "", button); return; }
    if (label === "怎么算") { modal("heat", "", button); return; }
    if (/位参与者，查看名单/.test(label)) { event.preventDefault(); event.stopPropagation(); modal("participants", button.title, button); return; }
    if (label === "回到顶部") { window.scrollTo({ top: 0, behavior: scrollBehavior() }); return; }
    if (label === "返回") { if (sameOriginReferrer()) history.back(); else location.href = root; return; }
    if (label === "我的") { location.href = url("more/"); return; }
    if (label === "分享") { await share(button); return; }
    if ((button.textContent ?? "").includes("只看未读")) {
      unread = !unread; document.querySelectorAll("button").forEach((candidate) => {
        if (!(candidate.textContent ?? "").includes("只看未读")) return;
        candidate.setAttribute("aria-pressed", String(unread));
        for (const name of ["border-accent/35", "bg-accent-soft", "text-accent"]) candidate.classList.toggle(name, unread);
        for (const name of ["border-line-strong", "bg-surface", "text-ink-2", "hover:border-ink-4", "hover:text-ink"]) candidate.classList.toggle(name, !unread);
        const mark = candidate.querySelector(':scope > span[aria-hidden="true"]');
        if (mark instanceof HTMLElement) {
          for (const name of ["border-accent", "bg-accent", "text-accent-contrast"]) mark.classList.toggle(name, unread);
          mark.classList.toggle("border-line-strong", !unread);
          mark.textContent = unread ? "✓" : ""; mark.style.fontSize = "11px"; mark.style.fontWeight = "700";
        }
      }); syncUnread(); return;
    }
    const section = button.closest("section[aria-label]");
    const dayLabel = section?.getAttribute("aria-label") || "";
    if (section && section.firstElementChild?.contains(button) && button.hasAttribute("aria-expanded") && /^\d{4}-\d{2}-\d{2}$/.test(dayLabel)) {
      const open = button.getAttribute("aria-expanded") !== "true";
      section.firstElementChild.querySelectorAll("button[aria-expanded]").forEach((b) => b.setAttribute("aria-expanded", String(open)));
      [...section.children].slice(1).forEach((child) => { if (child instanceof HTMLElement) child.hidden = !open; });
    }
  });
  document.addEventListener("keydown", (event) => {
    if (closeActiveModal) return;
    if (event.key === "/" && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || "")) {
      event.preventDefault();
      const field = document.querySelector("#site-search");
      if (field instanceof HTMLInputElement && field.offsetParent) field.focus();
      else modal("search");
    }
  });
  syncStars();
  setupTimeline();
  setupChangelog();
  setupStory();
  setupTablists();
  setupBackToTop();
  if (document.body.dataset.snapshotView === "search") void searchCollection();
  else if (document.body.dataset.snapshotView) void collection(document.body.dataset.snapshotView);
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      const scope = new URL(root).pathname;
      navigator.serviceWorker.register(url("sw.js"), { scope }).catch(() => {});
    }, { once: true });
  }
})();
