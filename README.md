# 个人信息页

这是一个两页静态个人主页：

- `index.html`：居中头像、昵称和社交图标，点击头像进入详情页。
- `1.html`：个人信息、最新两条 memos、网站链接分页。
- `config.js`：集中配置头像、昵称、简介、社交链接、memos API、网站链接。
- `memos.json`：部署时生成的最新 memos 静态数据，避免浏览器跨域请求失败。

## 配置

编辑 `config.js`：

- `profile.avatar` 可以替换为自己的头像路径。
- `memos.endpoint` 默认读取同源 `./memos.json`。
- 运行 `node scripts/fetch-memos.mjs` 可以从 `memos.ficor.net` 更新 `memos.json`。

## 部署

推送到 GitHub 后，`.github/workflows/pages.yml` 会通过 GitHub Actions 部署到 GitHub Pages，并每 6 小时刷新一次 `memos.json`。
