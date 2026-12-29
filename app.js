/* ==========================================================================
   살림픽 — 고급 상품 모아보기 (app.js)
   - HTTP(GitHub Pages): data/products.json 을 fetch
   - file:// 직접 열기: data/products-data.js 의 window.SALIMPICK_PRODUCTS 사용
   ========================================================================== */
(function () {
  "use strict";

  var DATA_URL = "data/products.json";
  var ALL = "전체";

  var state = {
    items: [],
    category: ALL,
    query: "",
    chipButtons: []
  };

  var els = {};

  /* ---------------------------------------------------------------- utils */
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeText(value) {
    return String(value == null ? "" : value)
      .normalize("NFC")
      .toLowerCase()
      .replace(/\s+/g, "");
  }

  function safeUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      var url = new URL(value.trim(), window.location.href);
      if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    } catch (err) {
      /* ignore */
    }
    return "";
  }

  function safeSrc(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    var v = value.trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^(https?:|file:)/i.test(v)) return "";
    return v;
  }

  function episodeNumber(item) {
    var m = String(item && item.episode || "").match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function sortItems(items) {
    return items.slice().sort(function (a, b) {
      var ep = episodeNumber(b) - episodeNumber(a);
      if (ep !== 0) return ep;
      var da = Date.parse(a && a.date) || 0;
      var db = Date.parse(b && b.date) || 0;
      return db - da;
    });
  }

  function formatShortDate(dateStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || ""));
    if (!m) return String(dateStr || "");
    return parseInt(m[2], 10) + "." + m[3];
  }

  function formatFullDate(dateStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || ""));
    if (!m) return String(dateStr || "");
    return m[1] + "." + m[2] + "." + m[3];
  }

  function formatSchedule(iso) {
    var t = Date.parse(iso);
    if (!Number.isFinite(t) || Date.now() >= t) return "";
    try {
      var parts = new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "numeric",
        day: "numeric",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(new Date(t));
      var pick = function (type) {
        var found = parts.find(function (p) { return p.type === type; });
        return found ? found.value : "";
      };
      var month = String(parseInt(pick("month"), 10));
      var day = String(parseInt(pick("day"), 10)).padStart(2, "0");
      var hour = pick("hour");
      if (hour === "24") hour = "00";
      return month + "." + day + "(" + pick("weekday") + ") " + hour + ":" + pick("minute") + " 공개 예정";
    } catch (err) {
      var d = new Date(t);
      return (d.getMonth() + 1) + "." + d.getDate() + " 공개 예정";
    }
  }

  var ARROW_SVG =
    '<svg class="arrow-ico" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5l7-7M6 4.5h5.5V10"/></svg>';
  var PLAY_SVG =
    '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 3.4v9.2L12.4 8 5.5 3.4Z"/></svg>';

  function externalLinkAttrs() {
    return ' target="_blank" rel="noopener noreferrer sponsored"';
  }

  function linkNumberPrefix(link) {
    var n = parseInt(link.num, 10);
    return Number.isFinite(n) && n > 0 ? n + "번 " : "";
  }

  // 다중 제품(links 배열)용: 제품마다 누를 수 있는 링크 버튼을 세로로 정돈
  function renderSpotlightLinks(item) {
    return (
      '<div class="cta-list" role="group" aria-label="제품별 쿠팡 링크">' +
      item.links
        .map(function (l) {
          return (
            '<a class="cta-item" href="' +
            esc(l.url) +
            '"' +
            externalLinkAttrs() +
            ' aria-label="' +
            esc(linkNumberPrefix(l) + l.label + " 쿠팡에서 보기") +
            '">' +
            '<span class="cta-item-num" aria-hidden="true">' +
            esc(l.num) +
            "</span>" +
            '<span class="cta-item-label">' +
            esc(l.label) +
            "</span>" +
            ARROW_SVG +
            "</a>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  /* ------------------------------------------------------------- data load */
  function loadProducts() {
    var canFetch = window.location.protocol !== "file:" && typeof window.fetch === "function";
    if (!canFetch) {
      return Promise.resolve(Array.isArray(window.SALIMPICK_PRODUCTS) ? window.SALIMPICK_PRODUCTS : []);
    }
    var url = DATA_URL + "?v=" + Date.now();
    return window
      .fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        if (Array.isArray(json)) return json;
        throw new Error("products.json 형식이 배열이 아닙니다");
      })
      .catch(function (err) {
        if (window.console && console.warn) {
          console.warn("[살림픽] products.json을 불러오지 못해 내장 데이터를 사용합니다.", err);
        }
        return Array.isArray(window.SALIMPICK_PRODUCTS) ? window.SALIMPICK_PRODUCTS : [];
      });
  }

  function normalizeItem(raw) {
    var item = Object.assign({}, raw);
    item.id = String(item.id || "");
    item.episode = String(item.episode || "");
    item.date = String(item.date || "");
    item.category = String(item.category || "").trim() || "생활";
    item.title = String(item.title || "");
    item.subtitle = String(item.subtitle || "");
    item.highlights = Array.isArray(item.highlights) ? item.highlights.map(String) : [];
    item.image = safeSrc(item.image);
    item.imageAlt = String(item.imageAlt || item.title || "");
    item.coupangUrl = safeUrl(item.coupangUrl);
    item.coupangLabel = String(item.coupangLabel || "").trim() || "쿠팡에서 자세히 보기";
    item.coupangNote = String(item.coupangNote || "");
    item.links = Array.isArray(item.links)
      ? item.links
          .map(function (l, idx) {
            l = l && typeof l === "object" ? l : {};
            var num = String(l.num || "").trim();
            if (!num) num = (idx + 1 < 10 ? "0" : "") + (idx + 1);
            return {
              num: num,
              label: String(l.label || l.name || "").trim(),
              url: safeUrl(l.url || l.href)
            };
          })
          .filter(function (l) { return l.url && l.label; })
      : [];
    item.youtubeUrl = safeUrl(item.youtubeUrl);
    item.youtubePublishAt = item.youtubePublishAt ? String(item.youtubePublishAt) : "";
    item.specNote = String(item.specNote || "");
    item.featured = item.featured === true;
    item.isCollection = item.isCollection === true;
    item._search = normalizeText(
      [
        item.episode,
        item.date,
        item.category,
        item.title,
        item.subtitle,
        item.highlights.join(" "),
        item.coupangLabel,
        item.links.map(function (l) { return l.label; }).join(" "),
        item.isCollection ? "모아보기 컬렉션 가이드" : "상품 픽"
      ].join(" ")
    );
    return item;
  }

  /* -------------------------------------------------------------- controls */
  function setupControls() {
    var controls = els.controls;
    var show = state.items.length >= 2;
    controls.hidden = !show;

    var categories = [];
    state.items.forEach(function (item) {
      if (item.category && categories.indexOf(item.category) === -1) categories.push(item.category);
    });

    var entries = [{ name: ALL, count: state.items.length }];
    categories.forEach(function (cat) {
      entries.push({
        name: cat,
        count: state.items.filter(function (i) { return i.category === cat; }).length
      });
    });

    els.chips.innerHTML = "";
    state.chipButtons = entries.map(function (entry) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.dataset.category = entry.name;
      btn.setAttribute("aria-pressed", entry.name === state.category ? "true" : "false");
      btn.innerHTML =
        "<span>" + esc(entry.name) + '</span><span class="chip-count" aria-hidden="true">' + entry.count + "</span>";
      btn.setAttribute(
        "aria-label",
        entry.name + " " + entry.count + "개" + (entry.name === ALL ? " 전체 보기" : " 필터")
      );
      btn.addEventListener("click", function () {
        state.category = entry.name;
        syncChipStates();
        render();
      });
      els.chips.appendChild(btn);
      return btn;
    });

    if (state.items.length < 2) {
      state.category = ALL;
      state.query = "";
    }
  }

  function syncChipStates() {
    state.chipButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.category === state.category ? "true" : "false");
    });
  }

  function syncSearchClear() {
    els.searchClear.hidden = state.query.length === 0;
  }

  function resetFilters() {
    state.category = ALL;
    state.query = "";
    els.searchInput.value = "";
    syncChipStates();
    syncSearchClear();
    render();
  }

  /* --------------------------------------------------------------- render */
  function matches(item) {
    if (state.category !== ALL && item.category !== state.category) return false;
    var q = normalizeText(state.query);
    if (!q) return true;
    return item._search.indexOf(q) !== -1;
  }

  function renderSpotlight(item) {
    var wrap = els.spotlight;
    if (!item) {
      wrap.hidden = true;
      wrap.innerHTML = "";
      return;
    }
    wrap.hidden = false;

    var img = item.image
      ? '<img src="' + esc(item.image) + '" alt="' + esc(item.imageAlt) + '" width="640" height="550" fetchpriority="high" decoding="async">'
      : "";
    var highlights = item.highlights.length
      ? '<ul class="hl-row" aria-label="핵심 포인트">' +
        item.highlights
          .map(function (h) { return '<li class="hl">' + esc(h) + "</li>"; })
          .join("") +
        "</ul>"
      : "";
    var specNote = item.specNote ? '<p class="spec-note">' + esc(item.specNote) + "</p>" : "";
    var cta = item.links.length
      ? renderSpotlightLinks(item)
      : item.coupangUrl
      ? '<div class="cta-row"><a class="cta-primary" href="' +
        esc(item.coupangUrl) +
        '"' +
        externalLinkAttrs() +
        "><span>" +
        esc(item.coupangLabel) +
        "</span>" +
        ARROW_SVG +
        "</a></div>"
      : "";

    var schedule = formatSchedule(item.youtubePublishAt);
    var videoLink = item.youtubeUrl
      ? '<a class="video-link" href="' +
        esc(item.youtubeUrl) +
        '"' +
        externalLinkAttrs() +
        ">" +
        PLAY_SVG +
        "<span>쇼츠 영상 보기</span></a>"
      : "";
    var scheduleNote = schedule ? '<span class="schedule-note">' + esc(schedule) + "</span>" : "";
    var secondary =
      videoLink || scheduleNote
        ? '<div class="spot-secondary">' + videoLink + scheduleNote + "</div>"
        : "";
    var collectionNote = item.coupangNote
      ? '<p class="spec-note">' + esc(item.coupangNote) + "</p>"
      : "";

    wrap.innerHTML =
      '<article class="spot-card" aria-labelledby="spot-title">' +
      '  <div class="spot-media">' +
      img +
      '    <div class="spot-media-badges">' +
      '      <span class="spot-badge"><span class="star" aria-hidden="true">✦</span> 오늘의 픽</span>' +
      "    </div>" +
      "  </div>" +
      '  <div class="spot-body">' +
      '    <div class="spot-meta">' +
      '      <span class="ep">' + esc(item.episode) + "</span>" +
      '      <span class="sep" aria-hidden="true">●</span>' +
      '      <time datetime="' + esc(item.date) + '">' + esc(formatShortDate(item.date)) + "</time>" +
      '      <span class="sep" aria-hidden="true">●</span>' +
      "      <span>" + esc(item.category) + "</span>" +
      '      <span class="ad-mini" title="쿠팡 파트너스 광고">AD</span>' +
      "    </div>" +
      '    <h2 class="spot-title" id="spot-title">' + esc(item.title) + "</h2>" +
      (item.subtitle ? '    <p class="spot-sub">' + esc(item.subtitle) + "</p>" : "") +
      highlights +
      specNote +
      collectionNote +
      cta +
      secondary +
      "  </div>" +
      "</article>";
  }

  function renderCard(item) {
    var img = item.image
      ? '<img src="' + esc(item.image) + '" alt="' + esc(item.imageAlt) + '" width="116" height="116" loading="lazy" decoding="async">'
      : "";
    var collectionTag = item.isCollection ? '<span class="collection-tag">모아보기</span>' : "";
    var tags = item.highlights.length
      ? '<div class="pick-tags">' +
        item.highlights
          .map(function (h) { return '<span class="tag">' + esc(h) + "</span>"; })
          .join("") +
        "</div>"
      : "";
    var cta = item.links.length
      ? '<div class="pick-links" role="group" aria-label="제품별 쿠팡 링크">' +
        item.links
          .map(function (l) {
            return (
              '<a class="cta-compact" href="' +
              esc(l.url) +
              '"' +
              externalLinkAttrs() +
              ' aria-label="' +
              esc(linkNumberPrefix(l) + l.label + " 쿠팡에서 보기") +
              '"><span>' +
              esc(l.num + " " + l.label) +
              "</span>" +
              ARROW_SVG +
              "</a>"
            );
          })
          .join("") +
        "</div>"
      : item.coupangUrl
      ? '<a class="cta-compact" href="' +
        esc(item.coupangUrl) +
        '"' +
        externalLinkAttrs() +
        "><span>" +
        esc(item.coupangLabel) +
        "</span>" +
        ARROW_SVG +
        "</a>"
      : "";
    var schedule = formatSchedule(item.youtubePublishAt);
    var video = item.youtubeUrl
      ? '<a class="pick-video" href="' +
        esc(item.youtubeUrl) +
        '"' +
        externalLinkAttrs() +
        ">" +
        PLAY_SVG +
        "<span>쇼츠 보기</span></a>"
      : "";
    var scheduleNote = schedule
      ? '<span class="schedule-note">' + esc(schedule) + "</span>"
      : "";
    var note = item.coupangNote ? '<p class="pick-note">' + esc(item.coupangNote) + "</p>" : "";

    return (
      '<article class="pick-card" aria-labelledby="pick-title-' +
      esc(item.id) +
      '">' +
      '  <div class="pick-thumb">' +
      img +
      collectionTag +
      "  </div>" +
      '  <div class="pick-body">' +
      '    <div class="pick-meta">' +
      '      <span class="ep">' + esc(item.episode) + "</span>" +
      '      <span class="sep" aria-hidden="true">●</span>' +
      '      <time datetime="' + esc(item.date) + '">' + esc(formatShortDate(item.date)) + "</time>" +
      '      <span class="sep" aria-hidden="true">●</span>' +
      "      <span>" + esc(item.category) + "</span>" +
      '      <span class="ad-mini" title="쿠팡 파트너스 광고">AD</span>' +
      "    </div>" +
      '    <h3 class="pick-title" id="pick-title-' + esc(item.id) + '">' + esc(item.title) + "</h3>" +
      (item.subtitle ? '    <p class="pick-sub">' + esc(item.subtitle) + "</p>" : "") +
      tags +
      '    <div class="pick-actions">' + cta + video + scheduleNote + "</div>" +
      note +
      "  </div>" +
      "</article>"
    );
  }

  function render() {
    var filtered = state.items.filter(matches);
    var isFiltering = state.category !== ALL || normalizeText(state.query).length > 0;

    var spotItem = null;
    for (var i = 0; i < filtered.length; i++) {
      if (filtered[i].featured) { spotItem = filtered[i]; break; }
    }
    var listItems = filtered.filter(function (item) { return item !== spotItem; });

    renderSpotlight(spotItem);

    // 리스트
    if (filtered.length === 0) {
      els.list.innerHTML = "";
      els.list.hidden = true;
    } else if (listItems.length === 0) {
      els.list.hidden = false;
      els.list.innerHTML =
        '<p class="list-note">' + (spotItem ? "조건에 맞는 다른 픽은 아직 없어요." : "") + "</p>";
      if (!spotItem) els.list.hidden = true;
    } else {
      els.list.hidden = false;
      els.list.innerHTML = listItems.map(renderCard).join("");
    }

    // 빈 상태
    if (state.items.length === 0) {
      els.empty.hidden = false;
      els.emptyTitle.textContent = "상품을 불러오지 못했어요";
      els.emptySub.textContent = "잠시 후 다시 확인해 주세요.";
      els.emptyReset.hidden = true;
      els.count.textContent = "";
    } else if (filtered.length === 0) {
      els.empty.hidden = false;
      els.emptyTitle.textContent = "조건에 맞는 픽이 없어요";
      els.emptySub.textContent = "다른 키워드로 찾아보거나 필터를 초기화해 주세요.";
      els.emptyReset.hidden = false;
      els.count.textContent = "0개 결과";
    } else {
      els.empty.hidden = true;
      els.count.textContent = isFiltering ? filtered.length + "개 결과" : "총 " + state.items.length + "편";
    }

    // 푸터 최근 업데이트
    if (els.updatedAt) {
      var dates = state.items
        .map(function (i) { return i.date; })
        .filter(Boolean)
        .sort();
      var latest = dates[dates.length - 1];
      els.updatedAt.textContent = latest ? "최근 업데이트 " + formatFullDate(latest) : "";
    }
  }

  /* ----------------------------------------------------------------- init */
  function init() {
    els = {
      spotlight: document.getElementById("spotlight"),
      controls: document.getElementById("controls"),
      searchInput: document.getElementById("search-input"),
      searchClear: document.getElementById("search-clear"),
      chips: document.getElementById("chips"),
      list: document.getElementById("pick-list"),
      empty: document.getElementById("empty"),
      emptyTitle: document.querySelector("#empty .empty-title"),
      emptySub: document.querySelector("#empty .empty-sub"),
      emptyReset: document.getElementById("empty-reset"),
      count: document.getElementById("result-count"),
      updatedAt: document.getElementById("updated-at")
    };

    // 검색 이벤트
    els.searchInput.addEventListener("input", function () {
      state.query = els.searchInput.value;
      syncSearchClear();
      render();
    });
    els.searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && els.searchInput.value) {
        els.searchInput.value = "";
        state.query = "";
        syncSearchClear();
        render();
      }
    });
    els.searchClear.addEventListener("click", function () {
      els.searchInput.value = "";
      state.query = "";
      syncSearchClear();
      render();
      els.searchInput.focus();
    });
    els.emptyReset.addEventListener("click", resetFilters);

    loadProducts().then(function (raw) {
      state.items = sortItems(raw.map(normalizeItem).filter(function (i) { return i.title; }));
      setupControls();
      syncSearchClear();
      render();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
