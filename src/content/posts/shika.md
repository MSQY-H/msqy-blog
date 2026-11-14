---
title: Shiki 代码块与排版测试
published: 2026-11-14 12:00:00
description: 覆盖文件名、语言标签、行高亮、Diff、复制按钮、GitHub Alert、脚注等所有元素，用来验证文章页的完整渲染。
tags:
  - test
  - shiki
category: 测试
draft: false
lang: zh-CN
pinned: false
ai_level: AI-help
---

第一段用来建立正文节奏。段落里包含 **加粗文字**、*斜体*、`行内代码` 和[一个链接](https://astro.build)。

## 代码块：无文件名

只有语言标签，标题栏应显示 `TS`：

```ts
export function groupBy<T, K extends string>(
  items: T[],
  keyOf: (item: T) => K,
): Record<K, T[]> {
  return items.reduce((acc, item) => {
    const key = keyOf(item);
    (acc[key] ??= []).push(item);
    return acc;
  }, {} as Record<K, T[]>);
}
```

## 代码块：带文件名

标题栏应显示 `src/utils/greet.ts`：

```ts title="src/utils/greet.ts"
export function greet(name: string): string {
  if (!name) {
    throw new Error('name is required');
  }
  return `Hello, ${name}!`;
}
```

## 代码块：行高亮（元数据语法）

`{2-4}` 标记的三行应有浅强调色背景：

```js title="example.js" {2-4}
function sum(a, b) {
  const result = a + b;
  return result;
}
```

## 代码块：行高亮（注解语法）

用 `// [!code highlight]` 标记的行应高亮：

```ts title="highlight.ts"
function process(data: string[]) {
  // [!code highlight]
  const filtered = data.filter(Boolean);
  // [!code highlight]
  const mapped = filtered.map((s) => s.toUpperCase());
  return mapped;
}
```

## 代码块：Diff 语法

`// [!code ++]` 行为绿色背景，`// [!code --]` 行为红色背景：

```ts title="diff.ts" ins={2,4} del={3}
function validate(input: string) {
  // [!code --]
  if (input.length > 0) {
  // [!code ++]
  if (input.trim().length > 0) {
    return true;
  }
  return false;
}
```

## 元数据 Diff

```ts ins={2,4} del={3}
const a = 1;
const b = 2;
const c = 3;
const d = 4;
```

第 2、4 行绿色，第 3 行红色。

## 代码块：终端命令

```bash title="终端"
pnpm add @shikijs/transformers shiki-copy-button
pnpm dev
```

## 代码块：无标题无语言

```text
这是一段纯文本，没有语言标识，标题栏应显示 TEXT。
```

## 引用与 Alert

普通引用块：

> 好的排版不是装饰，而是让读者忘记排版本身的存在。

> [!NOTE]
> 这是一条提示，背景应为浅蓝色。

> [!TIP]
> 这是一条技巧，背景应为浅绿色。

> [!IMPORTANT]
> 这是一条重要信息，背景应为浅紫色。

> [!WARNING]
> 这是一条警告，背景应为浅黄色。

> [!CAUTION]
> 这是一条危险提示，背景应为浅红色。

## 列表

- 第一项，检查项目符号是否为强调色
- 第二项，包含一个[列表内链接](https://example.com)
- 第三项

1. 有序列表第一项
2. 有序列表第二项
3. 有序列表第三项

## 图片与分割线

![示例图片](/images/test/sample.jpg)

---

分割线上方和下方各有一段文字。

## 脚注

这是一句带脚注的话[^1]。另一句带脚注的话[^2]。

[^1]: 第一条脚注的内容。

[^2]: 第二条脚注的内容。返回链接应为强调色。

## 收尾

最后一段检查文章底部与卡片之间的间距。文章下方应出现两张独立卡片：第一张显示「AI 辅助生成」，第二张显示版权声明和 CC 协议链接。