// @ts-check
// Small browser-only interactions for the static copies of the original reader pages.
// The storage keys below are where readers of a published snapshot keep their stars and marks: they
// stay as they are, whatever the site is called, so an existing reader's data remains readable.

/**
 * @typedef {"en" | "zh"} SiteLang
 * @typedef {{ url?: string; alt?: string }} SnapshotImage
 * @typedef {{
 *   id: string;
 *   title?: string;
 *   titleEn?: string | null;
 *   summary?: string;
 *   summaryEn?: string | null;
 *   reason?: string | null;
 *   reasonEn?: string | null;
 *   sourceLanguage?: "zh" | "en" | "other";
 *   source?: string;
 *   category?: string;
 *   tags?: string[];
 *   tagsEn?: string[];
 *   channel?: string;
 *   firstParty?: boolean;
 *   firstPartyOnly?: boolean;
 *   selected?: boolean;
 *   day?: string;
 *   original?: string | null;
 *   available?: boolean;
 *   image?: SnapshotImage | null;
 * }} SnapshotItem
 * @typedef {{ id: string; source: string; category?: string | null; channel?: string; firstParty?: boolean; tags?: string[] }} GroupReportMeta
 * @typedef {{ cards: Record<string, { html?: string; htmlZh?: string }>; days: Record<string, string | { en: string; zh?: string }>; groups?: Record<string, GroupReportMeta[]> }} SearchFeed
 * @typedef {{ id: string; title: string; titleEn?: string | null; sourceLanguage?: "zh" | "en" | "other" | null; source: string; original?: string | null; available?: boolean; category?: string | null; channel?: string; firstParty?: boolean; tags?: string[] }} GroupReport
 * @typedef {{ reports: GroupReport[] }} GroupReportsData
 */

