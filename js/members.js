/* 더행복한교회 — 회원 게시판
   게시판 목록 · 글 보기 · 글쓰기 · 로그인/회원가입 · 회원 관리 화면의 동작입니다.
   보통 건드릴 필요가 없습니다. 첨부 파일 규칙만 아래에서 바꿀 수 있습니다. */
(function () {
  "use strict";

  /* ---------- 첨부 파일 규칙 ----------
     크기를 바꾸면 supabase/setup.sql 의 file_size_limit 도 같이 바꿔 주세요. */
  var MAX_FILES = 5;
  var MAX_SIZE_MB = 20;
  var BUCKET = "board-files";
  var PAGE_SIZE = 20;
  var TYPES = {
    pdf: "application/pdf",
    jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    hwp: "application/x-hwp", hwpx: "application/vnd.hancom.hwpx",
    zip: "application/zip",
    txt: "text/plain"
  };

  // 글 본문에 바로 보여 줄 사진 형식 (나머지는 '첨부 파일' 목록에 내려받기로 표시)
  var PHOTO = { jpg: 1, jpeg: 1, png: 1, gif: 1, webp: 1 };

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var fmtDate = function (iso, withTime) {
    var d = new Date(iso);
    if (isNaN(d)) return "";
    var s = d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate());
    return withTime ? s + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) : s;
  };
  var fmtSize = function (b) {
    if (b >= 1048576) return (b / 1048576).toFixed(1) + "MB";
    if (b >= 1024) return Math.round(b / 1024) + "KB";
    return b + "B";
  };
  var extOf = function (name) {
    var m = /\.([a-z0-9]+)$/i.exec(name || "");
    return m ? m[1].toLowerCase() : "";
  };
  var notice = function (html, kind) {
    return '<div class="notice' + (kind ? " " + kind : "") + '">' + html + "</div>";
  };
  // 사이트 안의 페이지로만 돌아가도록 (다른 사이트로 보내는 링크 방지)
  var safeNext = function (v) {
    return /^[a-z-]+\.html(\?[a-z0-9=&_-]*)?$/i.test(v || "") ? v : "board.html";
  };

  // Supabase 오류 메시지를 한국어로
  function errText(err) {
    var m = String((err && (err.message || err.error_description)) || err || "");
    if (/[가-힣]/.test(m)) return m;   // 데이터베이스 함수가 보낸 한국어 안내는 그대로
    var map = [
      [/invalid login credentials/i, "이메일 또는 비밀번호가 맞지 않습니다."],
      [/user already registered|already been registered/i, "이미 가입된 이메일입니다. 로그인해 주세요."],
      [/password should be at least|weak password/i, "비밀번호를 8자 이상으로 정해 주세요."],
      [/unable to validate email|invalid email|email address .* is invalid/i, "이메일 주소를 다시 확인해 주세요."],
      [/email not confirmed/i, "가입 확인 메일의 링크를 먼저 눌러 주세요."],
      [/rate limit|too many requests/i, "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."],
      [/email address not authorized|error sending/i, "메일을 보내지 못했습니다. 관리자에게 문의해 주세요."],
      [/row-level security|permission denied/i, "권한이 없습니다. 승인된 회원만 할 수 있습니다."],
      [/payload too large|exceeded the maximum allowed size|entity too large/i, "파일이 너무 큽니다. 파일 하나는 " + MAX_SIZE_MB + "MB까지 올릴 수 있습니다."],
      [/mime type|invalid_mime_type/i, "올릴 수 없는 파일 형식입니다."],
      [/failed to fetch|network/i, "인터넷 연결을 확인한 뒤 다시 시도해 주세요."],
      [/same as the old password|should be different/i, "이전과 다른 비밀번호를 입력해 주세요."]
    ];
    for (var i = 0; i < map.length; i++) if (map[i][0].test(m)) return map[i][1];
    return m ? "문제가 생겼습니다: " + m : "문제가 생겼습니다. 다시 시도해 주세요.";
  }

  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || "처리 중"; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }

  // 권한: 총 관리자(is_owner)는 관리자 권한도 모두 가짐
  function isApproved(p) { return !!(p && p.status === "approved"); }
  function isOwner(p) { return isApproved(p) && !!p.is_owner; }
  function isAdmin(p) { return isApproved(p) && !!(p.is_admin || p.is_owner); }

  // 게시판 종류: 이름, 목록 페이지, 누가 쓸 수 있는지
  var BOARDS = {
    members:   { name: "회원 게시판", list: "board.html", ownerOnly: false, write: "글쓰기" },
    resources: { name: "교회 자료실", list: "board.html", ownerOnly: true,  write: "자료 올리기" },
    news:      { name: "교회 소식",   list: "news.html",  ownerOnly: true,  write: "소식 올리기" }
  };
  // 글 속의 http(s) 주소를 누를 수 있는 링크로 (이미 esc() 된 글자에 사용)
  function linkify(escaped) {
    return escaped.replace(/https?:\/\/[^\s<]+/g, function (u) {
      var tail = (/[.,)\]]+$/.exec(u) || [""])[0];
      u = u.slice(0, u.length - tail.length);
      return '<a href="' + u + '" target="_blank" rel="noopener nofollow">' + u + "</a>" + tail;
    });
  }

  // 상단 메뉴에서 지금 보고 있는 게시판 탭을 표시 (글쓰기·글 보기 페이지는 어느 게시판인지에 따라 다름)
  function markTab(href) {
    Array.prototype.forEach.call(document.querySelectorAll(".tabs a"), function (a) {
      var on = a.getAttribute("href") === href;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  var NOT_READY = notice("회원 게시판은 준비 중입니다. 조금만 기다려 주세요.");

  window.Church.ready.then(function (C) {
    if ($("member-board")) boardPage(C);
    if ($("news-board")) newsPage(C);
    if ($("post-view")) postPage(C);
    if ($("write-form")) writePage(C);
    if ($("auth-box")) loginPage(C);
    if ($("admin-box")) adminPage(C);
  });

  /* =====================================================================
     게시판 목록 (board.html)
     ===================================================================== */
  function boardPage(C) {
    if (!C.configured) {
      $("member-board").innerHTML = NOT_READY;
      if ($("resource-board")) $("resource-board").innerHTML = NOT_READY;
      return;
    }
    var p = C.profile;

    // 교회 자료실: 총 관리자에게만 '자료 올리기'
    var rbar = $("resource-bar");
    if (rbar && isOwner(p)) {
      rbar.innerHTML = "<p>교회 자료실은 총 관리자만 올릴 수 있습니다.</p>" +
        '<span class="bar-actions"><a class="btn" href="write.html?board=resources">자료 올리기</a></span>';
      rbar.hidden = false;
    }

    // 회원 게시판: 로그인·승인 상태에 따라
    var bar = $("write-bar");
    if (!C.user) {
      bar.innerHTML = "<p>로그인하면 글을 쓸 수 있습니다. 처음이시면 회원가입 후 관리자 승인을 받아 주세요.</p>" +
        '<span class="bar-actions"><a class="btn ghost" href="login.html#signup">회원가입</a><a class="btn" href="login.html?next=board.html">로그인</a></span>';
    } else if (p && p.status === "approved") {
      bar.innerHTML = "<p>" + esc(p.name) + " 님, 나누고 싶은 소식이나 사진을 올려 주세요.</p>" +
        '<span class="bar-actions"><a class="btn" href="write.html">글쓰기</a></span>';
    } else if (p && p.status === "rejected") {
      bar.innerHTML = "<p>글쓰기 권한이 없습니다. 궁금한 점은 교회 담당자에게 문의해 주세요.</p>";
    } else {
      bar.innerHTML = "<p>가입 신청이 접수되었습니다. 관리자 승인 후 글을 쓸 수 있습니다.</p>";
    }

    postList(C, "resources", $("resource-list"), $("more-resources"), "아직 올라온 자료가 없습니다.", false);
    postList(C, "members", $("post-list"), $("more-posts"), "아직 올라온 글이 없습니다.", true);
  }

  // 게시판 목록 (board: "members" 회원 게시판 / "resources" 교회 자료실)
  function postList(C, board, list, more, emptyText, showAuthor) {
    if (!list) return;
    var offset = 0;
    function load() {
      busy(more, true, "불러오는 중");
      C.sb.from("posts")
        .select("id, title, author_name, created_at, post_files(count)")
        .eq("board", board)
        .order("created_at", { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1)
        .then(function (r) {
          busy(more, false);
          if (r.error) {
            if (window.console) console.warn("[게시판] 목록을 불러오지 못했습니다:", r.error.message);
            list.innerHTML = '<li class="empty">글 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</li>';
            more.hidden = true; return;
          }
          var rows = r.data || [];
          if (offset === 0 && !rows.length) list.innerHTML = '<li class="empty">' + emptyText + "</li>";
          list.insertAdjacentHTML("beforeend", rows.map(function (x) {
            var n = (x.post_files && x.post_files[0] && x.post_files[0].count) || 0;
            return '<li><a href="post.html?id=' + x.id + '">' +
              '<span class="pt">' + esc(x.title) + (n ? ' <span class="clip">첨부 ' + n + "</span>" : "") + "</span>" +
              '<span class="pm">' + (showAuthor ? esc(x.author_name) : "") + '</span><span class="date">' + fmtDate(x.created_at) + "</span></a></li>";
          }).join(""));
          offset += rows.length;
          more.hidden = rows.length < PAGE_SIZE;
        });
    }
    more.addEventListener("click", load);
    load();
  }

  /* =====================================================================
     교회 소식 (news.html) — 총 관리자가 올림
     ===================================================================== */
  function newsPage(C) {
    var box = $("news-board"), list = $("news-posts"), more = $("more-news");
    if (!C.configured) { box.innerHTML = NOT_READY; return; }
    var bar = $("news-bar");
    if (isOwner(C.profile)) {
      bar.innerHTML = "<p>교회 소식은 총 관리자만 올릴 수 있습니다.</p>" +
        '<span class="bar-actions"><a class="btn" href="write.html?board=news">소식 올리기</a></span>';
      bar.hidden = false;
    }
    var offset = 0;
    function load() {
      busy(more, true, "불러오는 중");
      C.sb.from("posts")
        .select("id, title, body, tag, created_at, post_files(count)")
        .eq("board", "news")
        .order("created_at", { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1)
        .then(function (r) {
          busy(more, false);
          if (r.error) {
            if (window.console) console.warn("[교회 소식] 목록을 불러오지 못했습니다:", r.error.message);
            list.innerHTML = '<li class="empty">소식을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</li>';
            more.hidden = true; return;
          }
          var rows = r.data || [];
          if (offset === 0) list.innerHTML = rows.length ? "" : '<li class="empty">새 소식이 올라오면 이곳에 안내됩니다.</li>';
          list.insertAdjacentHTML("beforeend", rows.map(function (x) {
            var n = (x.post_files && x.post_files[0] && x.post_files[0].count) || 0;
            var excerpt = String(x.body || "").replace(/\s+/g, " ").trim();
            if (excerpt.length > 110) excerpt = excerpt.slice(0, 110) + "…";
            return '<li><a class="news-item" href="post.html?id=' + x.id + '">' +
              '<span class="date">' + fmtDate(x.created_at) + "</span>" +
              '<span class="news-main"><span class="news-title">' + (x.tag ? '<span class="tag">' + esc(x.tag) + "</span>" : "") + esc(x.title) +
                (n ? ' <span class="clip">첨부 ' + n + "</span>" : "") + "</span>" +
                (excerpt ? '<span class="news-excerpt">' + esc(excerpt) + "</span>" : "") + "</span></a></li>";
          }).join(""));
          offset += rows.length;
          more.hidden = rows.length < PAGE_SIZE;
        });
    }
    more.addEventListener("click", load);
    load();
  }

  /* =====================================================================
     글 보기 (post.html?id=...)
     ===================================================================== */
  function postPage(C) {
    var box = $("post-view");
    if (!C.configured) { box.innerHTML = NOT_READY; return; }
    var id = parseInt(new URLSearchParams(location.search).get("id"), 10);
    if (!id) { box.innerHTML = notice('글을 찾을 수 없습니다. <a href="board.html">게시판으로 돌아가기</a>'); return; }

    C.sb.from("posts")
      .select("*, post_files(id, path, name, size)")
      .eq("id", id)
      .maybeSingle()
      .then(function (r) {
        if (r.error || !r.data) { box.innerHTML = notice('글을 찾을 수 없습니다. 삭제되었을 수 있습니다. <a href="board.html">게시판으로 돌아가기</a>'); return; }
        var post = r.data;
        var files = post.post_files || [];
        var photos = files.filter(function (f) { return PHOTO[extOf(f.name)]; });
        var docs = files.filter(function (f) { return !PHOTO[extOf(f.name)]; });
        var bucket = C.sb.storage.from(BUCKET);
        var kind = BOARDS[post.board] || BOARDS.members;
        markTab(kind.list);
        var canDelete = !!C.user && (kind.ownerOnly
          ? isOwner(C.profile)
          : (post.author_id === C.user.id || isAdmin(C.profile)));
        document.title = post.title + " | 더행복한교회";

        box.innerHTML =
          '<header class="post-head"><p class="post-board"><a href="' + kind.list + '">' + kind.name + "</a>" +
            (post.tag ? ' <span class="tag">' + esc(post.tag) + "</span>" : "") + "</p><h2>" + esc(post.title) + "</h2>" +
            '<p class="post-meta"><span>' + esc(post.author_name) + "</span><span>" + fmtDate(post.created_at, true) + "</span></p></header>" +
          (post.body ? '<div class="post-body">' + linkify(esc(post.body)) + "</div>" : "") +
          (photos.length ? '<div class="post-photos">' + photos.map(function (f) {
            var src = bucket.getPublicUrl(f.path).data.publicUrl;
            return '<a href="' + esc(src) + '" target="_blank" rel="noopener"><img src="' + esc(src) + '" alt="' + esc(f.name) + '" loading="lazy"></a>';
          }).join("") + "</div>" : "") +
          (docs.length ? '<h3 class="sub">첨부 파일</h3><ul class="plain file-list">' + docs.map(function (f) {
            var url = bucket.getPublicUrl(f.path, { download: f.name }).data.publicUrl;
            return '<li><span class="fn">' + esc(f.name) + '</span><span class="fs">' + fmtSize(f.size) + "</span>" +
              '<a class="btn ghost" href="' + esc(url) + '">내려받기</a></li>';
          }).join("") + "</ul>" : "") +
          '<div class="post-actions"><a class="btn ghost" href="' + kind.list + '">목록으로</a>' +
            (canDelete ? '<button type="button" class="btn danger" id="delete-post">글 삭제</button>' : "") + "</div>" +
          '<p class="form-msg" id="post-msg" role="status"></p>';

        var del = $("delete-post");
        if (del) del.addEventListener("click", function () {
          if (!window.confirm("이 글과 첨부 파일을 삭제할까요? 삭제한 글은 되돌릴 수 없습니다.")) return;
          busy(del, true, "삭제 중");
          var paths = files.map(function (f) { return f.path; });
          var removeFiles = paths.length ? C.sb.storage.from(BUCKET).remove(paths) : Promise.resolve({});
          removeFiles
            .then(function () { return C.sb.from("posts").delete().eq("id", post.id).select("id"); })
            .then(function (d) {
              if (d.error || !d.data || !d.data.length) throw d.error || new Error("permission denied");
              location.href = kind.list;
            })
            .catch(function (e) { busy(del, false); $("post-msg").textContent = errText(e); });
        });
      });
  }

  /* =====================================================================
     글쓰기 (write.html)
     ===================================================================== */
  function writePage(C) {
    var form = $("write-form"), gate = $("write-gate");
    var asked = new URLSearchParams(location.search).get("board");
    var board = BOARDS[asked] ? asked : "members", kind = BOARDS[board];
    markTab(kind.list);
    if (board !== "members") {
      var h1 = document.querySelector(".page-hero h1"), lead = document.querySelector(".page-hero p");
      if (h1) h1.textContent = kind.write;
      if (lead) lead.textContent = kind.name + "에 올릴 글입니다. 총 관리자만 올릴 수 있습니다.";
      document.title = kind.write + " | 더행복한교회";
    }
    if ($("w-tag-wrap")) $("w-tag-wrap").hidden = board !== "news";
    var cancel = form.querySelector(".form-actions a");
    if (cancel) cancel.href = kind.list;
    if (!C.configured) { gate.innerHTML = NOT_READY; return; }
    if (!C.user) { location.replace("login.html?next=" + encodeURIComponent("write.html" + (board !== "members" ? "?board=" + board : ""))); return; }
    var p = C.profile;
    if (kind.ownerOnly && !isOwner(p)) {
      gate.innerHTML = notice(kind.name + '은 총 관리자만 올릴 수 있습니다. <a href="write.html">회원 게시판에 글쓰기</a>');
      return;
    }
    if (!p || p.status !== "approved") {
      gate.innerHTML = notice(p && p.status === "rejected"
        ? "글쓰기 권한이 없습니다. 궁금한 점은 교회 담당자에게 문의해 주세요."
        : "가입 신청이 접수되었습니다. 관리자 승인 후 글을 쓸 수 있습니다.");
      return;
    }
    form.hidden = false;

    var input = $("w-files"), picked = $("w-picked"), msg = $("w-msg"), btn = $("w-submit");
    // heic 를 선택창 목록에서 빼면 아이폰이 사진을 JPG로 바꿔서 올려 줍니다. (HEIC는 대부분 브라우저에서 안 보임)
    var accept = Object.keys(TYPES).filter(function (e) { return e !== "heic"; }).map(function (e) { return "." + e; }).join(",");
    input.setAttribute("accept", accept);
    $("w-file-help").textContent = "사진과 파일을 합쳐 " + MAX_FILES + "개까지, 하나에 " + MAX_SIZE_MB + "MB까지 올릴 수 있습니다. 사진(JPG, PNG, GIF, WEBP)은 글에 바로 보이고, 문서(PDF, 워드·엑셀·파워포인트, 한글, ZIP, TXT)는 내려받기로 첨부됩니다.";

    function check(files) {
      if (files.length > MAX_FILES) return "파일은 " + MAX_FILES + "개까지 올릴 수 있습니다.";
      for (var i = 0; i < files.length; i++) {
        if (!TYPES[extOf(files[i].name)]) return "‘" + files[i].name + "’은 올릴 수 없는 형식입니다.";
        if (files[i].size > MAX_SIZE_MB * 1048576) return "‘" + files[i].name + "’이 " + MAX_SIZE_MB + "MB보다 큽니다.";
      }
      return "";
    }
    input.addEventListener("change", function () {
      var files = Array.prototype.slice.call(input.files);
      var problem = check(files);
      picked.innerHTML = files.map(function (f) {
        return "<li><span class=\"fn\">" + esc(f.name) + "</span><span class=\"fs\">" + fmtSize(f.size) + "</span></li>";
      }).join("");
      msg.textContent = problem;
      msg.className = "form-msg" + (problem ? " error" : "");
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var title = $("w-title").value.trim();
      var body = $("w-body").value.trim();
      var files = Array.prototype.slice.call(input.files);
      var problem = !title ? "제목을 입력해 주세요." : check(files);
      if (problem) { msg.textContent = problem; msg.className = "form-msg error"; return; }

      busy(btn, true, "올리는 중");
      msg.className = "form-msg"; msg.textContent = "글을 올리고 있습니다.";
      var postId = null, uploaded = [];
      try {
        var row = { title: title, body: body, board: board };
        if (board === "news" && $("w-tag").value) row.tag = $("w-tag").value;
        var ins = await C.sb.from("posts").insert(row).select("id").single();
        if (ins.error) throw ins.error;
        postId = ins.data.id;

        var rows = [];
        for (var i = 0; i < files.length; i++) {
          var f = files[i], ext = extOf(f.name);
          msg.textContent = "파일을 올리고 있습니다 (" + (i + 1) + "/" + files.length + ")";
          // 저장 경로는 영문·숫자로만 (한글 파일 이름은 post_files.name 에 따로 저장)
          var path = C.user.id + "/" + postId + "/" + Date.now() + "-" + i + "." + ext;
          var up = await C.sb.storage.from(BUCKET).upload(path, f, { contentType: TYPES[ext], upsert: false });
          if (up.error) throw up.error;
          uploaded.push(path);
          rows.push({ post_id: postId, path: path, name: f.name.slice(0, 200), size: f.size });
        }
        if (rows.length) {
          var fr = await C.sb.from("post_files").insert(rows);
          if (fr.error) throw fr.error;
        }
        location.href = "post.html?id=" + postId;
      } catch (err) {
        // 중간에 실패하면 올라간 파일과 글을 지워서 반쯤 올라간 글이 남지 않게 합니다.
        if (uploaded.length) await C.sb.storage.from(BUCKET).remove(uploaded);
        if (postId) await C.sb.from("posts").delete().eq("id", postId);
        busy(btn, false);
        msg.textContent = errText(err); msg.className = "form-msg error";
      }
    });
  }

  /* =====================================================================
     로그인 · 회원가입 · 비밀번호 재설정 (login.html)
     ===================================================================== */
  function loginPage(C) {
    var box = $("auth-box");
    if (!C.configured) { box.innerHTML = NOT_READY; return; }
    var next = safeNext(new URLSearchParams(location.search).get("next"));
    var panels = { login: $("login-form"), signup: $("signup-form"), reset: $("reset-form"), newpw: $("newpw-form") };
    var tabs = $("auth-tabs");

    function show(name) {
      Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== name; });
      tabs.hidden = name === "newpw" || name === "reset";
      Array.prototype.forEach.call(tabs.querySelectorAll("button"), function (b) {
        b.setAttribute("aria-selected", String(b.dataset.tab === name));
      });
      var first = panels[name].querySelector("input");
      if (first && document.activeElement !== first && name !== "login") first.focus();
    }
    Array.prototype.forEach.call(tabs.querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () { show(b.dataset.tab); history.replaceState(null, "", b.dataset.tab === "signup" ? "#signup" : location.pathname + location.search); });
    });
    $("to-reset").addEventListener("click", function () { show("reset"); });
    $("back-login").addEventListener("click", function () { show("login"); });

    if (C.recovery) show("newpw");
    else if (location.hash === "#signup") show("signup");
    else show("login");
    document.addEventListener("church:recovery", function () { show("newpw"); });

    if (C.user && !C.recovery) {
      $("auth-already").innerHTML = notice(esc((C.profile && C.profile.name) || "회원") + ' 님은 이미 로그인되어 있습니다. <a href="board.html">게시판으로 가기</a>');
    }

    function say(form, text, isError) {
      var m = form.querySelector(".form-msg");
      m.textContent = text; m.className = "form-msg" + (isError ? " error" : " ok");
    }

    panels.login.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = panels.login, btn = f.querySelector("button[type=submit]");
      busy(btn, true, "로그인 중");
      C.sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value })
        .then(function (r) {
          if (r.error) throw r.error;
          location.href = next;
        })
        .catch(function (err) { busy(btn, false); say(f, errText(err), true); });
    });

    panels.signup.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = panels.signup, btn = f.querySelector("button[type=submit]");
      var name = f.name.value.trim();
      if (!name) return say(f, "이름을 입력해 주세요.", true);
      if (f.password.value.length < 8) return say(f, "비밀번호를 8자 이상으로 정해 주세요.", true);
      if (f.password.value !== f.password2.value) return say(f, "비밀번호 확인이 일치하지 않습니다.", true);
      busy(btn, true, "가입 신청 중");
      C.sb.auth.signUp({
        email: f.email.value.trim(),
        password: f.password.value,
        options: { data: { name: name }, emailRedirectTo: location.href.split("#")[0].split("?")[0] }
      })
        .then(function (r) {
          if (r.error) throw r.error;
          // 이미 가입된 이메일이면 identities 가 비어서 돌아옵니다.
          if (r.data.user && r.data.user.identities && r.data.user.identities.length === 0) {
            throw new Error("User already registered");
          }
          f.reset(); busy(btn, false); btn.disabled = true;
          if (r.data.session) {
            say(f, "가입 신청이 완료되었습니다. 관리자 승인 후 게시판에 글을 쓸 수 있습니다. 잠시 후 게시판으로 이동합니다.");
            setTimeout(function () { location.href = "board.html"; }, 2500);
          } else {
            say(f, "가입 확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요. 글쓰기는 관리자 승인 후 가능합니다.");
          }
        })
        .catch(function (err) { busy(btn, false); say(f, errText(err), true); });
    });

    panels.reset.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = panels.reset, btn = f.querySelector("button[type=submit]");
      busy(btn, true, "보내는 중");
      C.sb.auth.resetPasswordForEmail(f.email.value.trim(), { redirectTo: location.href.split("#")[0].split("?")[0] })
        .then(function (r) {
          if (r.error) throw r.error;
          busy(btn, false);
          say(f, "비밀번호 재설정 메일을 보냈습니다. 메일이 오지 않으면 교회 담당자에게 문의해 주세요.");
        })
        .catch(function (err) { busy(btn, false); say(f, errText(err), true); });
    });

    panels.newpw.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = panels.newpw, btn = f.querySelector("button[type=submit]");
      if (f.password.value.length < 8) return say(f, "비밀번호를 8자 이상으로 정해 주세요.", true);
      if (f.password.value !== f.password2.value) return say(f, "비밀번호 확인이 일치하지 않습니다.", true);
      busy(btn, true, "바꾸는 중");
      C.sb.auth.updateUser({ password: f.password.value })
        .then(function (r) {
          if (r.error) throw r.error;
          say(f, "비밀번호를 바꿨습니다. 잠시 후 게시판으로 이동합니다.");
          setTimeout(function () { location.href = "board.html"; }, 2000);
        })
        .catch(function (err) { busy(btn, false); say(f, errText(err), true); });
    });
  }

  /* =====================================================================
     회원 관리 (admin.html) — 관리자·총 관리자만
     ===================================================================== */
  function adminPage(C) {
    var box = $("admin-box");
    if (!C.configured) { box.innerHTML = NOT_READY; return; }
    if (!C.user) { location.replace("login.html?next=admin.html"); return; }
    if (!isAdmin(C.profile)) { box.innerHTML = notice("관리자만 볼 수 있는 페이지입니다."); return; }
    var meOwner = isOwner(C.profile);

    var filter = "pending", members = [];
    var LABEL = { pending: "승인 대기", approved: "승인됨", rejected: "거절됨" };

    function render() {
      var counts = { pending: 0, approved: 0, rejected: 0 };
      members.forEach(function (m) { counts[m.status]++; });
      var shown = members.filter(function (m) { return m.status === filter; });
      box.innerHTML =
        '<div class="seg" role="tablist" aria-label="회원 구분">' + ["pending", "approved", "rejected"].map(function (k) {
          return '<button type="button" role="tab" data-f="' + k + '" aria-selected="' + (k === filter) + '">' + LABEL[k] + " <b>" + counts[k] + "</b></button>";
        }).join("") + "</div>" +
        '<p class="form-msg" id="admin-msg" role="status"></p>' +
        (shown.length ? '<ul class="plain members">' + shown.map(function (m) {
          var self = m.id === C.user.id, owner = !!m.is_owner, admin = !!(m.is_admin || m.is_owner);
          var actions;
          if (self) actions = '<span class="soon">본인</span>';
          else if (owner && !meOwner) actions = '<span class="soon">총 관리자만 변경할 수 있습니다</span>';
          else if (m.status === "pending") actions = btn(m, "approve", "승인", "") + btn(m, "reject", "거절", "ghost");
          else if (m.status === "approved") actions =
            (owner ? btn(m, "unowner", "총 관리자 해제", "ghost")
                   : (meOwner && admin ? btn(m, "owner", "총 관리자로 지정", "ghost") : "") +
                     btn(m, admin ? "unadmin" : "admin", admin ? "관리자 해제" : "관리자로 지정", "ghost")) +
            btn(m, "revoke", "승인 취소", "ghost");
          else actions = btn(m, "approve", "승인", "ghost");
          var tag = owner ? ' <span class="tag owner">총 관리자</span>' : (admin ? ' <span class="tag">관리자</span>' : "");
          return '<li><div><div class="mn">' + esc(m.name) + tag + "</div>" +
            '<div class="me">' + esc(m.email) + " · 가입 " + fmtDate(m.created_at) + "</div></div>" +
            '<div class="ma">' + actions + "</div></li>";
        }).join("") + "</ul>" : '<p class="empty">' + LABEL[filter] + " 회원이 없습니다.</p>");

      Array.prototype.forEach.call(box.querySelectorAll("[data-f]"), function (b) {
        b.addEventListener("click", function () { filter = b.dataset.f; render(); });
      });
      Array.prototype.forEach.call(box.querySelectorAll("[data-act]"), function (b) {
        b.addEventListener("click", function () { act(b); });
      });
    }
    function btn(m, act, label, kind) {
      return '<button type="button" class="btn ' + kind + '" data-act="' + act + '" data-id="' + m.id + '">' + label + "</button>";
    }
    function act(b) {
      var id = b.dataset.id, a = b.dataset.act, call;
      if (a === "approve") call = C.sb.rpc("set_member_status", { member: id, new_status: "approved" });
      if (a === "reject") call = C.sb.rpc("set_member_status", { member: id, new_status: "rejected" });
      if (a === "revoke") call = C.sb.rpc("set_member_status", { member: id, new_status: "pending" });
      if (a === "admin") call = C.sb.rpc("set_member_admin", { member: id, make_admin: true });
      if (a === "unadmin") call = C.sb.rpc("set_member_admin", { member: id, make_admin: false });
      if (a === "owner") {
        if (!window.confirm("총 관리자는 교회 자료실에 글을 올리고, 관리자와 다른 총 관리자를 지정·해제할 수 있습니다. 지정할까요?")) return;
        call = C.sb.rpc("set_member_owner", { member: id, make_owner: true });
      }
      if (a === "unowner") call = C.sb.rpc("set_member_owner", { member: id, make_owner: false });
      busy(b, true, "처리 중");
      call.then(function (r) {
        if (r.error) throw r.error;
        return load();
      }).catch(function (err) {
        busy(b, false);
        var m = $("admin-msg"); m.textContent = errText(err); m.className = "form-msg error";
      });
    }
    function load() {
      return C.sb.from("profiles").select("*")
        .order("created_at", { ascending: false })
        .then(function (r) {
          if (r.error) { box.innerHTML = notice(esc(errText(r.error)), "error"); return; }
          members = r.data || [];
          render();
        });
    }
    load();
  }
})();
