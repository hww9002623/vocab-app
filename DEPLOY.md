# 词脉 · 部署指南

把本机 `npm run dev` 跑起来，再通过内网穿透工具让朋友访问 URL。

---

## 1. 本地启动

```bash
# 安装依赖
npm install

# 复制环境变量模板
cp .env.example .env.local

# 编辑 .env.local，填入 ZHIPU_API_KEY 和 AI_PROXY_TOKEN
# （AI_PROXY_TOKEN 必须是 64 字符 hex，可用：
#   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
#  生成）

# 启动开发服务器
npm run dev
```

默认端口 `http://localhost:3200`。如果你想换端口，启动时加 `-p`：
```bash
npm run dev -- -p 3200
```

如果 3200 被占用，Next.js 会自动选下一个空闲端口（看终端打印）。

---

## 2. 内网穿透（让朋友通过公网 URL 访问）

下面三种方案任选一个。**cloudflared 最简单，不需要注册账号**。

### 方案 A：cloudflared 临时隧道（推荐，无需注册）

```bash
# 安装 cloudflared（一次性）
# Windows (winget):
winget install --id Cloudflare.cloudflared
# macOS:
brew install cloudflared
# Linux:
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt update && sudo apt install cloudflared

# 启动隧道（替换 3200 为你的实际端口）
cloudflared tunnel --url http://localhost:3200
```

终端会打印一个 `https://xxxx.trycloudflare.com` 链接，把这个链接发给朋友即可。
**注意**：每次启动链接都会变（临时隧道）。长期使用请注册 cloudflare 账号做命名隧道。

### 方案 B：cpolar（中国大陆友好）

```bash
# 注册 cpolar 账号（https://www.cpolar.com）拿到 authtoken
cpolar authtoken <你的token>

# 启动隧道
cpolar http 3200
```

终端会打印 `https://xxxx.cpolar.cn` 链接，发给朋友。

免费版会限制流量和带宽，够朋友几个用就行。

### 方案 C：frp（自建服务端，最稳）

需要一台有公网 IP 的 VPS（阿里云、腾讯云轻量级即可）。在 VPS 上：

```bash
# VPS 上
wget https://github.com/fatedier/frp/releases/download/v0.61.0/frp_0.61.0_linux_amd64.tar.gz
tar xzf frp_0.61.0_linux_amd64.tar.gz
cd frp_0.61.0_linux_amd64
# 编辑 frps.toml
cat > frps.toml <<EOF
bindPort = 7000
auth.method = "token"
auth.token = "your_frp_token"
EOF
./frps -c frps.toml
```

在你本机：

```bash
# 下载对应平台的 frpc，编辑 frpc.toml
cat > frpc.toml <<EOF
serverAddr = "your.vps.ip"
serverPort = 7000
auth.token = "your_frp_token"

[[proxies]]
name = "vocab-app"
type = "http"
localPort = 3200
customDomains = ["vocab.your.domain"]
EOF
./frpc -c frpc.toml
```

把 `https://vocab.your.domain` 发给朋友。需要把域名解析到 VPS IP。

---

## 3. 验证

### 3.1 无 token 应被拒绝
```bash
curl -X POST http://localhost:3200/api/ai/extract \
  -H "Content-Type: application/json" \
  -d '{"text":"hello world"}'
# 期望：401 Unauthorized
```

### 3.2 有 token 应正常工作
```bash
curl -X POST http://localhost:3200/api/ai/extract \
  -H "Content-Type: application/json" \
  -H "x-ai-proxy-token: <你的 AI_PROXY_TOKEN>" \
  -d '{"text":"The quick brown fox jumps over the lazy dog."}'
# 期望：{ "words": [{"word":"quick","definition":"快的",...}, ...] }
```

### 3.3 浏览器测试
打开 `http://localhost:3200` → 进入「拍照提取」或「阅读训练」功能，应当能正常调用 AI。

---

## 4. 注意事项

### API Key 安全
- `ZHIPU_API_KEY` 只在服务端（Route Handlers 里）使用，永远不会出现在客户端 bundle
- `AI_PROXY_TOKEN` 是公开的"准入票"，朋友访问时通过它来证明是被邀请的
- `.env.local` 已在 `.gitignore` 中，不要 commit

### 朋友用你的额度
智谱 GLM-4 系列按 token 计费。朋友每拍一张图、每生成一篇文章都会消耗你的额度。
**建议**：
- 在智谱控制台设置月度预算上限
- 偶尔检查用量
- 必要时可以加 rate limit（路由里加 IP 限流），本项目暂未实现

### 关闭服务
- `Ctrl+C` 停止 `npm run dev`
- `Ctrl+C` 停止 `cloudflared` / `cpolar` / `frpc`

### 切换网络
内网穿透只在你本机在线时有效。电脑休眠 / 关机 → 朋友就访问不了。
如果想要 7×24，把代码部署到云服务器（Vercel / 阿里云函数计算）会更稳。

---

## 5. 故障排查

| 现象 | 可能原因 | 解决 |
|---|---|---|
| `AI not configured` | `.env.local` 没填或没重启 dev server | 编辑后 `Ctrl+C` 再 `npm run dev` |
| `401 Unauthorized` | `AI_PROXY_TOKEN` 没设置或跟 `.env.local` 不一致 | 两边都用同一份 token；客户端要重启 |
| `500 Zhipu API 401` | `ZHIPU_API_KEY` 错误或欠费 | 重新生成 key / 充值 |
| `504 Timeout` | 智谱服务慢或网络不稳 | 稍后重试；图片太大的话压缩一下 |
| 浏览器控制台 `Failed to fetch` | dev server 没启动 / 端口不对 | 看终端打印的端口 |
| `TTS not supported, use browser TTS` | 智谱 TTS 权限未开通 | 前端会自动降级用浏览器 TTS，正常 |

---

## 6. 进阶（可选）

### 加 rate limit
在 `app/api/ai/*/route.ts` 里加 IP 限流中间件，参考 `next-rate-limit` 或手写 Map。

### 切到生产模式
```bash
npm run build
npm run start
```
内网穿透指向 `npm run start` 跑出来的端口（默认 3200）。

### 用 Vercel 部署
1. 推代码到 GitHub
2. 在 Vercel 导入项目
3. 在 Vercel 后台配置 `ZHIPU_API_KEY` 和 `AI_PROXY_TOKEN` 环境变量
4. Vercel 会自动处理 HTTPS 和公网访问，朋友直接访问 Vercel 分配的域名即可
