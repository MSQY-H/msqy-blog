---
title: 排版与功能测试
published: 2026-11-14 10:00:00
description: 一段覆盖标题、列表、引用、链接、代码块、GitHub Alert、脚注等所有元素的内容，用来检查文章页的渲染是否完整。
tags:
  - test
  - typography
category: 测试
image: /images/test/sample.jpg
draft: false
lang: zh-CN
pinned: false
ai_level: AI-help
---

这是文章的第一段，用来建立正文的阅读节奏。段落里包含 **加粗文字**、*斜体文字*、`行内代码` 和[一个普通链接](https://astro.build)，用来检查行内元素的视觉重量是否协调。

第二段紧接其后，检查段落间距是否稳定。链接悬停时，一条强调色下划线应该从左向右划过文字底部。

## 一级标题：列表与层级

这是第一个 H2。标题前面有一个主题色方块，方块里是白色的 `#` 图标。

无序列表如下：

- 第一项，检查项目符号的颜色是否为强调色
- 第二项，检查项与项之间的间距是否收紧
- 第三项，包含一个[列表内的链接](https://example.com)，检查链接在列表里的表现

有序列表如下：

1. 列表的上边距与段落一致
2. 列表项的上下间距比段落更小
3. 列表结束后，与下一段的距离回到段落间距

### 二级标题：细分内容

这是 H3，标题左侧有一条蓝色竖线。字号比 H2 小一档，上边距也更小。

#### 三级标题：更细的层级

这是 H4，同样带蓝色竖线，字号继续递减。

## 引用与 Alert

普通引用块的样式是左侧一条竖线，加浅灰背景：

> 好的排版不是装饰，而是让读者忘记排版本身的存在。
>
> 第二段引用用来检查多段落引用的间距。

### GitHub Alert 五种类型

> [!NOTE]
> 这是一条提示，用来验证 `NOTE` 类型的渲染。背景应该是浅蓝色。

> [!TIP]
> 这是一条技巧，背景应该是浅绿色。

> [!IMPORTANT]
> 这是一条重要信息，背景应该是浅紫色。

> [!WARNING]
> 这是一条警告，背景应该是浅黄色。

> [!CAUTION]
> 这是一条危险提示，背景应该是浅红色。

## 代码

行内代码长这样：`const result = items.filter(Boolean)`。它在正文里应该有一个浅灰背景和圆角，垂直位置对齐文字中线。

带文件名和行号的代码块：

```ts title="src/utils/group.ts"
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

带行高亮的代码块：

```js title="example.js" {2-4}
function sum(a, b) {
  // 这三行会被高亮
  const result = a + b;
  return result;
}
```

终端命令的代码块：

```bash
pnpm add astro-expressive-code
pnpm dev
```

## 图片与分割线

下面是一张图片，用来检查圆角、上边距和宽度约束：

![示例图片](/images/test/sample.jpg)

图片之后接一段文字，确认图片下方没有多余的空白。

---

上面是一条分割线，用来分隔内容区块。

## 脚注

这是一句带脚注的话[^1]。脚注应该出现在文末，用分割线和正文隔开，字号比正文小一号。

这是另一句带脚注的话[^2]，用来检查多个脚注的排列和返回链接。

[^1]: 这是第一条脚注的内容，用来检查脚注区域的字号、行高和分隔线。

[^2]: 这是第二条脚注的内容。返回链接应该是强调色，并且没有下划线。

## 收尾

最后一段用来检查文章底部与页脚之间的间距。文章下面应该出现 AI 参与程度卡片（显示「AI 辅助生成」）和版权声明卡片，两张卡片各自独立，间距 12px。