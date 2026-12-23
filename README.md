# Hansen Photography — 独立静态摄影作品集网站

纯静态站点（HTML/CSS/JS，无构建步骤），可直接部署到 Vercel / Cloudflare Pages，并绑定自有域名。

## 文件结构

```
index.html    页面结构（首页幻灯片 / 作品墙 / 关于 / 联系 / 灯箱）
styles.css    样式（白底、近黑字、EB Garamond + Inter、内容宽 1100px）
app.js        幻灯片、系列筛选、灯箱、汉堡全屏菜单
photos.json   照片清单（数据）
photos/       照片文件放这里
```

## 加照片（两步）

1. 把照片文件放进 `photos/` 目录（建议 JPG/WebP、最长边约 2400px、单张尽量 ≤ 1MB，文件名用英文/数字，如 `manila-01.jpg`）。
2. 在 `photos.json` 数组里加一个对象：

```json
[
  { "file": "manila-01.jpg", "title": "马尼拉的清晨", "location": "Manila", "series": "collection", "cover": true },
  { "file": "hotel-01.jpg",  "title": "",            "location": "Osaka",  "series": "hotel",  "cover": false }
]
```

字段说明：
- `file`：`photos/` 里的文件名（必填）。
- `title`：标题，可留空。
- `location`：地点，可留空。
- `series`：`travel`（旅行）/ `hotel`（酒店）/ `collection`（Collection）。
- `cover`：`true` 的照片进入首页大图幻灯片；若一张都没标，自动取前 8 张。建议标 3–6 张最强的。

改完保存、重新部署即可，不需要改任何代码。

## 改文案 / 联系方式

- 关于页文案、联系方式在 `index.html` 里搜 `TODO`，替换占位文字。
- 部署到正式域名后，把 `index.html` 里的 `og:url` 改成正式网址，可加 `og:image` 指向一张封面照。

## 本地预览

```bash
cd hansen-photography-site
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

（直接双击 index.html 用 file:// 打开时，浏览器会拦截读取 photos.json，所以要用上面的本地服务预览。）

## 部署（Vercel）

1. 注册 Vercel（可用 GitHub 账号登录）。
2. 把本目录推到一个 GitHub 仓库，在 Vercel 里 Import 该仓库；或用 Vercel CLI 在本目录执行 `vercel --prod`。
3. Framework Preset 选 “Other”，Build Command 留空，Output Directory 留空（根目录）。
4. 部署后先得到 `*.vercel.app` 免费网址；买域名后在 Vercel 项目 Settings → Domains 里添加域名，按提示在域名服务商处加 DNS 记录即可绑定。

Live site: https://hansen-photography.vercel.app