(() => {
  // Keep in sync with SITE_ROOT_META in site-root.ts (the pages-publish test checks both).
  const rootMeta = document.querySelector('meta[name="snapshot-site-root"]');
  const root = rootMeta instanceof HTMLMetaElement ? rootMeta.content : "";
  if (!root) return;
  const url = (part = "") => new URL(part, root).href;
  const rootUrl = new URL(root);
  const rootOrigin = rootUrl.origin;
  const rootPathname = rootUrl.pathname;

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

  const savedKey = "gamesnews.saved.v1";
  const readKey = "gamesnews.read.v1";
  const langKey = "gamesnews-lang";
  const MAX_READ = 5000;
  const MAX_SAVED = 500;

  /** @returns {SiteLang} */
  const getLang = () => {
    const fixed = document.documentElement.dataset.snapshotLocale;
    if (fixed === "zh" || fixed === "en") return fixed;
    const query = new URLSearchParams(location.search).get("lang");
    if (query === "zh" || query === "en") return query;
    if (document.documentElement.dataset.lang === "zh") return "zh";
    if (document.documentElement.dataset.lang === "en") return "en";
    try {
      if (localStorage.getItem(langKey) === "zh") return "zh";
    } catch { /* Default to English. */ }
    return "en";
  };

  /** @param {string} [part] */
  const readerUrl = (part = "") => {
    const target = new URL(part, root);
    if (getLang() === "zh") target.searchParams.set("lang", "zh");
    return target.href;
  };

  /**
   * @template T
   * @param {T} en
   * @param {T} zh
   * @returns {T}
   */
  const L = (en, zh) => (getLang() === "zh" ? zh : en);

  /** @type {Record<string, "dark" | "system" | "light">} */
  const modes = {
    dark: "dark",
    system: "system",
    light: "light",
    Dark: "dark",
    Auto: "system",
    Light: "light",
    "深色": "dark",
    "跟随系统": "system",
    "浅色": "light",
  };

  /** @type {Record<string, [string, string]>} */
  const themeChoiceLabels = {
    dark: ["Dark", "深色"],
    system: ["Auto", "跟随系统"],
    light: ["Light", "浅色"],
  };

  /** @type {Record<string, string>} */
  const navLabelsEn = {
    "": "Featured",
    "all/": "All News",
    "hot/": "Hot",
    "daily/": "Daily",
    "rankings/": "Rankings",
    "picks/": "Game Picks",
    "freebies/": "Freebies",
    "topics/": "Topics",
    "starred/": "Saved",
    "more/": "More",
    "about/": "About",
    "changelog/": "Changelog",
    "feedback/": "Feedback",
    "agent/": "Agent & API",
  };
  /** @type {Record<string, string>} */
  const navLabelsZh = {
    "": "精选",
    "all/": "全部游戏动态",
    "hot/": "热点榜",
    "daily/": "游戏日报",
    "rankings/": "排行榜",
    "picks/": "游戏推荐",
    "freebies/": "喜加一",
    "topics/": "主题",
    "starred/": "收藏",
    "more/": "我的",
    "about/": "关于",
    "changelog/": "更新日志",
    "feedback/": "反馈",
    "agent/": "Agent 接入",
  };
  /** @type {Record<string, [string, string]>} */
  const compactNavLabels = {
    "": ["Featured", "精选"],
    "all/": ["All", "全部"],
    "hot/": ["Hot", "热点"],
    "daily/": ["Daily", "日报"],
    "freebies/": ["Freebies", "喜加一"],
    "more/": ["More", "我的"],
  };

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

  /** @type {WeakSet<HTMLSelectElement>} */
  const boundFontSelects = new WeakSet();

  /** @type {Promise<SnapshotItem[]> | null} */
  let indexPromise = null;
  /** @returns {Promise<SnapshotItem[]>} */
  const index = () => {
    if (!indexPromise) {
      const pending = fetch(url("search-index.json"), { credentials: "omit" })
        .then((r) => {
          if (!r.ok) throw new Error("Index unavailable");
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
    try { localStorage.setItem("gamesnews-theme", mode); } catch { /* System theme still works. */ }
    document.querySelectorAll('[data-theme-switch], [role="radiogroup"][aria-label="Appearance"], [role="radiogroup"][aria-label="外观"]').forEach((group) => {
      const buttons = [...group.querySelectorAll('[role="radio"]')].filter((el) => el instanceof HTMLElement);
      buttons.forEach((button) => {
        const key = button.dataset.themeChoice || modes[button.title];
        const checked = key === mode;
        button.setAttribute("aria-checked", String(checked));
        button.classList.toggle("text-ink", checked);
        button.classList.toggle("text-ink-4", !checked);
        button.classList.toggle("hover:text-ink-2", !checked);
      });
      const indicator = group.querySelector(':scope > [aria-hidden="true"]');
      if (indicator instanceof HTMLElement) {
        const activeIdx = Math.max(0, buttons.findIndex((button) => (button.dataset.themeChoice || modes[button.title]) === mode));
        indicator.style.transform = `translateX(${activeIdx * 100}%)`;
      }
    });
  }

  let chosenTheme = "system";
  try { chosenTheme = localStorage.getItem("gamesnews-theme") || "system"; } catch { /* Keep system setting. */ }
  theme(chosenTheme);
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
    try { if ((localStorage.getItem("gamesnews-theme") || "system") === "system") theme("system"); } catch { theme("system"); }
  });

  /** @param {string} mode */
  function font(mode) {
    const value = mode === "browser" ? "browser" : "system";
    document.documentElement.dataset.font = value;
    try { localStorage.setItem("gamesnews-font", value); } catch { /* Keep the choice for this page. */ }
    document.querySelectorAll('select[data-font-select], select[aria-label="Font"], select[aria-label="字体"]').forEach((select) => {
      if (!(select instanceof HTMLSelectElement)) return;
      select.value = value;
      select.setAttribute("aria-label", L("Font", "字体"));
      const sysOpt = select.querySelector('option[value="system"]');
      if (sysOpt) sysOpt.textContent = L("Default", "默认字体");
      const browserOpt = select.querySelector('option[value="browser"]');
      if (browserOpt) browserOpt.textContent = L("Browser default", "浏览器默认字体");
    });
  }

  function bindFontSelects() {
    document.querySelectorAll('select[data-font-select], select[aria-label="Font"], select[aria-label="字体"]').forEach((select) => {
      if (!(select instanceof HTMLSelectElement) || boundFontSelects.has(select)) return;
      boundFontSelects.add(select);
      select.addEventListener("change", () => font(select.value));
    });
  }

  let chosenFont = "system";
  try { chosenFont = localStorage.getItem("gamesnews-font") || "system"; } catch { /* Keep default. */ }
  font(chosenFont);
  bindFontSelects();

  /** @param {SiteLang} lang */
  function syncLanguageControls(lang) {
    document.querySelectorAll('[data-lang-switch="pill"]').forEach((group) => {
      group.setAttribute("aria-label", lang === "zh" ? "语言" : "Language");
      const thumb = group.querySelector(':scope > [aria-hidden="true"]');
      if (thumb instanceof HTMLElement) thumb.style.transform = `translateX(${lang === "zh" ? 100 : 0}%)`;
      group.querySelectorAll('[role="radio"]').forEach((btn) => {
        if (!(btn instanceof HTMLElement)) return;
        const choice = btn.dataset.langChoice === "zh" ? "zh" : "en";
        const active = choice === lang;
        btn.setAttribute("aria-checked", String(active));
        btn.classList.toggle("text-ink", active);
        btn.classList.toggle("text-ink-4", !active);
        btn.classList.toggle("hover:text-ink-2", !active);
      });
    });
    document.querySelectorAll('[data-lang-switch="compact"]').forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      const prompt = lang === "en" ? "Switch to 中文" : "Switch to English";
      btn.setAttribute("aria-label", prompt);
      btn.title = prompt;
      btn.textContent = lang === "en" ? "EN" : "中";
    });
  }

  /** @param {HTMLAnchorElement} link @returns {string | null} */
  function relativeSnapshotRoute(link) {
    try {
      const parsed = new URL(link.href, root);
      if (parsed.origin !== rootOrigin || !parsed.pathname.startsWith(rootPathname)) return null;
      return parsed.pathname.slice(rootPathname.length).replace(/^zh\//, "");
    } catch { return null; }
  }

  /** @param {ParentNode} scope @param {SiteLang} lang */
  function retainReaderLanguage(scope, lang) {
    scope.querySelectorAll("a[href]").forEach((link) => {
      if (!(link instanceof HTMLAnchorElement)) return;
      const href = link.getAttribute("href") || "";
      if (href.startsWith("#") || link.hasAttribute("hreflang")) return;
      const target = URL.parse(link.href);
      if (!target || target.origin !== rootOrigin || !target.pathname.startsWith(rootPathname) || !target.pathname.endsWith("/")) return;
      if (target.pathname.startsWith(rootPathname + "zh/")) return;
      if (lang === "zh" && !target.searchParams.has("lang")) {
        target.searchParams.set("lang", "zh");
        link.dataset.snapshotLangLink = "";
      } else if (lang === "en" && link.hasAttribute("data-snapshot-lang-link")) {
        target.searchParams.delete("lang");
        delete link.dataset.snapshotLangLink;
      } else return;
      link.href = target.href;
    });
  }

  /** @param {SiteLang} lang */
  function translateChrome(lang) {
    const skip = document.querySelector('a[href="#main"]');
    if (skip) skip.textContent = lang === "zh" ? "跳到正文" : "Skip to main content";

    const backTop = document.querySelector('button[data-back-to-top], button[aria-label="Back to top"], button[aria-label="回到顶部"]');
    if (backTop) backTop.setAttribute("aria-label", lang === "zh" ? "回到顶部" : "Back to top");

    document.querySelectorAll("aside").forEach((aside) => {
      const isRail = aside.className.includes("w-16");
      const logo = aside.querySelector(':scope > a');
      if (logo) logo.setAttribute("aria-label", lang === "zh" ? "GAMESNEWS 首页" : "GAMESNEWS Home");
      const nav = aside.querySelector("nav");
      if (nav) {
        nav.setAttribute("aria-label", lang === "zh" ? "主导航" : "Primary navigation");
        nav.querySelectorAll("a[href]").forEach((el) => {
          if (!(el instanceof HTMLAnchorElement)) return;
          const rel = relativeSnapshotRoute(el);
          if (rel === null) return;
          if (isRail) {
            const pair = compactNavLabels[rel];
            const caption = el.querySelector("span.truncate") || el.querySelector("span:nth-of-type(2)") || el.querySelector("span");
            if (pair && caption) caption.textContent = lang === "zh" ? pair[1] : pair[0];
          } else {
            const label = lang === "zh" ? navLabelsZh[rel] : navLabelsEn[rel];
            const caption = el.querySelector("span.truncate") || el.querySelector("span:nth-of-type(2)") || el.querySelector("span");
            if (label && caption) caption.textContent = label;
          }
        });
        if (!isRail) {
          nav.querySelectorAll(':scope > div > div:first-child').forEach((header) => {
            const text = (header.textContent || "").trim();
            if (text === "Content" || text === "内容") header.textContent = lang === "zh" ? "内容" : "Content";
            else if (text === "More" || text === "更多") header.textContent = lang === "zh" ? "更多" : "More";
          });
        }
      }
      if (!isRail) {
        aside.querySelectorAll('a[href*="github.com"]').forEach((gh) => {
          gh.setAttribute("aria-label", lang === "zh" ? "GitHub 开源" : "GitHub repository");
          gh.setAttribute("title", lang === "zh" ? "GitHub 开源" : "GitHub repository");
        });
        aside.querySelectorAll('a').forEach((a) => {
          const credit = (a.textContent || "").trim().match(/^(?:Powered by (.+)|由 (.+) 驱动)$/);
          if (credit) {
            const provider = credit[1] || credit[2];
            a.textContent = lang === "zh" ? `由 ${provider} 驱动` : `Powered by ${provider}`;
          }
        });
      }
    });

    document.querySelectorAll('nav[aria-label="Bottom navigation"], nav[aria-label="底部导航"]').forEach((tabBar) => {
      tabBar.setAttribute("aria-label", lang === "zh" ? "底部导航" : "Bottom navigation");
      tabBar.querySelectorAll("a[href]").forEach((el) => {
        if (!(el instanceof HTMLAnchorElement)) return;
        const rel = relativeSnapshotRoute(el);
        const pair = rel !== null ? compactNavLabels[rel] : undefined;
        const caption = el.querySelector("span");
        if (pair && caption) caption.textContent = lang === "zh" ? pair[1] : pair[0];
      });
    });

    document.querySelectorAll('[data-theme-switch], [role="radiogroup"][aria-label="Appearance"], [role="radiogroup"][aria-label="外观"]').forEach((group) => {
      group.setAttribute("aria-label", lang === "zh" ? "外观" : "Appearance");
      group.querySelectorAll('[role="radio"]').forEach((btn) => {
        if (!(btn instanceof HTMLElement)) return;
        const choice = btn.dataset.themeChoice || modes[btn.title];
        const pair = choice ? themeChoiceLabels[choice] : undefined;
        if (!pair) return;
        const label = lang === "zh" ? pair[1] : pair[0];
        btn.title = label;
        const sr = btn.querySelector(".sr-only");
        if (sr) sr.textContent = label;
      });
    });

    syncLanguageControls(lang);
    if (!document.documentElement.dataset.snapshotLocale) retainReaderLanguage(document, lang);
  }

  function syncStars() {
    const current = saved();
    const removeLabel = L("Remove bookmark", "取消收藏");
    const addLabel = L("Save", "收藏");
    const activeToolCaption = L("Saved", "已收藏");
    const idleToolCaption = L("Save", "收藏");
    document.querySelectorAll('button[data-star-button], button[aria-label="Save"], button[aria-label="Remove bookmark"], button[aria-label="Saved"], button[aria-label="收藏"], button[aria-label="取消收藏"], nav[data-reader-tools] button[aria-pressed], nav[aria-label="Reading tools"] button[aria-pressed], nav[aria-label="阅读工具"] button[aria-pressed]').forEach((button) => {
      if (!(button instanceof HTMLButtonElement)) return;
      const active = !!current[itemId(button)];
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", active ? removeLabel : addLabel);
      button.title = active ? removeLabel : addLabel;
      button.style.color = active ? "var(--accent)" : "";
      const mark = button.querySelector("svg path");
      if (mark) mark.setAttribute("fill", active ? "currentColor" : "none");
      if (button.closest('nav[data-reader-tools], nav[aria-label="Reading tools"], nav[aria-label="阅读工具"]')) {
        const caption = [...button.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? "").trim());
        if (caption) caption.textContent = active ? activeToolCaption : idleToolCaption;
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
    return { name: "category", value: key };
  }

  /** @param {URL} current */
  function feedLocation(current) {
    const path = current.pathname.startsWith(rootPathname)
      ? current.pathname.slice(rootPathname.length)
      : current.pathname.replace(/^\/+/, "");
    const filtered = path.match(/^filtered\/(all|selected)\/([^/]+)\//);
    const params = new URLSearchParams();
    for (const name of ["channel", "category", "tag", "q"]) {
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

  /**
   * @param {string} scope
   * @param {URLSearchParams} params
   * @param {number} [page]
   */
  function feedHref(scope, params, page) {
    const channel = params.get("channel");
    if (page !== undefined || params.has("q") || params.has("tag") || params.size > 1 || channel === "news" || channel === "x") {
      const query = new URLSearchParams(params);
      if (scope === "selected") query.set("scope", scope);
      if (page !== undefined && page > 1) query.set("page", String(page));
      return readerUrl(`search/?${query}`);
    }
    const slug = params.get("category") || (channel === "firstParty" ? "first-party" : "");
    return readerUrl(slug ? `filtered/${scope}/${encodeURIComponent(slug)}/` : scope === "selected" ? "" : "all/");
  }

  /**
   * @param {string} scope
   * @param {URLSearchParams} params
   * @param {string} key
   */
  function tabHref(scope, params, key) {
    const next = new URLSearchParams(params);
    next.delete("category");
    if (key) next.set("category", key);
    return feedHref(scope, next);
  }

  /**
   * @param {string} scope
   * @param {URLSearchParams} params
   */
  function officialToggleHref(scope, params) {
    const next = new URLSearchParams(params);
    if (next.get("channel") === "firstParty") next.delete("channel");
    else next.set("channel", "firstParty");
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

  /** @param {SnapshotItem} item */
  function localizedItemText(item) {
    if (getLang() === "zh") {
      return {
        title: item.title || "查看资讯",
        summary: item.summary || "",
        reason: item.reason || "",
      };
    }
    return {
      title: (item.titleEn || "").trim() || item.title || "View article",
      summary: (item.summaryEn || "").trim() || item.summary || "",
      reason: (item.reasonEn || "").trim() || item.reason || "",
    };
  }

  /**
   * @param {SnapshotItem} item
   * @param {Set<string>} available
   */
  function card(item, available) {
    const lang = getLang();
    const copy = localizedItemText(item);
    const article = node("article", "snapshot-result-card");
    article.dataset.itemId = item.id;
    const header = node("div", "snapshot-result-meta");
    header.append(node("span", "", item.source || (lang === "zh" ? "游戏资讯" : "Gaming News")));
    if (lang === "en" && item.sourceLanguage === "zh") {
      header.append(node("span", "snapshot-badge", "CN source"));
    }
    if (item.selected) header.append(node("span", "snapshot-badge", lang === "zh" ? "精选" : "Featured"));
    const star = node("button", "snapshot-star", "☆");
    star.type = "button";
    star.setAttribute("data-star-button", "");
    star.setAttribute("aria-label", lang === "zh" ? "收藏" : "Save");
    star.setAttribute("aria-pressed", "false");
    header.append(star);
    const title = node("h2", "snapshot-result-title");
    const link = node("a", "", copy.title);
    const local = available.has(item.id);
    const external = safeHttpUrl(item.original);
    link.href = local ? readerUrl(`items/${encodeURIComponent(item.id)}/`) : (external || url());
    if (!local && external) { link.target = "_blank"; link.rel = "noopener noreferrer"; }
    title.append(link); article.append(header, title);
    if (copy.summary) article.append(node("p", "snapshot-result-summary", copy.summary));
    if (copy.reason) article.append(node("p", "snapshot-result-reason", `${lang === "zh" ? "推荐理由：" : "Why it matters: "}${copy.reason}`));
    // Saved records can outlive an export; only accept immutable assets from this snapshot.
    const image = item.image;
    if (image && typeof image.url === "string") {
      try {
        const asset = new URL(image.url);
        const configured = document.querySelector('meta[name="snapshot-media-root"]')?.getAttribute("content");
        const base = new URL(configured || root);
        if (configured && (base.protocol !== "https:" || base.username || base.password)) return article;
        if (asset.origin === base.origin && asset.pathname.startsWith(`${base.pathname}media/`) && !asset.search && !asset.hash) {
          const picture = node("img");
          picture.referrerPolicy = "no-referrer";
          picture.addEventListener("error", () => { picture.hidden = true; }, { once: true });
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

  /**
   * @template {GroupReportMeta} T
   * @param {T[]} reports
   * @param {string} parentId
   * @param {{ category?: string; channel?: string; tag?: string }} filters
   * @returns {T[]}
   */
  function filterGroupReports(reports, parentId, filters) {
    const activeCategory = filters.category || "";
    const activeChannel = filters.channel || "";
    const activeTag = filters.tag || "";
    const hasFilter = !!(activeCategory || (activeChannel && activeChannel !== "all") || activeTag);
    return reports.filter((report) => {
      if (report.id === parentId) return false;
      if (!hasFilter) return true;
      if (activeCategory && report.category !== activeCategory) return false;
      if (activeChannel && activeChannel !== "all" && (activeChannel === "firstParty" ? report.firstParty !== true : report.channel !== activeChannel)) return false;
      if (activeTag && !(Array.isArray(report.tags) && report.tags.includes(activeTag))) return false;
      return true;
    });
  }

  /**
   * @param {DocumentFragment} fragment
   * @param {string} itemIdValue
   * @param {string} itemSource
   * @param {{ category?: string; channel?: string; tag?: string }} filters
   * @param {Record<string, GroupReportMeta[]>} feedGroups
   * @param {SiteLang} lang
   */
  function syncCardGroupButtons(fragment, itemIdValue, itemSource, filters, feedGroups, lang) {
    const activeChannel = filters.channel && filters.channel !== "all" ? filters.channel : "";
    if (!filters.category && !activeChannel && !filters.tag) return;
    fragment.querySelectorAll("button[data-snapshot-group]").forEach((button) => {
      if (!(button instanceof HTMLButtonElement)) return;
      const groupKey = button.dataset.snapshotGroup;
      const members = groupKey ? feedGroups[groupKey] : undefined;
      if (!Array.isArray(members)) return;
      const others = filterGroupReports(members, itemIdValue, filters);
      if (!others.length) {
        const wrapper = button.parentElement?.parentElement;
        if (wrapper && wrapper.matches("div.mt-2")) wrapper.remove();
        else button.remove();
        return;
      }
      const selfSource = members.find((r) => r.id === itemIdValue)?.source || itemSource || "";
      const additionalSourceCount = new Set(others.filter((r) => r.source !== selfSource).map((r) => r.source)).size;
      const reportCount = others.length + 1;
      const label = additionalSourceCount > 0
        ? (lang === "zh" ? `另外 ${additionalSourceCount} 家也报道了` : `${additionalSourceCount} more ${additionalSourceCount === 1 ? "source" : "sources"}`)
        : (lang === "zh" ? `${reportCount} 篇报道` : `${reportCount} articles`);
      const textNode = [...button.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && (child.textContent || "").trim());
      if (textNode) textNode.textContent = label;
      else button.prepend(document.createTextNode(label));
    });
  }

  let searchRender = 0;
  async function searchCollection() {
    const token = ++searchRender;
    const page = document.querySelector("[data-feed-page]") || document.querySelector("main > div > div.pb-6");
    const results = page?.querySelector("[data-search-results]");
    const status = page?.querySelector("[data-search-status]");
    const desktopEl = page?.querySelector("#site-search");
    if (!page || !results || !status || !(desktopEl instanceof HTMLInputElement)) return collection("search");
    const desktop = desktopEl;
    const lang = getLang();

    page.querySelector(".snapshot-mobile-search")?.remove();
    page.querySelector("[data-snapshot-search-tag]")?.remove();
    page.querySelector("[data-snapshot-search-pagination]")?.remove();

    const mobileForm = node("form", "snapshot-mobile-search");
    mobileForm.method = "get"; mobileForm.action = url("search/"); mobileForm.setAttribute("role", "search");
    const mobile = node("input", "snapshot-search-input");
    mobile.type = "search"; mobile.name = "q";
    mobile.placeholder = lang === "zh" ? "搜索标题、摘要或来源" : "Search titles, summaries, or sources";
    mobile.setAttribute("aria-label", lang === "zh" ? "搜索标题和摘要" : "Search titles and summaries");
    mobileForm.append(mobile); page.querySelector("header[data-phone-bar]")?.after(mobileForm);

    /** @type {SnapshotItem[]} */
    let entries;
    /** @type {SearchFeed} */
    let feed = { cards: {}, days: {}, groups: {} };
    // Pre-rendered list cards are an optional visual enhancement; search still works from the index alone.
    const feedPromise = fetch(url("search-feed.json"), { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => (data && typeof data === "object"
        ? {
            cards: data.cards && typeof data.cards === "object" ? data.cards : {},
            days: data.days && typeof data.days === "object" ? data.days : {},
            groups: data.groups && typeof data.groups === "object" ? data.groups : {},
          }
        : { cards: {}, days: {}, groups: {} }))
      .catch(() => ({ cards: {}, days: {}, groups: {} }));
    try {
      [entries, feed] = await Promise.all([index(), feedPromise]);
    } catch {
      if (token === searchRender) status.textContent = L("News index is temporarily unavailable. Please refresh later.", "资讯暂时无法加载，请稍后刷新。");
      return;
    }
    if (token !== searchRender) return;

    const current = new URL(location.href);
    const { params, scope } = feedLocation(current);
    let pageNumber = Math.max(1, Math.min(Number.parseInt(current.searchParams.get("page") || "1", 10) || 1, 50));
    let query = params.get("q") || "";
    const tag = params.get("tag") || "";
    const category = params.get("category") || "";
    const channel = params.get("channel") || "";
    const heading = page.querySelector("h1");
    /** @type {HTMLAnchorElement | null} */
    let clearTag = null;
    let displayTagHeading = tag;
    if (tag) {
      const firstTagged = entries.find((item) => (item.tags || []).includes(tag));
      const tagIdx = firstTagged?.tags?.indexOf(tag) ?? -1;
      const displayTag = lang === "en" && tagIdx >= 0 ? (firstTagged?.tagsEn?.[tagIdx] || tag) : tag;
      displayTagHeading = displayTag;
      const notice = node("p", "snapshot-search-status", `${lang === "zh" ? "当前标签：" : "Tag: "}#${displayTag} · `);
      notice.dataset.snapshotSearchTag = "";
      clearTag = node("a", "", lang === "zh" ? "取消标签" : "Clear tag");
      notice.append(clearTag); status.before(notice);
    }
    const nav = page.querySelector('nav[aria-label="Filter"], nav[aria-label="筛选"]');
    const filterLinks = [...(nav?.querySelectorAll("a[href]") || [])]
      .filter((el) => el instanceof HTMLAnchorElement)
      .map((link) => {
        const match = new URL(link.href).pathname.match(/\/filtered\/(?:all|selected)\/([^/]+)\//);
        return { link, key: match?.[1] || "" };
      });
    const officialToggle = page.querySelector("a[data-official-toggle]");
    const scopeLinks = [...page.querySelectorAll('nav[aria-label="Feed view"] a[href], nav[aria-label="看精选或全部"] a[href]')]
      .filter((el) => el instanceof HTMLAnchorElement)
      .map((link) => ({ link, key: feedLocation(new URL(link.href)).scope }));
    const pagination = node("nav", "mt-6 flex flex-wrap items-center justify-center gap-3");
    pagination.setAttribute("aria-label", lang === "zh" ? "分页" : "Pagination");
    pagination.dataset.snapshotSearchPagination = "";
    results.after(pagination);
    const updateLinks = () => {
      if (clearTag) {
        const next = new URLSearchParams(params);
        next.delete("tag");
        clearTag.href = feedHref(scope, next);
      }
      for (const { link, key } of filterLinks) {
        link.href = tabHref(scope, params, key);
        activateTab(link, key === category);
      }
      if (officialToggle instanceof HTMLAnchorElement) {
        officialToggle.href = officialToggleHref(scope, params);
        const isOfficial = channel === "firstParty";
        if (isOfficial) officialToggle.setAttribute("aria-current", "true");
        else officialToggle.removeAttribute("aria-current");
        officialToggle.className = `inline-flex h-11 shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-full border pl-2.5 pr-3.5 text-[13px] font-medium transition-colors duration-150 active:scale-[0.98] lg:h-[42px] ${
          isOfficial
            ? "border-accent/35 bg-accent-soft text-accent"
            : "border-line-soft bg-well text-ink-2 hover:border-line-strong hover:text-ink"
        }`;
        const dot = officialToggle.querySelector("span[aria-hidden]");
        if (dot) {
          dot.className = `inline-flex size-4 items-center justify-center rounded-full border transition-colors duration-150 ${
            isOfficial ? "border-accent bg-accent text-accent-contrast" : "border-line-strong bg-surface"
          }`;
          dot.innerHTML = isOfficial ? '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>' : "";
        }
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
      updateLinks();
      const currentTab = filterLinks.find(({ link, key }) => key && link.getAttribute("aria-current") === "page")?.link;
      const officialHeading = channel === "firstParty" ? L("Official", "官方公告") : "";
      const filterHeading = [tag ? `#${displayTagHeading}` : "", currentTab?.textContent?.trim() || "", officialHeading].filter(Boolean).join(" · ");
      if (heading) {
        heading.textContent = query.trim()
          ? (lang === "zh" ? `搜索“${query.trim()}”` : `Search "${query.trim()}"`)
          : filterHeading || (lang === "zh" ? "搜索" : "Search");
      }
      const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      const hasFilters = words.length || tag || category || channel;
      const matched = hasFilters ? entries.filter((item) => {
        if (item.firstPartyOnly && channel !== "firstParty") return false;
        if (scope === "selected" && !item.selected) return false;
        if (category && item.category !== category) return false;
        if (channel && (channel === "firstParty" ? !item.firstParty : item.channel !== channel)) return false;
        if (tag && !(item.tags || []).includes(tag)) return false;
        const text = [
          item.title, item.titleEn, item.summary, item.summaryEn, item.source, item.reason, item.reasonEn,
          ...(item.tags || []), ...(item.tagsEn || []),
        ].filter(Boolean).join(" ").toLocaleLowerCase();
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
        const dayEntry = feed.days[day];
        const dayHeader = typeof dayEntry === "string"
          ? dayEntry
          : (dayEntry && typeof dayEntry === "object" ? (lang === "zh" ? (dayEntry.zh || dayEntry.en) : dayEntry.en) : "");
        if (dayHeader) {
          const template = document.createElement("template"); template.innerHTML = dayHeader;
          daySection.append(template.content.cloneNode(true));
          daySection.querySelectorAll(".num").forEach((count) => { count.textContent = String(items.length); });
        }
        const list = node("ol", "lg:pt-1");
        for (const item of items) {
          const cardEntry = feed.cards[item.id];
          const cardHtml = lang === "zh" ? (cardEntry?.htmlZh || cardEntry?.html) : cardEntry?.html;
          if (cardHtml) {
            const template = document.createElement("template"); template.innerHTML = cardHtml;
            const fragment = /** @type {DocumentFragment} */ (template.content.cloneNode(true));
            syncCardGroupButtons(fragment, item.id, item.source || "", { category, channel, tag }, feed.groups || {}, lang);
            list.append(fragment);
          } else {
            const row = node("li"); row.append(card(item, available)); list.append(row);
          }
        }
        daySection.append(list); results.append(daySection);
      }
      status.textContent = hasFilters
        ? (matched.length
            ? (lang === "zh" ? `找到 ${matched.length} 条 · 已收录资讯` : `${matched.length} result${matched.length === 1 ? "" : "s"} · archived news`)
            : (lang === "zh" ? "没有找到相关资讯，试试其他筛选或关键词。" : "No matching news found. Try other filters or keywords."))
        : (lang === "zh" ? "输入关键词开始搜索。" : "Enter keywords to search.");
      pagination.replaceChildren();
      if (lastPage > 1) {
        if (displayedPage > 1) pagination.append(pageLink(lang === "zh" ? "上一页" : "Previous", displayedPage - 1));
        pagination.append(node("span", "num px-1 text-[13px] text-ink-4", `${displayedPage} / ${lastPage}`));
        if (displayedPage < lastPage) pagination.append(pageLink(lang === "zh" ? "下一页" : "Next", displayedPage + 1));
      }
      syncStars();
    };
    if (desktop.dataset.snapshotSearchBound !== "1") {
      desktop.dataset.snapshotSearchBound = "1";
      desktop.addEventListener("input", () => {
        query = desktop.value;
        const next = new URL(location.href);
        if (query.trim()) params.set("q", query.trim()); else params.delete("q");
        if (query.trim()) next.searchParams.set("q", query.trim()); else next.searchParams.delete("q");
        next.searchParams.delete("page");
        pageNumber = 1;
        history.replaceState(null, "", next);
        draw();
      });
    }
    mobile.addEventListener("input", () => {
      query = mobile.value;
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
    const lang = getLang();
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
    const heading = node("h1", "snapshot-title", view === "search" ? L("Search", "搜索") : L("Saved", "收藏"));
    const description = node("p", "snapshot-caption", view === "search"
      ? L("Search archived gaming news", "搜索已收录的游戏资讯")
      : L("Bookmarks are stored in this browser", "收藏保存在当前浏览器中"));
    content.append(heading, description);
    /** @type {HTMLInputElement | null} */
    let input = null;
    if (view === "search") {
      const form = node("form", "snapshot-search-form");
      form.method = "get"; form.action = url("search/"); form.setAttribute("role", "search");
      input = node("input", "snapshot-search-input");
      input.type = "search"; input.name = "q";
      input.placeholder = L("Search titles, summaries, or sources", "搜索标题、摘要或来源");
      input.setAttribute("aria-label", L("Search titles and summaries", "搜索标题和摘要"));
      input.value = new URL(location.href).searchParams.get("q") || "";
      form.append(input); content.append(form);
    }
    const status = node("p", "snapshot-caption snapshot-status", L("Loading…", "正在加载…"));
    const list = node("div", "snapshot-results");
    content.append(status, list);
    /** @param {SnapshotItem[]} entries */
    const draw = (entries) => {
      const available = new Set(entries.filter((entry) => entry.available).map((entry) => entry.id));
      /** @type {SnapshotItem[]} */
      let displayed;
      if (view === "starred") {
        const current = new Map(entries.map((entry) => [entry.id, entry]));
        displayed = Object.values(saved()).reverse().map((item) => {
          const live = current.get(item.id);
          return {
            ...item,
            ...(live?.titleEn ? { titleEn: live.titleEn } : {}),
            ...(live?.summaryEn ? { summaryEn: live.summaryEn } : {}),
            ...(live?.reasonEn ? { reasonEn: live.reasonEn } : {}),
            ...(live?.sourceLanguage ? { sourceLanguage: live.sourceLanguage } : {}),
            image: live?.image ?? null,
          };
        });
      } else {
        const rawQuery = input?.value ?? "";
        const words = rawQuery.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        displayed = words.length ? entries.filter((entry) => {
          if (entry.firstPartyOnly) return false;
          const text = [
            entry.title, entry.titleEn, entry.summary, entry.summaryEn, entry.source, entry.reason, entry.reasonEn,
            ...(entry.tags || []), ...(entry.tagsEn || []),
          ].filter(Boolean).join(" ").toLocaleLowerCase();
          return words.every((word) => text.includes(word));
        }) : [];
      }
      list.replaceChildren(...displayed.map((item) => card(item, available)));
      status.textContent = view === "starred"
        ? (displayed.length
            ? (lang === "zh" ? `${displayed.length} 条收藏` : `${displayed.length} saved`)
            : L("No saved stories yet — click the bookmark button on any story to save it.", "还没有收藏，点击新闻旁边的书签即可保存。"))
        : (input?.value.trim()
            ? (displayed.length
                ? (lang === "zh" ? `找到 ${displayed.length} 条相关资讯` : `${displayed.length} matching result${displayed.length === 1 ? "" : "s"}`)
                : L("No matching news found. Try other keywords.", "没有找到相关资讯，试试其他关键词。"))
            : L("Enter keywords to search.", "输入关键词开始搜索。"));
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
    try { entries = await index(); } catch { if (token === collectionRender) status.textContent = L("News index is temporarily unavailable. Please refresh later.", "资讯暂时无法加载，请稍后刷新。"); return; }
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
    const modalTitle = kind === "search" ? L("Search news", "搜索资讯")
      : kind === "filter" ? L("Filter", "筛选")
      : kind === "participants" ? L("Sources covering this story", "参与报道的来源")
      : kind === "outline" ? detail
      : kind === "share" ? L("Share link", "分享链接")
      : L("How heat is calculated", "热度怎么算");
    const title = node("h2", "snapshot-modal-title", modalTitle);
    title.id = `snapshot-modal-title-${++modalSeq}`;
    panel.setAttribute("aria-labelledby", title.id);
    const close = node("button", "snapshot-modal-close", L("Close", "关闭")); close.type = "button";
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
      const input = node("input", "snapshot-search-input"); input.type = "search"; input.name = "q";
      input.placeholder = L("Search titles, summaries, or sources", "搜索标题、摘要或来源");
      input.setAttribute("aria-label", L("Search titles and summaries", "搜索标题和摘要"));
      const submit = node("button", "snapshot-submit", L("Search", "搜索")); submit.type = "submit";
      form.append(input, submit); panel.append(form); initialFocus = input;
    } else if (kind === "share") {
      panel.append(node("p", "snapshot-caption", L("Copy the link below to share:", "复制下面的链接即可分享：")));
      const input = node("input", "snapshot-search-input");
      input.type = "text"; input.readOnly = true; input.value = location.href;
      input.setAttribute("aria-label", L("Page URL", "页面链接"));
      input.addEventListener("focus", () => input.select());
      panel.append(input); initialFocus = input;
    } else if (kind === "outline") {
      overlay.classList.add("snapshot-outline-sheet");
      const list = node("ol", "snapshot-outline-list");
      const reportStart = document.querySelector("main #report-start");
      const headings = reportStart ? [reportStart, ...document.querySelectorAll('main section[id^="s-"]')] : [...document.querySelectorAll("main h2[id], main h3[id]")];
      for (const element of headings) {
        const id = element.id;
        const text = element === reportStart ? L("Lead", "头版") : (element.matches("section") ? element.querySelector("h2, h3")?.textContent : element.textContent)?.trim();
        if (!id || !text) continue;
        const row = node("li");
        const link = node("a", "snapshot-outline-link", text);
        link.href = `#${encodeURIComponent(id)}`;
        link.addEventListener("click", () => closeModal(false));
        row.append(link); list.append(row);
      }
      if (list.children.length) panel.append(list); else panel.append(node("p", "snapshot-caption", L("No contents available.", "暂无目录。")));
    } else if (kind === "filter") {
      const group = node("div", "snapshot-filter-list");
      const { params, scope } = feedLocation(new URL(location.href));
      const activeCategory = params.get("category") || "";
      const isOfficial = params.get("channel") === "firstParty";
      const officialLink = node("a", `snapshot-filter-link${isOfficial ? " bg-accent-soft font-semibold text-accent" : ""}`, L("Official only", "只看官方"));
      officialLink.setAttribute("data-official-toggle", "");
      officialLink.href = officialToggleHref(scope, params);
      if (isOfficial) officialLink.setAttribute("aria-current", "true");
      group.append(officialLink);
      /** @type {Array<[string, string]>} */
      const categoryFilters = [
        [L("Any", "不限"), ""],
        [L("Releases", "新作发售"), "releases"],
        [L("Updates", "版本更新"), "updates"],
        [L("Deals & Subs", "优惠与订阅"), "deals"],
        [L("Hardware", "硬件与平台"), "hardware"],
        [L("Industry", "行业与赛事"), "industry"],
        [L("Reviews", "评测与深度"), "reviews"],
      ];
      for (const [label, key] of categoryFilters) {
        const on = key === activeCategory;
        const link = node("a", `snapshot-filter-link${on ? " bg-accent-soft font-semibold text-accent" : ""}`, label);
        link.href = tabHref(scope, params, key);
        if (on) link.setAttribute("aria-current", "true");
        group.append(link);
      }
      panel.append(group);
    } else {
      panel.append(node("p", "snapshot-caption", kind === "participants"
        ? (detail || L("No source list available.", "暂无来源名单"))
        : L("Heat reflects coverage across distinct sources within the window, with fresher reports weighted higher.", "热度按近期不同来源对同一事件的报道计算，较新的报道权重更高。")));
    }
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
    panel.append(node("p", "snapshot-caption", L("Loading…", "正在加载…")));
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
      const lang = getLang();
      const sp = document.body.dataset.snapshotView === "search" ? new URLSearchParams(location.search) : null;
      const others = filterGroupReports(data.reports, article.dataset.itemId || "", sp
        ? {
            category: sp.get("category") || "",
            channel: sp.get("channel") || "",
            tag: sp.get("tag") || "",
          }
        : {});
      panel.replaceChildren();
      if (!others.length) panel.append(node("p", "snapshot-caption", L("No other reports.", "暂无其他报道。")));
      for (const report of others) {
        const row = node("div", "snapshot-group-row"); row.dataset.itemId = report.id;
        const sourceText = lang === "en" && report.sourceLanguage === "zh" ? `${report.source} (CN)` : report.source;
        const source = node("span", "snapshot-group-source", sourceText);
        const reportTitle = lang === "en" ? ((report.titleEn || "").trim() || report.title) : report.title;
        const title = node("a", "snapshot-group-title", reportTitle);
        const external = safeHttpUrl(report.original);
        if (report.available) title.href = readerUrl(`items/${encodeURIComponent(report.id)}/`);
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
    if (!(loaderEl instanceof HTMLElement) || loaderEl.dataset.snapshotBound === "1") return;
    loaderEl.dataset.snapshotBound = "1";
    const loader = loaderEl;
    const buttonEl = loader.querySelector("[data-snapshot-more]");
    const statusEl = loader.querySelector('[role="status"]');
    const indexPath = loader.dataset.snapshotDayIndex || "";
    if (!(buttonEl instanceof HTMLButtonElement) || !statusEl || !indexPath) return;
    const button = buttonEl;
    const status = statusEl;
    /** @type {string[]} */
    let days = [];
    let next = 0;
    let loading = false;
    let indexReady = false;
    /** @type {IntersectionObserver | undefined} */
    let observer;
    async function loadIndex() {
      const response = await fetch(url(indexPath), { credentials: "omit" });
      if (!response.ok) throw new Error("Feed index unavailable");
      const entries = await response.json();
      if (!Array.isArray(entries)) throw new Error("Invalid feed index");
      days = entries.map((entry) => (entry && typeof entry.path === "string" ? entry.path : "")).filter(Boolean);
      indexReady = true;
    }
    async function more() {
      if (loading) return;
      if (!indexReady) {
        loading = true; button.disabled = true; status.textContent = L("Loading…", "正在加载…");
        try { await loadIndex(); } catch { status.textContent = L("Failed to load. Try again.", "加载失败，请重试。"); } finally { loading = false; button.disabled = false; }
        if (!indexReady) return;
        if (next >= days.length) { observer?.disconnect(); loader.remove(); return; }
      }
      if (next >= days.length) return;
      const targetChunk = days[next];
      if (!targetChunk) return;
      loading = true; button.disabled = true; status.textContent = L("Loading…", "正在加载…");
      try {
        const response = await fetch(url(targetChunk), { credentials: "omit" });
        if (!response.ok) throw new Error("Feed chunk unavailable");
        const payload = await response.json();
        const fragments = Array.isArray(payload)
          ? payload
          : (payload && typeof payload === "object"
              ? (getLang() === "zh" ? (payload.zh || payload.en) : (payload.en || payload.zh))
              : null);
        if (!Array.isArray(fragments)) throw new Error("Invalid feed chunk");
        const parent = loader.parentElement;
        if (!parent) return;
        for (const html of fragments) {
          if (typeof html !== "string") continue;
          const template = document.createElement("template"); template.innerHTML = html;
          const section = template.content.querySelector("section[aria-label]");
          if (section) retainReaderLanguage(section, getLang());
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
        if (next >= days.length) { observer?.disconnect(); loader.remove(); }
      } catch {
        observer?.disconnect(); status.textContent = L("Failed to load. Try again.", "加载失败，请重试。");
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
    if (!buttons.length || !rows.length || buttons[0]?.dataset.snapshotBound === "1") return;
    const sections = [...new Set(rows.map((row) => row.closest("section[id^='d-']")).filter((el) => el instanceof HTMLElement))];
    const notice = node("p", "snapshot-caption snapshot-changelog-empty", L("No updates of this type yet.", "这个类型暂时没有更新。"));
    notice.hidden = true; sections.at(-1)?.after(notice);
    for (const button of buttons) {
      button.dataset.snapshotBound = "1";
      button.addEventListener("click", () => {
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
        document.querySelectorAll('nav[aria-label="By month"] a, nav[aria-label="按月份"] a').forEach((link) => {
          if (!(link instanceof HTMLAnchorElement)) return;
          const month = link.hash.slice(3, 10);
          const matches = rows.filter((row) => !row.hidden && row.closest("section")?.id.slice(2, 9) === month);
          link.hidden = !matches.length;
          const count = link.querySelector(".num");
          if (count) count.textContent = getLang() === "zh" ? `${matches.length} 条` : `${matches.length}`;
          const first = matches[0]?.closest("section"); if (first) link.hash = first.id;
        });
      });
    }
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
      if (!(group instanceof HTMLElement) || group.dataset.snapshotTabBound === "1") return;
      group.dataset.snapshotTabBound = "1";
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
    if (!(storyRoot instanceof HTMLElement) || !tabs.length || storyRoot.dataset.snapshotBound === "1") return;
    storyRoot.dataset.snapshotBound = "1";
    const rows = [...storyRoot.querySelectorAll("[data-story-report]")].filter((el) => el instanceof HTMLElement);
    const days = [...storyRoot.querySelectorAll("[data-story-day]")].filter((el) => el instanceof HTMLElement);
    const afterDays = days.at(-1)?.nextSibling || null;
    const dayParent = days[0]?.parentElement;
    const notice = node("p", "py-10 text-center text-[13px] text-ink-4", L("No reports match this filter.", "这个筛选下没有报道。"));
    notice.hidden = true;
    if (dayParent) dayParent.insertBefore(notice, afterDays);
    else storyRoot.lastElementChild?.append(notice);
    let filter = "all";
    let order = "desc";
    const selects = [...document.querySelectorAll('select[aria-label="Sort coverage timeline"], select[aria-label="报道时间线排序"], select[aria-label="Sort developments"], select[aria-label="事件进展排序"]')].filter((el) => el instanceof HTMLSelectElement);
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

  let backToTopBound = false;
  function setupBackToTop() {
    const update = () => {
      const button = document.querySelector('button[data-back-to-top], button[aria-label="Back to top"], button[aria-label="回到顶部"]');
      if (!button) return;
      const shown = window.scrollY > window.innerHeight * 1.2;
      button.classList.toggle("opacity-100", shown);
      button.classList.toggle("translate-y-0", shown);
      button.classList.toggle("pointer-events-none", !shown);
      button.classList.toggle("translate-y-2", !shown);
      button.classList.toggle("opacity-0", !shown);
    };
    update();
    if (!backToTopBound) {
      backToTopBound = true;
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update, { passive: true });
    }
  }

  /**
   * @param {SiteLang} nextLang
   * @param {{ persist?: boolean; cleanQuery?: boolean; transition?: boolean }} [options]
   */
  function applyLang(nextLang, options = {}) {
    const { persist = true, cleanQuery = false, transition = true } = options;
    const prevLang = document.documentElement.dataset.lang === "zh" ? "zh" : "en";
    const apply = () => {
      document.documentElement.dataset.lang = nextLang;
      document.documentElement.lang = nextLang === "zh" ? "zh-CN" : "en";
      if (persist) {
        try { localStorage.setItem(langKey, nextLang); } catch { /* Language preference stays for this session. */ }
      }
      if (cleanQuery) {
        try {
          const currentUrl = new URL(location.href);
          if (currentUrl.searchParams.has("lang")) {
            currentUrl.searchParams.delete("lang");
            history.replaceState(null, "", currentUrl);
          }
        } catch { /* Leave current URL intact if malformed. */ }
      }
      const main = document.getElementById("main");
      const targetTpl = document.getElementById(`snapshot-lang-${nextLang}`);
      if (main && targetTpl instanceof HTMLTemplateElement && prevLang !== nextLang) {
        const prevId = `snapshot-lang-${prevLang}`;
        document.getElementById(prevId)?.remove();
        const stash = document.createElement("template");
        stash.id = prevId;
        stash.setAttribute("data-title", document.title);
        stash.innerHTML = main.innerHTML;
        main.after(stash);
        main.innerHTML = targetTpl.innerHTML;
        const nextTitle = targetTpl.getAttribute("data-title");
        if (nextTitle) document.title = nextTitle;
        targetTpl.remove();
      }
      translateChrome(nextLang);
      theme(chosenTheme);
      bindFontSelects();
      font(chosenFont);
      syncStars();
      syncUnread();
      setupTimeline();
      setupChangelog();
      setupStory();
      setupTablists();
      setupBackToTop();
      setupCountdowns();
      if (document.body.dataset.snapshotView === "search") void searchCollection();
      else if (document.body.dataset.snapshotView === "starred") void collection("starred");
      window.dispatchEvent(new CustomEvent("gamesnews:langchange", { detail: { lang: nextLang } }));
    };

    const doc = /** @type {Document & { startViewTransition?: (cb: () => void) => unknown }} */ (document);
    if (transition && doc.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      delete doc.documentElement.dataset.vt;
      doc.startViewTransition(apply);
    } else {
      apply();
    }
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
      await navigator.clipboard.writeText(location.href); toast(L("Link copied", "链接已复制"));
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
    if (button.dataset.langChoice === "en" || button.dataset.langChoice === "zh") {
      if (button.dataset.langChoice !== getLang()) applyLang(button.dataset.langChoice, { cleanQuery: true });
      return;
    }
    if (button.dataset.langSwitch === "compact") {
      applyLang(getLang() === "en" ? "zh" : "en", { cleanQuery: true });
      return;
    }
    if (button.dataset.snapshotGroup) { event.preventDefault(); event.stopPropagation(); await toggleGroup(button); return; }
    if (button.hasAttribute("data-snapshot-back")) {
      /** @type {URL | null} */
      let previous = null;
      try { previous = document.referrer ? new URL(document.referrer) : null; } catch { previous = null; }
      const siteRoot = new URL(root);
      if (previous && previous.origin === siteRoot.origin && previous.pathname.startsWith(siteRoot.pathname)) history.back();
      else location.href = readerUrl(button.dataset.snapshotBack || "");
      return;
    }
    if (button.dataset.storyNav) {
      const scrollTarget = document.getElementById(button.dataset.storyNav);
      if (scrollTarget) { chooseTab(button); scrollTarget.scrollIntoView({ behavior: scrollBehavior(), block: "start" }); }
      return;
    }
    const radioMode = button.getAttribute("role") === "radio" ? (button.dataset.themeChoice || modes[button.title]) : undefined;
    if (radioMode) { chosenTheme = radioMode; theme(radioMode); return; }
    const label = button.getAttribute("aria-label") || button.title || (button.textContent ?? "").trim();
    if (button.hasAttribute("data-star-button") || ["Save", "Remove bookmark", "Saved", "收藏", "取消收藏"].includes(label)) {
      event.preventDefault(); event.stopPropagation();
      const id = itemId(button); if (!id) return;
      const current = saved();
      if (current[id]) delete current[id];
      else {
        /** @type {SnapshotItem | undefined} */
        let item;
        try { item = (await index()).find((entry) => entry.id === id); } catch { /* Fall back to the visible card. */ }
        const article = button.closest("article");
        item ||= { id, title: article?.querySelector("h2, h3")?.textContent?.trim() || document.querySelector("h1")?.textContent?.trim() || L("Gaming News", "游戏资讯"), summary: article?.querySelector("p")?.textContent?.trim() || "", source: L("Gaming News", "游戏资讯") };
        delete current[id];
        current[id] = item;
      }
      writeSaved(current); syncStars();
      if (document.body.dataset.snapshotView === "starred") void collection("starred");
      return;
    }
    if ((label === "Search" || label === "搜索") && button.type !== "submit") { modal("search", "", button); return; }
    if (["Contents", "Outline", "本期目录", "目录"].includes(label)) { modal("outline", label, button); return; }
    if (["Filter", "Filter (active)", "筛选", "筛选（已选）"].includes(label)) { modal("filter", "", button); return; }
    if (["Method", "How it works", "怎么算"].includes(label)) { modal("heat", "", button); return; }
    if (/participants,\s*view list|位参与者，查看名单/i.test(label)) { event.preventDefault(); event.stopPropagation(); modal("participants", button.title, button); return; }
    if (button.hasAttribute("data-back-to-top") || label === "Back to top" || label === "回到顶部") { window.scrollTo({ top: 0, behavior: scrollBehavior() }); return; }
    if (label === "Back" || label === "返回") { if (sameOriginReferrer()) history.back(); else location.href = root; return; }
    if (label === "More" || label === "我的") { location.href = readerUrl("more/"); return; }
    if (label === "Share" || label === "分享") { await share(button); return; }
    if ((button.textContent ?? "").includes("Unread only") || (button.textContent ?? "").includes("只看未读")) {
      unread = !unread; document.querySelectorAll("button").forEach((candidate) => {
        if (!(candidate.textContent ?? "").includes("Unread only") && !(candidate.textContent ?? "").includes("只看未读")) return;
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

  /**
   * @param {string} targetIso
   * @param {number} nowMs
   * @param {SiteLang} lang
   * @returns {string | null}
   */
  function formatCountdown(targetIso, nowMs, lang) {
    const target = Date.parse(targetIso);
    if (!Number.isFinite(target)) return null;
    const diffSec = Math.floor((target - nowMs) / 1000);
    if (diffSec <= 0) {
      return lang === "zh" ? "已到解锁时间，请前往商店查看" : "Unlock time reached — check the store";
    }
    /** @param {number} n */
    const pad = (n) => String(n).padStart(2, "0");
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;
    if (lang === "zh") {
      if (days > 0) return `距解锁还有 ${days} 天 ${pad(hours)} 小时 ${pad(minutes)} 分 ${pad(seconds)} 秒`;
      if (hours > 0) return `距解锁还有 ${hours} 小时 ${pad(minutes)} 分 ${pad(seconds)} 秒`;
      return `距解锁还有 ${minutes} 分 ${pad(seconds)} 秒`;
    }
    if (days > 0) return `Unlocks in ${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
    if (hours > 0) return `Unlocks in ${hours}h ${pad(minutes)}m ${pad(seconds)}s`;
    return `Unlocks in ${minutes}m ${pad(seconds)}s`;
  }

  /** @type {number} */
  let countdownTimer = 0;

  function updateCountdowns() {
    const lang = getLang();
    const nowMs = Date.now();
    const nodes = document.querySelectorAll("[data-countdown-to]");
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      const targetIso = el.dataset.countdownTo || "";
      const text = formatCountdown(targetIso, nowMs, lang);
      if (text !== null) el.textContent = text;
    }
  }

  function setupCountdowns() {
    const nodes = document.querySelectorAll("[data-countdown-to]");
    if (!nodes.length) return;
    updateCountdowns();
    if (!countdownTimer) {
      countdownTimer = window.setInterval(updateCountdowns, 1000);
    }
  }

  translateChrome(getLang());
  syncStars();
  setupTimeline();
  setupChangelog();
  setupStory();
  setupTablists();
  setupBackToTop();
  setupCountdowns();
  if (document.body.dataset.snapshotView === "search") void searchCollection();
  else if (document.body.dataset.snapshotView === "starred") void collection("starred");

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(url("sw.js"), { scope: rootPathname }).catch(() => {});
    }, { once: true });
  }
})();
