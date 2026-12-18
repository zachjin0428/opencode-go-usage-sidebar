# 发布到 npm 和 OpenDock

当前目录已经整理成可发布的 npm 包：

```text
publish/
  package.json
  README.md
  LICENSE
  gui-experimental.cjs
  src/index.ts
  src/rpc.ts
  assets/card.png
  login.cmd                  登录 npm（本机没有 npm 时自动用便携版）
  publish.ps1 / publish.cmd  一键发布脚本（不需要 2FA 的账号）
  publish-token.ps1 / .cmd   使用 Bypass 2FA token 发布（推荐，支持 2FA 账号）
```

包名：`opencode-go-usage-sidebar`（写这份教程时 npm 上还没有被占用）。

> **如果你的 npm 账号开了 2FA（大多数账号都是）**，直接用 `publish.cmd` 会返回 403。请用下面的 granular token 方式：
>
> **注意**：如果你的 npm 配置了国内镜像（例如 `registry.npmmirror.com`），创建 token 和发布都必须显式用 `https://registry.npmjs.org/`。下面的脚本已经自动加上 `--registry`，无需手动改配置。
>
> 1. 打开 <https://www.npmjs.com/settings/~/tokens>
> 2. **Generate New Token** → **Granular Access Token**
> 3. 勾选 **Bypass two-factor authentication (2FA)**
> 4. Permissions 选 **Read and write (publish and stage)**
> 5. Packages 选 **All packages**
> 6. 生成后把 `npm_...` token 保存到 `$env:USERPROFILE\.npm-publish-token`
> 7. 运行：
>
> ```powershell
> cd "$env:USERPROFILE\.config\opencode\plugins\go-usage\publish"
> .\publish-token.cmd
> ```
>
> 这个脚本会临时使用 token 发布，发布完自动恢复你原来的 npm 登录。

> OpenDock 只收录 **npm 上已发布的包**，不能直接上传本地文件夹。所以顺序是：先发 npm，再提交 OpenDock。

---

## 0. 准备 npm

需要 Node.js（自带 npm）。没有的话先装 Node.js LTS：

<https://nodejs.org/en/download>

装好后在 PowerShell 里确认：

```powershell
node --version
npm --version
```

---

## 1. 登录 npm

如果本机没有 Node/npm，可以直接运行目录里的 `login.cmd`：它会自动使用已经下载好的便携版 Node，并打开 npm 登录。

```powershell
.\login.cmd
```

或者，如果你已经安装 Node.js：

```powershell
npm login
```

按提示在浏览器登录，或输入用户名、密码、邮箱。开了 2FA 的账号会要求输入一次性验证码。

确认当前账号：

```powershell
npm whoami
```

> 不要把 npm token 发到聊天里。发布只需要在你自己的终端登录。

---

## 2. 检查包名

```powershell
npm view opencode-go-usage-sidebar version
```

- 返回版本号：名字已被占用，跳到下面「改名」。
- 返回 `E404` / `404 Not Found`：可以用。

### 如果名字被占用

打开 `publish/package.json`，改 `name`，例如：

```json
"name": "@你的npm用户名/opencode-go-usage-sidebar"
```

scoped 包发布时要加 `--access public`，否则默认是私有包。改完记得同步改 `README.md` 里的安装命令。

---

## 3. 本地检查打包内容

```powershell
cd "$env:USERPROFILE\.config\opencode\plugins\go-usage\publish"
npm pack --dry-run
```

应该看到这些文件：

```text
src/index.ts
src/rpc.ts
gui-experimental.cjs
README.md
LICENSE
assets/card.png
package.json
```

不应该出现 `publish/publish`、`node_modules`、本地插件的其他文件。

---

## 4. 发布

确认无误后：

```powershell
npm publish
```

如果用的是 scoped 包名：

```powershell
npm publish --access public
```

发布成功后验证：

```powershell
npm view opencode-go-usage-sidebar version
```

也可以直接发布已经验证过的 tarball：

```powershell
npm publish .\opencode-go-usage-sidebar-0.1.0.tgz
```

