(function () {
  const config = window.siteConfig || {};
  const profile = config.profile || {};

  const icons = {
    github: '<i class="fa-brands fa-github"></i>',
    x: '<i class="fa-brands fa-x-twitter"></i>',
    mail: '<i class="fa-solid fa-envelope"></i>',
    rss: '<i class="fa-solid fa-rss"></i>',
    link: '<i class="fa-solid fa-link"></i>',
    mastodon: '<i class="fa-brands fa-mastodon"></i>'
  };

  function qs(selector) {
    return document.querySelector(selector);
  }

  function qsa(selector) {
    return Array.from(document.querySelectorAll(selector));
  }

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric" }).format(date);
  }

  function stripHtml(value) {
    return String(value || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  }

  function initTheme() {
    const button = qs("[data-theme-toggle]");
    const saved = localStorage.getItem("site-theme");
    const initial = saved || "light";
    document.documentElement.dataset.theme = initial;

    function updateButton() {
      const isLight = document.documentElement.dataset.theme === "light";
      if (button) button.textContent = isLight ? "🌙" : "☀️";
    }

    button?.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("site-theme", next);
      updateButton();
    });

    updateButton();
  }

  function initSiteAge() {
    const siteAgeElement = qs("#site-age");
    if (!siteAgeElement) return;
    const buildDate = new Date("2008-10-07");
    const today = new Date();
    const diffTime = today.getTime() - buildDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    siteAgeElement.textContent = `本站已经存在了 ${diffDays} 天`;
  }

  function initDecadeCommitment() {
    const element = qs("#decade-commitment");
    if (!element) return;
    const joinDate = new Date("2025-08-25");
    const endDate = new Date(joinDate);
    endDate.setFullYear(endDate.getFullYear() + 10);
    const today = new Date();
    const totalDays = 3650;
    const elapsedTime = today.getTime() - joinDate.getTime();
    const elapsedDays = Math.floor(elapsedTime / (1000 * 60 * 60 * 24));
    const remainingDays = Math.max(0, totalDays - elapsedDays);
    const progressPercent = Math.min(100, ((elapsedDays / totalDays) * 100).toFixed(1));
    const endDateStr = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
    element.innerHTML = `
      <div class="progress-top-label">已参加 ${elapsedDays} 天</div>
      <div class="progress-with-labels">
        <span class="progress-start-date">2025-08-25</span>
        <div class="progress-bar-container">
          <div class="progress-bar" style="width: ${progressPercent}%"></div>
        </div>
        <span class="progress-end-date">${endDateStr}</span>
      </div>
      <div class="progress-bottom-label">剩余 ${remainingDays} 天</div>
    `;
  }

  function initProfile() {
    document.title = document.title.replace("Ficor", profile.name || "Ficor");
    qsa("[data-profile-name]").forEach((node) => {
      node.textContent = profile.name || "Ficor";
    });
    qsa(".avatar").forEach((node) => {
      node.src = profile.avatar || "./assets/avatar.svg";
    });
    const bio = qs("[data-profile-bio]");
    if (bio) bio.textContent = profile.bio || "";
  }

  function initSocials() {
    const socials = Array.isArray(config.socials) ? config.socials : [];
    qsa("[data-social-links]").forEach((container) => {
      container.innerHTML = socials
        .map((social) => {
          const icon = icons[social.type] || icons.link;
          return `<a class="social-icon ${social.type}" href="${escapeHtml(social.url)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(social.label)}" title="${escapeHtml(social.label)}">${icon}</a>`;
        })
        .join("");
    });
  }

  function setJumpSection(name, url) {
    const section = qs(`[data-jump-section="${name}"]`);
    if (!section || !url) return;
    section.dataset.jumpUrl = url;
    section.setAttribute("role", "link");
    section.setAttribute("tabindex", "0");
  }

  function initJumpSections() {
    qsa("[data-jump-section]").forEach((section) => {
      const open = () => {
        const url = section.dataset.jumpUrl;
        if (!url || url === "#") return;
        window.open(url, "_blank", "noopener");
      };

      section.addEventListener("click", (event) => {
        if (event.target.closest("a, button")) return;
        open();
      });

      section.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        if (event.target.closest("a, button")) return;
        event.preventDefault();
        open();
      });
    });
  }

  async function fetchMemos() {
    const memos = config.memos || {};
    const list = qs("[data-memos-list]");
    if (!list) return;

    setJumpSection("memos", memos.home || memos.apiBase || "");

    const fallback = [
      {
        content: "在 config.js 里填入 memos.apiBase 或 memos.endpoint 后，这里会显示最新两条 memos 内容。",
        createTime: new Date().toISOString()
      },
      {
        content: "支持常见 Memos API 返回结构，会自动从 nodes、memos、data 等字段里提取内容。",
        createTime: new Date().toISOString()
      }
    ];

    if (!memos.apiBase && !memos.endpoint) {
      renderMemos(fallback);
      return;
    }

    try {
      const endpoint = memos.endpoint || `${memos.apiBase.replace(/\/$/, "")}/api/v1/memos?pageSize=2`;
      const response = await fetch(endpoint);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      renderMemos(normalizeMemos(data).slice(0, 2));
    } catch (error) {
      renderMemos(fallback, "memos 暂时无法加载，已显示配置提示。");
    }
  }

  function normalizeMemos(data) {
    const source = data?.memos || data?.nodes || data?.data?.memos || data?.data || data || [];
    const items = Array.isArray(source) ? source : [];
    return items.map((item) => ({
      content: stripHtml(item.content || item.memo?.content || item.snippet || ""),
      createTime: item.createTime || item.createdTs || item.createdAt || item.displayTime
    }));
  }

  function renderMemos(items, note) {
    const list = qs("[data-memos-list]");
    if (!list) return;
    const safeItems = items.length ? items : [{ content: "还没有可显示的 memos。", createTime: "" }];
    list.innerHTML = safeItems
      .slice(0, 2)
      .map(
        (item) => `<article class="memo-card">
          <p>${escapeHtml(item.content)}</p>
          <time>${escapeHtml(formatDate(item.createTime) || note || "latest")}</time>
        </article>`
      )
      .join("");
  }

  function initLinks() {
    const grid = qs("[data-site-grid]");
    if (!grid) return;
    const links = Array.isArray(config.links) ? config.links : [];
    const dots = qs("[data-links-dots]");
    const pageSize = 6;
    let page = 0;
    const total = Math.max(1, Math.ceil(links.length / pageSize));
    let wheelLock = false;

    function render() {
      const pageLinks = links.slice(page * pageSize, page * pageSize + pageSize);
      grid.innerHTML = pageLinks
        .map(
          (link) => `<a class="site-card" href="${escapeHtml(link.url)}" target="_blank" rel="noreferrer">
            <span>${escapeHtml(link.title)}</span>
            <p>${escapeHtml(link.description)}</p>
          </a>`
        )
        .join("");
      renderDots();
    }

    function renderDots() {
      if (!dots) return;
      dots.hidden = total <= 1;
      dots.innerHTML = Array.from({ length: total }, (_, index) => {
        const active = index === page ? " is-active" : "";
        return `<button type="button" class="link-dot${active}" data-link-page="${index}" aria-label="第 ${index + 1} 页"></button>`;
      }).join("");
    }

    function go(delta) {
      page = Math.min(total - 1, Math.max(0, page + delta));
      render();
    }

    dots?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-link-page]");
      if (!button) return;
      page = Number(button.dataset.linkPage);
      render();
    });

    qs(".links-section")?.addEventListener(
      "wheel",
      (event) => {
        const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
        if (Math.abs(delta) < 20 || wheelLock) return;
        event.preventDefault();
        go(delta > 0 ? 1 : -1);
        wheelLock = true;
        window.setTimeout(() => {
          wheelLock = false;
        }, 450);
      },
      { passive: false }
    );
    render();
  }

  async function fetchRepos() {
    const grid = qs("[data-repo-grid]");
    if (!grid) return;

    const github = config.github || {};
    setJumpSection("github", github.username ? `https://github.com/${github.username}` : "");

    const repoNames = Array.isArray(github.repos) ? github.repos.slice(0, 6) : [];
    if (!github.username || repoNames.length === 0 || github.username === "yourname") {
      renderRepos(repoNames.map(mockRepo));
      return;
    }

    try {
      const repos = await Promise.all(repoNames.map((name) => fetchRepo(github.username, name)));
      renderRepos(repos.filter(Boolean));
    } catch (error) {
      renderRepos(repoNames.map(mockRepo));
    }
  }

  async function fetchRepo(username, name) {
    const response = await fetch(`https://api.github.com/repos/${username}/${name}`);
    if (!response.ok) return mockRepo(name);
    const repo = await response.json();
    return {
      name: repo.name,
      description: repo.description || "No description",
      url: repo.html_url,
      language: repo.language || "Code",
      stars: repo.stargazers_count || 0,
      forks: repo.forks_count || 0
    };
  }

  function mockRepo(name) {
    return {
      name,
      description: "在 config.js 中设置 github.username 后，这里会读取真实仓库信息。",
      url: "#",
      language: "Repo",
      stars: 0,
      forks: 0
    };
  }

  function renderRepos(repos) {
    const grid = qs("[data-repo-grid]");
    if (!grid) return;
    grid.innerHTML = repos
      .slice(0, 6)
      .map(
        (repo) => `<a class="repo-card" href="${escapeHtml(repo.url)}" target="_blank" rel="noreferrer">
          <strong>${escapeHtml(repo.name)}</strong>
          <p>${escapeHtml(repo.description)}</p>
          <span class="repo-meta">${escapeHtml(repo.language)} · ★ ${repo.stars} · ⑂ ${repo.forks}</span>
        </a>`
      )
      .join("");
  }

  initTheme();
  initSiteAge();
  initDecadeCommitment();
  initProfile();
  initSocials();
  initJumpSections();
  fetchMemos();
  initLinks();
  fetchRepos();
})();
