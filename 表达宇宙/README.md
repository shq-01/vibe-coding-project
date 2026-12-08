# 表达宇宙 · 恢复版

从 https://sunny-faun-25d4bb.netlify.app/ 恢复，日期：2026-10-13。

## 启动

安装 Node.js 22 或更高版本，在本文件所在目录运行：

```powershell
npm start
```

打开 http://localhost:3000 。无需安装第三方 npm 依赖。

## AI 服务配置

将 `.env.example` 复制为 `.env`，填写自己的 `DEEPSEEK_API_KEY`，然后重启服务。
可通过 `AI_BASE_URL` 和 `AI_MODEL` 配置兼容 Chat Completions 接口的服务。
密钥只保存在服务器环境中，不放入前端代码。没有密钥时，页面、问题管理和资料编辑可用，AI 功能会明确提示尚未配置。

## 恢复范围

- `index.html`、`styles.css`、`app.js`、`vendor/opencc-t2cn.js` 是从公开部署下载的原始前端文件，未重新设计。
- `netlify/functions/evaluate-answer.cjs` 是按照前端请求/响应格式重建的后端，支持评价、背景资料整理和表达重写。原后端源码、提示词和密钥无法从公开网站取回，AI 输出可能与原站不同。
- `server.cjs` 提供本地页面和 AI 接口；`netlify.toml` 用于重新部署到 Netlify，并需在 Netlify 环境变量中配置密钥。
- 问题、练习和资料保存在浏览器 localStorage。原网站已有的数据属于原域名，无法随源码自动迁移；本地首次打开为空。
- 保留原站 Google Fonts 引用，字体加载需要联网；无法联网时使用系统备用字体。语音输入依赖浏览器支持和麦克风权限。

## 检查

```powershell
npm run check
```

原前端文件对应的 SHA-256 可见 `recovery-manifest.json`。