然后在 OpenCode 里安装：

```powershell
opencode plugin add opencode-go-usage-sidebar
```

或者手动在全局 `~/.config/opencode/opencode.jsonc` 加：

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-go-usage-sidebar"]
}
```

重载 OpenCode，打开左侧栏，卡片应出现在 **Automations** 上方。

> ⚠️ 如果本机之前用本地目录加载过这个插件（`~/.config/opencode/plugins/go-usage`），先把它移走或改名，否则会出现两个卡片：
>
> ```powershell
> Move-Item "$env:USERPROFILE\.config\opencode\plugins\go-usage" "$env:USERPROFILE\.config\opencode\plugins\go-usage.local.bak"
> ```
>
> 确认 npm 版正常后再决定是否删除备份。

---

## 5. 提交到 OpenDock

发布到 npm 后，有两种方式：

### 方式 A：网页提交（推荐）

打开：

<https://www.opendock.net/submit>

填入 npm 包名：

```text
opencode-go-usage-sidebar
```

不需要账号。Jev（决策模型）会读包和 README 判断是否为 OpenCode 插件：

- 明确是：立即收录
- 不确定：转人工审核
- 明确不是 / 已废弃：拒绝

### 方式 B：直接调用提交接口

```powershell
Invoke-RestMethod -Method Post `
  -Uri "https://www.opendock.net/api/submissions" `
  -ContentType "application/json" `
  -Body '{"package":"opencode-go-usage-sidebar"}'
```

返回里会带 `status`（`listed` / `accepted` / `review` / `rejected`）和插件页 slug。

### 自动收录

OpenDock 每天会抓 npm 上带 `opencode-plugin` keyword 的包。这个包的 `package.json` 已经包含：

```json
"keywords": ["opencode", "opencode-plugin", "opencode-go", "usage", "quota", "desktop", "sidebar"]
```

所以即使不手动提交，通常也会在下次每日同步时出现。

---

## 6. 发布后检查

- npm 页面能打开：`https://www.npmjs.com/package/opencode-go-usage-sidebar`
- 在干净的 OpenCode 配置里执行 `opencode plugin add opencode-go-usage-sidebar` 能安装
- 左侧栏卡片显示 5h / 7d / 30d，`↻` 能刷新
- OpenDock 搜索 `opencode-go-usage-sidebar` 能找到，分类通常是 **Observability**，并带 **Desktop** 标记

---

## 常见问题

**Q：`npm publish` 报 403 / 401？**  
没登录或 token 过期。重新 `npm login`；scoped 包确认加了 `--access public`。

**Q：报 `You do not have permission to publish`？**  
包名已被别人占用，换一个名字或改用 `@你的用户名/...`。

**Q：OpenDock 提交后显示 `review`？**  
Jev 不确定，转人工。等审核即可；README 里已经写明是 OpenCode Desktop 插件和数据来源，通常不难判断。

**Q：安装 npm 版后出现两个卡片？**  
本地目录版还没移走。按上面第 4 步的提示移走本地副本，然后重载。

**Q：OpenDock 页面没有 Desktop 标记？**  
确认发布包里 `exports` 仍然包含 `"./gui-experimental": "./gui-experimental.cjs"`，并且该文件在 npm 包里。OpenDock 依靠这个入口判断 Desktop 插件。

**Q：以后更新版本？**  
改 `package.json` 的 `version`（例如 `1.0.1`），确认 `.npm-publish-token` 还在，然后运行：

```powershell
.\publish-token.cmd -Yes -Submit
```

OpenDock 每日同步会更新版本和下载量。

**Q：OpenDock 健康分不高？**  
OpenDock 会检查 README、LICENSE、源码仓库和最近更新。当前包已有 README 和 LICENSE；如果把代码放到 GitHub，并在 `package.json` 里补上 `repository` 字段，健康分会更好。

```json
"repository": {
  "type": "git",
  "url": "https://github.com/你的用户名/opencode-go-usage-sidebar"
}
```
