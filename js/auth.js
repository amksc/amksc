/* 더행복한교회 — 로그인 상태 관리
   모든 페이지에서 상단 오른쪽에 로그인/로그아웃을 표시합니다.
   js/config.js 가 비어 있으면 아무것도 하지 않습니다. */
(function () {
  "use strict";

  var cfg = window.SUPABASE_CONFIG || {};
  var configured = !!(cfg.url && cfg.key);
  var resolveReady;

  var Church = window.Church = {
    configured: configured,
    sb: null,
    user: null,
    profile: null,
    recovery: /type=recovery/.test(location.hash)   // 비밀번호 재설정 메일의 링크로 들어온 경우
  };
  Church.ready = new Promise(function (r) { resolveReady = r; });

  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  function renderAccount() {
    var box = document.getElementById("account");
    if (!box) return;
    if (!Church.configured) { box.remove(); return; }
    if (!Church.user) {
      box.innerHTML = '<a class="acct-link" href="login.html">로그인</a>';
      return;
    }
    var p = Church.profile || {};
    box.innerHTML =
      (p.is_admin ? '<a class="acct-link" href="admin.html">회원 관리</a>' : "") +
      '<span class="acct-name">' + esc(p.name || "회원") + " 님</span>" +
      '<button type="button" class="acct-link" id="logout">로그아웃</button>';
    document.getElementById("logout").addEventListener("click", function () {
      Church.sb.auth.signOut().then(function () { location.href = "index.html"; });
    });
  }

  Church.loadProfile = function () {
    if (!Church.user) { Church.profile = null; return Promise.resolve(null); }
    return Church.sb.from("profiles")
      .select("id, name, email, status, is_admin, created_at")
      .eq("id", Church.user.id)
      .maybeSingle()
      .then(function (r) { Church.profile = r.data || null; return Church.profile; });
  };

  if (!configured) { renderAccount(); resolveReady(Church); return; }

  var s = document.createElement("script");
  s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js";
  s.onload = init;
  s.onerror = function () { Church.configured = false; Church.loadError = true; renderAccount(); resolveReady(Church); };
  document.head.appendChild(s);

  function init() {
    Church.sb = window.supabase.createClient(cfg.url, cfg.key);
    Church.sb.auth.onAuthStateChange(function (event) {
      if (event === "PASSWORD_RECOVERY") {
        Church.recovery = true;
        document.dispatchEvent(new Event("church:recovery"));
      }
    });
    Church.sb.auth.getSession()
      .then(function (res) {
        Church.user = res.data.session ? res.data.session.user : null;
        return Church.loadProfile();
      })
      .catch(function () { Church.user = null; Church.profile = null; })
      .then(function () { renderAccount(); resolveReady(Church); });
  }
})();
