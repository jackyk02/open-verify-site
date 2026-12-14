/* OpenVerify blog. The list (index.html) and each hosted post (post.html) are
   rendered from posts.json, so publishing means adding one entry there. */
(function () {
  "use strict";

  var site = window.OpenVerifySite || {};
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                "August", "September", "October", "November", "December"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // "2026-10-14" -> "October 14, 2026". Parsed by hand: Date() would shift it by time zone.
  function formatDate(iso) {
    var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(iso || "");
    if (!m || !MONTHS[+m[2] - 1]) return iso || "";
    return MONTHS[+m[2] - 1] + (m[3] ? " " + +m[3] + "," : "") + " " + m[1];
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return ""; }
  }

  function loadPosts() {
    return fetch("posts.json", { cache: "no-cache" }).then(function (r) {
      return r.ok ? r.json() : Promise.reject(new Error("posts.json: " + r.status));
    });
  }

  function metaLine(post) {
    var parts = [];
    if (post.date) parts.push('<time datetime="' + esc(post.date) + '">' + esc(formatDate(post.date)) + "</time>");
    if (post.source || post.author) parts.push("<span>" + esc(post.source || post.author) + "</span>");
    return parts.join("");
  }

  /* ---------------------------------------------------------------- the list */
  function listItem(post) {
    var external = /^https?:/.test(post.url || "");      // a relative url is a post folder hosted on this site
    var href = post.url || "post.html?p=" + encodeURIComponent(post.slug);
    var more = external
      ? "Read on " + esc(hostOf(post.url)) + ' <span aria-hidden="true">↗</span>'
      : 'Read the post <span aria-hidden="true">→</span>';
    var logo = post.logo
      ? '<span class="post-logo"><img src="' + esc(post.logo) + '" alt="' + esc(post.logo_alt || post.source || "") + '"></span>'
      : "";
    return '<li class="post">' +
      '<div class="post-side">' + logo + '<p class="post-meta">' + metaLine(post) + "</p></div>" +
      '<div class="post-main">' +
        '<h2><a href="' + esc(href) + '">' + esc(post.title) + "</a></h2>" +
        (post.authors ? '<p class="post-authors">' + esc(post.authors) + "</p>" : "") +
        (post.summary ? '<p class="post-summary">' + esc(post.summary) + "</p>" : "") +
        '<p class="post-more"><a href="' + esc(href) + '">' + more + "</a></p>" +
      "</div></li>";
  }

  function renderList(root) {
    loadPosts().then(function (posts) {
      var shown = posts.filter(function (p) { return !p.draft && p.title && (p.url || p.slug); });
      shown.sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); });   // newest first
      root.innerHTML = shown.length ? shown.map(listItem).join("")
        : '<li class="post-note">No posts yet.</li>';
    }).catch(function () {
      root.innerHTML = '<li class="post-note">The post list could not be loaded. Reload the page to try again.</li>';
    });
  }

  /* ---------------------------------------------------------------- one post */
  function renderPost(root) {
    var title = document.getElementById("post-title"), meta = document.getElementById("post-meta");
    var summary = document.getElementById("post-summary"), body = document.getElementById("post-body");
    var fail = function (message) {
      title.textContent = "Post not found";
      summary.textContent = message || "This link does not match a post on the blog.";
      meta.innerHTML = ""; body.innerHTML = "";
    };

    var slug = new URLSearchParams(window.location.search).get("p");
    if (!slug || !/^[A-Za-z0-9_-]+$/.test(slug)) return fail();

    loadPosts().then(function (posts) {
      var post = posts.filter(function (p) { return p.slug === slug; })[0];
      if (!post) return fail();
      return fetch("posts/" + slug + ".md", { cache: "no-cache" }).then(function (r) {
        return r.ok ? r.text() : Promise.reject(new Error("post: " + r.status));
      }).then(function (markdown) {
        document.title = post.title + " | OpenVerify Blog";
        title.textContent = post.title;
        meta.innerHTML = metaLine(post) + (post.draft ? "<span>Draft</span>" : "");
        summary.textContent = post.summary || "";
        summary.hidden = !post.summary;
        if (!window.marked) { body.textContent = markdown; return; }       // library blocked: show the source
        body.innerHTML = window.marked.parse(markdown);
        body.querySelectorAll("pre > code").forEach(function (code) {
          var lang = (/language-(\w+)/.exec(code.className) || [])[1];
          code.parentNode.classList.add("code");
          if (site.highlight && lang) code.innerHTML = site.highlight(code.textContent, lang);
        });
        body.querySelectorAll("table").forEach(function (table) {           // wide tables scroll on their own
          var wrap = document.createElement("div");
          wrap.className = "table-scroll";
          table.classList.add("data");
          table.parentNode.insertBefore(wrap, table);
          wrap.appendChild(table);
        });
        body.querySelectorAll('a[href^="http"]').forEach(function (a) { a.rel = "noopener"; });
      });
    }).catch(function () {
      fail("The post could not be loaded. Reload the page to try again.");
    });
  }

  function boot() {
    var list = document.getElementById("posts"), post = document.getElementById("post");
    if (list) renderList(list);
    if (post) renderPost(post);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
