---
title: Hello World
published: 2026-11-08 10:00:00
description: 第一篇文章，用来验证首页卡片和文章详情页的渲染。
tags:
  - test
category: 随笔
draft: false
lang: zh-CN
pinned: false
ai_level: AI-generate
---

这是第一篇文章，用来验证文章详情页的排版、目录和代码块。

## 正文排版

段落之间留 1.4em 的间距，行高 1.47，正文宽度固定在 680px。这是苹果 Newsroom 文章的阅读节奏。

**加粗文字**、*斜体文字*、`行内代码`，以及[链接](https://astro.build)都会继承正文的字体和行高。

### 列表

无序列表：

- 第一项
- 第二项
- 第三项

有序列表：
1. 安装依赖
2. 修改配置
3. 启动开发服务器

### 引用

> 好的设计是尽可能少的设计。  
> —— Dieter Rams

## 代码块

带文件名和行号的代码块：

```ts title="src/utils/greet.ts"
export function greet(name: string): string {
  if (!name) {
    throw new Error('name is required');
  }
  return `Hello, ${name}!`;
}
```

行高亮用 `{2-4}` 标记：

```js title="example.js" {2-4}
function sum(a, b) {
  // 高亮这两行
  const result = a + b;
  return result;
}
```

终端框：

```bash
pnpm add astro-expressive-code
pnpm dev
```

## 总结

如果以上内容都正常渲染——标题层级、列表、引用、行内代码、带文件名和行高亮的代码块——文章详情页的排版部分就完成了。