---
title: Shiki 代码块测试
published: 2026-11-15 10:00:00
description: 覆盖元数据高亮、注解高亮、注解 Diff、文件名、长行滚动、自动换行等所有代码块特性。
tags:
  - test
  - shiki
category: 测试
draft: false
lang: zh-CN
pinned: false
ai_level: AI-generate
---

## 1. 基础代码块

```ts
export function greet(name: string): string {
  return `Hello, ${name}!`;
}
```

## 2. 带文件名

用 `title="..."` 元数据，代码块顶部会显示文件名。

```ts title="src/utils/greet.ts"
export function greet(name: string): string {
  return `Hello, ${name}!`;
}
```

## 3. 元数据行高亮

`{2,4-5}` 标记的行应该有浅强调色背景。

```ts {2,4-5}
const a = 1;
const b = 2;
const c = 3;
const d = 4;
const e = 5;
```

## 4. 注解行高亮

`// [!code highlight]` 标记的行应该高亮，注解本身从输出中移除。

```ts
const a = 1;
const b = 2; // [!code highlight]
const c = 3;
const d = 4; // [!code highlight]
```

## 5. 注解 Diff

`// [!code --]` 行红色背景 + `-` 符号，`// [!code ++]` 行绿色背景 + `+` 符号。

```ts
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

## 6. 组合使用

同一代码块里混用元数据高亮和注解 Diff。

```ts {1}
const config = {
  // [!code --]
  host: 'localhost',
  // [!code ++]
  host: 'example.com',
  port: 8080,
};
```

## 7. 长行横向滚动

超长行不折行，出现横向滚动条。

```js
const veryLongLine = 'https://example.com/api/v1/users?page=1&limit=100&sort=created_at&order=desc&filter=active&include=profile,settings,preferences';
```

## 8. 自动换行

点击代码块右上角「换行」，长行折行显示，按钮变强调色。

```js
const veryLongLine = 'https://example.com/api/v1/users?page=1&limit=100&sort=created_at&order=desc&filter=active&include=profile,settings,preferences';
```

## 9. 多种语言

```js
const sum = (a, b) => a + b;
```

```python
def greet(name):
    return f"Hello, {name}!"
```

```go
func greet(name string) string {
    return "Hello, " + name + "!"
}
```

```rust
fn greet(name: &str) -> String {
    format!("Hello, {}!", name)
}
```

```bash
pnpm add @shikijs/transformers
pnpm dev
```

## 10. 无语言标识

没有语言标识的代码块，顶栏显示 `text`。

```
这是一段纯文本，没有语言标识。
```

## 11. 复制按钮

点击右上角「复制」，文字变「已复制」并变绿，2 秒后恢复。