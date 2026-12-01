# 标签成衣 · LABEL ATELIER

一个构成主义画风的「用标签给 NPC 做衣服」小工具。

## 玩法（4 步）

1. **选衣** — 8 件上衣/连衣裙 + 7 个裤子/裙子选项（含长裙、A字短裙）
2. **选标签** — 从 100 个标签（外貌33/性格33/爱好34）里挑 20 个
3. **自由剪裁** — 用画笔在衣服上画线切割，最多切成 20 个区域
4. **文字排版** — 把 20 个标签放进 20 个区域，可选横排/竖排/弧形 + 7 种字色

## 技术栈

- 零依赖，原生 HTML / CSS / Canvas / JS
- 响应式：桌面端 2 栏，移动端自动堆叠
- 纯静态页面，直接部署到 GitHub Pages

## 部署到 GitHub Pages

```bash
git init
git add .
git commit -m "init label atelier"
git branch -M main
git remote add origin https://github.com/<你的用户名>/clothes.git
git push -u origin main
```

然后仓库 Settings → Pages → Source 选 `main` 分支根目录。
