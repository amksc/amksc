/* 더행복한교회 — 화면 동작
   내용 수정은 data/content.js 에서 합니다. 이 파일은 보통 건드릴 필요가 없습니다.
   메뉴(탭)를 추가·삭제하려면 아래 PAGES 목록만 고치면 모든 페이지에 반영됩니다. */
(function () {
  "use strict";

  var PAGES = [
    { id: "about",     name: "교회 소개",  href: "about.html" },
    { id: "worship",   name: "예배 안내",  href: "worship.html" },
    { id: "sermon",    name: "주일 설교",  href: "sermon.html" },
    { id: "praise",    name: "찬양",       href: "praise.html" },
    { id: "news",      name: "교회 소식",  href: "news.html" },
    { id: "board",     name: "게시판",     href: "board.html" },
    { id: "giving",    name: "헌금/후원",  href: "giving.html" },
    { id: "instagram", name: "인스타그램", href: "instagram.html" },
    { id: "contact",   name: "연락처",     href: "contact.html" }
  ];

  var S = window.SITE || {};
  var C = S.church || {};
  var current = document.body.getAttribute("data-page") || "";

  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  // http(s), mailto, tel, 또는 사이트 안의 상대 경로만 링크로 허용
  var safeUrl = function (u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return "";
    return u;
  };
  var fmtDate = function (d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || "");
    return m ? m[1] + "." + m[2] + "." + m[3] : (d || "");
  };
  var setHTML = function (id, h) { var el = $(id); if (el) el.innerHTML = h; return el; };
  var setText = function (id, t) { var el = $(id); if (el) el.textContent = t || ""; return el; };

  var address = C.address || [];
  var addressQuery = encodeURIComponent(address.join(", "));
  var igUrl = "https://www.instagram.com/" + (C.instagram || "") + "/";

  /* ---------- 상단 메뉴 ---------- */
  var header = $("site-header");
  if (header) {
    header.innerHTML =
      '<div class="wrap top-in">' +
        '<a class="brand" href="index.html" aria-label="' + esc(C.name) + ' 홈">' +
          '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="currentColor"/><path d="M14 6h4v6h6v4h-6v10h-4V16H8v-4h6z" fill="#fff"/></svg>' +
          "<span>" + esc(C.name) + "</span></a>" +
        '<nav class="tabs" aria-label="주요 메뉴">' +
          PAGES.map(function (p) {
            return '<a href="' + p.href + '"' + (p.id === current ? ' class="on" aria-current="page"' : "") + ">" + esc(p.name) + "</a>";
          }).join("") +
        "</nav>" +
        '<div class="acct-box" id="account"></div>' +
      "</div>";
    var on = header.querySelector(".tabs .on");
    var nav = header.querySelector(".tabs");
    if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - nav.clientWidth / 2 + on.clientWidth / 2;
  }

  /* ---------- 하단 ---------- */
  var footer = $("site-footer");
  if (footer) {
    footer.innerHTML =
      '<div class="wrap foot-in">' +
        "<div><strong>" + esc(C.name) + "</strong><span>" + esc(C.nameEn) + "</span></div>" +
        "<div><span>" + esc(address.join(", ")) + "</span>" +
          (C.worship || []).map(function (w) { return "<span>" + esc(w.label) + " " + esc(w.time.replace(/^주일\s*/, "")) + "</span>"; }).join("") + "</div>" +
        '<div class="foot-links">' +
          '<a target="_blank" rel="noopener" href="' + esc(safeUrl(C.youtube)) + '">YouTube</a>' +
          '<a target="_blank" rel="noopener" href="' + esc(igUrl) + '">Instagram</a>' +
          '<a href="contact.html">연락처</a>' +
        "</div></div>" +
      '<p class="wrap copy">© ' + new Date().getFullYear() + " " + esc(C.name) + "</p>";
  }

  /* ---------- 교회 기본 정보 (여러 페이지 공통) ---------- */
  all("[data-worship]").forEach(function (el) {
    var h = (C.worship || []).map(function (w) {
      return "<div><dt>" + esc(w.label) + "</dt><dd>" + esc(w.time) + "</dd></div>";
    }).join("");
    if (el.hasAttribute("data-with-address")) {
      h += '<div class="place"><dt>장소</dt><dd>' + address.map(esc).join("<br>") + "</dd></div>";
    }
    el.innerHTML = h;
  });
  all("[data-address]").forEach(function (el) { el.innerHTML = address.map(esc).join("<br>"); });
  all("[data-directions]").forEach(function (el) { el.href = "https://www.google.com/maps/dir/?api=1&destination=" + addressQuery; });
  var map = $("map");
  if (map) map.src = "https://www.google.com/maps?q=" + addressQuery + "&z=15&hl=ko&output=embed";
  all("[data-zelle]").forEach(function (el) { el.textContent = C.zelle || ""; });
  all("[data-zelle-name]").forEach(function (el) {
    if (C.zelleName) { el.textContent = "받는 분: " + C.zelleName; el.hidden = false; }
  });
  all("[data-zelle-qr]").forEach(function (fig) {
    if (!C.zelleQr) return;
    fig.querySelector("img").src = C.zelleQr;
    fig.hidden = false;
  });
  all("[data-support-email]").forEach(function (el) { el.textContent = C.supportEmail || ""; });
  all("[data-support-mail]").forEach(function (el) {
    el.href = "mailto:" + (C.supportEmail || "") + "?subject=" + encodeURIComponent(C.name + " 후원 문의");
  });
  all("[data-youtube]").forEach(function (el) { el.href = safeUrl(C.youtube); });
  all("[data-instagram]").forEach(function (el) { el.href = igUrl; });
  all("[data-instagram-label]").forEach(function (el) { el.textContent = "@" + C.instagram + " 팔로우"; });

  /* ---------- 교회 소개 ---------- */
  var about = S.about || {};
  var pastor = about.pastor || {};
  var photo = $("pastor-photo");
  if (photo) {
    if (pastor.photo) {
      photo.src = pastor.photo;
      photo.alt = (pastor.name || "") + " " + (pastor.title || "");
    } else {
      // 사진이 없으면 이름 첫 글자
      $("pastor-figure").innerHTML = '<span class="pastor-initial" aria-hidden="true">' + esc((pastor.name || "").charAt(0)) + "</span>";
    }
  }
  setText("pastor-name", pastor.name);
  setText("pastor-role", [C.name, pastor.title].filter(Boolean).join(" "));

  // 약력: "아세아연합신학대학교 선교학 (B.A)" → 학교 이름 + 학위 표시
  var degreeItem = function (t) {
    var m = /^(.*?)\s*\(([A-Z][A-Za-z.]*)\)\s*(수료)?$/.exec(t);
    return m ? '<span class="ci">' + esc(m[1]) + '</span><span class="deg">' + esc(m[2] + (m[3] ? " " + m[3] : "")) + "</span>"
             : '<span class="ci">' + esc(t) + "</span>";
  };
  setHTML("pastor-career", (pastor.career || []).map(function (g) {
    var items = (g.items || []).map(function (it) {
      if (g.timeline) {
        var now = /^현재[,\s]*/.test(it);
        return '<li' + (now ? ' class="now"' : "") + ">" + (now ? '<span class="now-badge">현재</span>' : "") +
          '<span class="ci">' + esc(it.replace(/^현재[,\s]*/, "")) + "</span></li>";
      }
      return "<li>" + degreeItem(it) + "</li>";
    }).join("");
    return '<div class="career-row"><dt>' + esc(g.heading) + "</dt><dd><ul class=\"plain" + (g.timeline ? " timeline" : "") + "\">" + items + "</ul></dd></div>";
  }).join(""));

  // 인사말: \n 은 줄바꿈, 끝의 말씀은 따로 강조
  var verse = (about.greetingVerse || []).map(function (v) {
    var m = /^\s*[“"]?(.*?)[”"]?\s*\(([^()]+)\)\s*$/.exec(v);
    return m ? '<p><span class="vq">' + esc(m[1]) + '</span> <cite>' + esc(m[2]) + "</cite></p>" : "<p>" + esc(v) + "</p>";
  }).join("");
  setHTML("greeting", (about.greeting || []).map(function (p) { return "<p>" + esc(p).replace(/\n/g, " <br>") + "</p>"; }).join("") +
    (verse ? '<blockquote class="greeting-verse">' + verse + "</blockquote>" : ""));
  setHTML("vision", (about.vision || []).map(function (v) {
    return "<div><h3>" + esc(v.title) + "</h3><p>" + esc(v.text) + "</p></div>";
  }).join(""));

  /* ---------- 주일 설교 ---------- */
  var sermon = S.sermon || {};
  // 영상은 js/youtube.js 가 가장 최근 라이브 방송으로 채웁니다.
  setText("sermon-date", sermon.date);
  setText("sermon-title", sermon.title);
  setText("sermon-scripture", sermon.scripture);
  setText("sermon-preacher", sermon.preacher);

  /* ---------- 찬양 ---------- */
  var praise = S.praise || {};
  setText("praise-date", praise.date);
  var songs = praise.songs || [];
  setHTML("songs", songs.length ? songs.map(function (s) {
    var url = safeUrl(s.url) ||
      "https://www.youtube.com/results?search_query=" + encodeURIComponent((s.title + " " + (s.artist || "")).replace(/\(예시\)/g, "").trim());
    return '<li><span class="t">' + esc(s.title) + (s.artist ? "<small>" + esc(s.artist) + "</small>" : "") + "</span>" +
      '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(url) + '">유튜브에서 듣기</a></li>';
  }).join("") : '<li class="empty">이번 주 찬양 목록을 준비하고 있습니다.</li>');

  /* ---------- 교회 소식 ---------- */
  var news = S.news || [];
  setHTML("news-list", news.length ? news.map(function (n) {
    var link = safeUrl(n.link);
    return '<li><span class="date">' + esc(fmtDate(n.date)) + "</span>" +
      "<div><h3>" + (n.tag ? '<span class="tag">' + esc(n.tag) + "</span>" : "") + esc(n.title) + "</h3>" +
      (n.body ? "<p>" + esc(n.body) + "</p>" : "") + "</div>" +
      (link ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(link) + '">자세히 보기</a>' : "<span></span>") + "</li>";
  }).join("") : '<li class="empty">새 소식이 올라오면 이곳에 안내됩니다.</li>');
  // 첫 화면에는 최근 소식 3개만
  setHTML("home-news", news.length ? news.slice(0, 3).map(function (n) {
    return '<li><a href="news.html"><span class="date">' + esc(fmtDate(n.date)) + "</span>" +
      "<span>" + (n.tag ? '<span class="tag">' + esc(n.tag) + "</span>" : "") + esc(n.title) + "</span></a></li>";
  }).join("") : '<li class="empty">새 소식이 올라오면 이곳에 안내됩니다.</li>');

  /* ---------- 게시판 ---------- */
  var board = S.board || [];
  setHTML("board-list", board.length ? board.map(function (b) {
    var file = safeUrl(b.file);
    return '<li><span class="date">' + esc(fmtDate(b.date)) + "</span>" +
      "<div><h3>" + esc(b.title) + "</h3>" + (b.desc ? "<p>" + esc(b.desc) + "</p>" : "") + "</div>" +
      (file ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + esc(file) + '">파일 내려받기</a>'
            : '<span class="soon">준비 중</span>') + "</li>";
  }).join("") : '<li class="empty">자료가 올라오면 이곳에서 내려받을 수 있습니다.</li>');

  /* ---------- 헌금/후원 감사 인사 ---------- */
  var thanks = S.givingThanks || {};
  setHTML("giving-thanks", (thanks.lines || []).length
    ? (thanks.lines || []).map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
      (thanks.sign ? '<p class="thanks-sign">' + esc(thanks.sign) + "</p>" : "")
    : "");

  /* ---------- 연락처 ---------- */
  setHTML("contacts", (S.contacts || []).map(function (c) {
    var ways = [];
    if (c.phone) ways.push('<a href="tel:' + esc(c.phone.replace(/[^\d+]/g, "")) + '">' + esc(c.phone) + "</a>");
    if (c.email) ways.push('<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>");
    return '<li><div class="role">' + esc(c.role) + '</div><div class="name">' + esc(c.name || "추후 안내") + "</div>" +
      '<div class="ways">' + (ways.length ? ways.join("") : "연락처는 곧 안내됩니다.") + "</div></li>";
  }).join(""));

  /* ---------- 인스타그램 ---------- */
  var insta = $("insta");
  if (insta) {
    var posts = ((S.instagram || {}).posts || []).map(safeUrl).filter(Boolean);
    if (posts.length) {
      insta.classList.add("posts");
      insta.innerHTML = posts.map(function (p) {
        return '<blockquote class="instagram-media" data-instgrm-permalink="' + esc(p) + '" data-instgrm-version="14"><a href="' + esc(p) + '">인스타그램에서 보기</a></blockquote>';
      }).join("");
      var s = document.createElement("script");
      s.async = true; s.src = "https://www.instagram.com/embed.js";
      document.body.appendChild(s);
    } else {
      insta.innerHTML = '<iframe class="profile" loading="lazy" title="' + esc(C.name) + ' 인스타그램 최근 게시물" src="' + esc(igUrl) + 'embed/"></iframe>';
    }
  }

  /* ---------- 계정 복사 버튼 ---------- */
  all("[data-copy-zelle]").forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      var text = C.zelle || "";
      var done = function () { btn.textContent = "복사했습니다"; setTimeout(function () { btn.textContent = label; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { window.prompt("아래 계정을 복사하세요", text); });
      } else {
        window.prompt("아래 계정을 복사하세요", text);
      }
    });
  });
})();
