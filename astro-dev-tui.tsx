// 运行: pnpm dlx tsx astro-dev-tui.tsx
// 依赖: pnpm add -D ink react chalk @types/react

import process from "node:process";
import fs from "node:fs";
import path from "node:path";
import { execFile, spawnSync } from "node:child_process";
import React, { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { render, Box, Text, useInput } from "ink";
import chalk from "chalk";
import { Worker } from "node:worker_threads";

const LOG_BUFFER = 1000;

type LogKind = "info" | "warn" | "error" | "hmr";
type LogLine = { time: string; text: string; kind: LogKind };
type View = "main" | "logs" | "errors";

const KIND_COLOR: Record<LogKind, (s: string) => string> = {
  info: (s) => s,
  warn: chalk.hex("#ffa500"),
  error: chalk.red,
  hmr: chalk.cyan,
};

const LEVEL_BADGE_STYLE: Record<LogKind, (s: string) => string> = {
  info: chalk.bgBlue.white.bold,
  warn: chalk.bgHex("#ffa500").black.bold,
  error: chalk.bgRed.white.bold,
  hmr: chalk.bgCyan.black.bold,
};

const SOURCE_COLORS: Record<string, (s: string) => string> = {
  vite: chalk.cyan.bold,
  astro: chalk.magenta.bold,
  content: chalk.green.bold,
  types: chalk.yellow.bold,
};
const sourceStyle = (name: string) => SOURCE_COLORS[name] ?? chalk.gray.bold;

// 状态码：剥掉括号取数字，2xx 绿，其余黄
function codeStyle(code: string) {
  const digits = code.replace(/\D/g, "");
  return digits.startsWith("2") ? chalk.green.bold : chalk.hex("#ffa500").bold;
}

const ANSI_RE = /\x1b\[[0-9;]*m/g;

function now(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function fmtMs(ms: number | null): string {
  if (ms == null) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

function useScreenSize(): { cols: number; rows: number } {
  const [size, setSize] = useState({
    cols: process.stdout.columns ?? 80,
    rows: process.stdout.rows ?? 24,
  });
  useEffect(() => {
    const onResize = () =>
      setSize({ cols: process.stdout.columns ?? 80, rows: process.stdout.rows ?? 24 });
    process.stdout.on("resize", onResize);
    return () => process.stdout.off("resize", onResize);
  }, []);
  return size;
}

function useElapsed(running: boolean): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - start), 100);
    return () => clearInterval(timer);
  }, [running]);
  return elapsed;
}

// Claude Code 式扫光
function Shimmer({
  text,
  running,
  speed = 50,
  spread = 6,
}: {
  text: string;
  running: boolean;
  speed?: number;
  spread?: number;
}) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setT((v) => v + 1), speed);
    return () => clearInterval(id);
  }, [running, speed]);
  if (!running) return <>{text}</>;
  const len = text.length;
  const period = len + spread * 2;
  const pos = ((t * 0.3) % period + period) % period;
  return (
    <>
      {[...text].map((ch, i) => {
        const raw = Math.abs(i - pos);
        const d = Math.min(raw, period - raw);
        const s = d <= spread ? (1 + Math.cos((d / spread) * Math.PI)) / 2 : 0;
        if (s > 0.8) return <Text key={i} color="white" bold>{ch}</Text>;
        if (s > 0.55) return <Text key={i} color="#e8e8e8">{ch}</Text>;
        if (s > 0.3) return <Text key={i} color="#b5b5b5">{ch}</Text>;
        return <Text key={i} color="#8a8a8a">{ch}</Text>;
      })}
    </>
  );
}

const WORKER_SRC = `\
// astro-dev-worker.mjs（由 astro-dev-tui.tsx 自动生成）
import { parentPort, workerData } from "node:worker_threads";
import { pathToFileURL } from "node:url";

globalThis.__astroTuiSink = (msg) => {
  parentPort.postMessage({ type: "log", ...msg });
};

let server = null;

async function start() {
  const astro = await import("astro");
  const t0 = performance.now();
  parentPort.postMessage({ type: "boot" });
  server = await astro.dev({
    root: workerData.root,
    logger: { entrypoint: pathToFileURL(workerData.logger).href },
  });
  const readyMs = Math.round(performance.now() - t0);
  const address = server.address;
  const host = address.address === "::" ? "localhost" : address.address;
  parentPort.postMessage({ type: "ready", readyMs, url: "http://" + host + ":" + address.port });
  server.watcher.on("error", (err) => {
    parentPort.postMessage({ type: "log", level: "error", label: null, message: String(err) });
  });
}

parentPort.on("message", async (msg) => {
  if (msg.type === "stop") {
    try { if (server) { await server.stop(); server = null; } } catch {}
    parentPort.postMessage({ type: "stopped" });
  }
});

start().catch((err) => {
  parentPort.postMessage({ type: "startError", message: String(err) });
});
`;

// ---------- 模块级 dev store ----------

const devState = {
  logs: [] as LogLine[],
  booted: false,
  ready: false,
  readyMs: null as number | null,
  url: null as string | null,
  failed: false,
};
const subs = new Set<() => void>();
let workerRef: Worker | null = null;

function notify() {
  subs.forEach((f) => f());
}

function handleMessage(msg: any) {
  if (msg.type === "log") {
    const raw = (msg.label ? `[${msg.label}] ${msg.message}` : msg.message)
      .replace(ANSI_RE, "")
      .replace(/^\[SKIP_FORMAT\]\s*/i, "")
      .replace(/[ \t]{2,}/g, " ")
      .trimEnd();
    const kind: LogKind =
      msg.level === "error" ? "error"
      : msg.level === "warn" ? "warn"
      : /hmr update|page reload/i.test(msg.message) ? "hmr"
      : "info";
    devState.logs = [...devState.logs.slice(-LOG_BUFFER), { time: now(), text: raw, kind }];
  } else if (msg.type === "boot") {
    devState.booted = true;
  } else if (msg.type === "ready") {
    devState.readyMs = msg.readyMs;
    devState.url = msg.url;
    devState.ready = true;
  } else if (msg.type === "startError") {
    devState.logs = [
      ...devState.logs.slice(-LOG_BUFFER),
      { time: now(), text: `dev server failed to start: ${msg.message}`, kind: "error" },
    ];
    devState.failed = true;
  }
  notify();
}

function spawnWorker() {
  if (workerRef) {
    workerRef.terminate();
    workerRef = null;
  }
  Object.assign(devState, {
    logs: [],
    booted: false,
    ready: false,
    readyMs: null,
    url: null,
    failed: false,
  });
  notify();
  const workerPath = path.join(import.meta.dirname, "astro-dev-worker.mjs");
  fs.writeFileSync(workerPath, WORKER_SRC);
  const w = new Worker(workerPath, {
    workerData: {
      root: path.resolve(process.cwd()),
      logger: path.join(import.meta.dirname, "tui-logger.mjs"),
    },
  });
  workerRef = w;
  w.on("message", handleMessage);
  w.on("error", () => {});
}

spawnWorker();

function shutdownDev(): Promise<void> {
  return new Promise((resolve) => {
    const w = workerRef;
    if (!w) return resolve();
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        resolve();
      }
    };
    w.once("exit", finish);
    w.once("message", (msg: any) => {
      if (msg?.type === "stopped") finish();
    });
    try {
      w.postMessage({ type: "stop" });
    } catch {}
    setTimeout(finish, 2500);
  });
}

function openBrowser(url: string | null) {
  if (!url) return;
  execFile("termux-open-url", [url], (err) => {
    if (err) execFile("xdg-open", [url], () => {});
  });
}

// 复制到剪贴板：termux-clipboard-set → xclip → wl-copy
function copyToClipboard(text: string): boolean {
  const tryCmd = (cmd: string, args: string[]) => {
    const r = spawnSync(cmd, args, { input: text, timeout: 3000 });
    return r.status === 0;
  };
  return (
    tryCmd("termux-clipboard-set", []) ||
    tryCmd("xclip", ["-selection", "clipboard"]) ||
    tryCmd("wl-copy", [])
  );
}

let inkUnmount: (() => void) | null = null;

function useDevServer() {
  const [, force] = useReducer((c: number) => c + 1, 0);
  useEffect(() => {
    subs.add(force);
    force();
    return () => {
      subs.delete(force);
    };
  }, []);
  return {
    ...devState,
    restart: spawnWorker,
    shutdown: shutdownDev,
  };
}

function parseLastLog(
  lastLog: LogLine | null,
): { badge: string; bg: string; fg: string; label: string } | null {
  if (!lastLog) return null;

  if (lastLog.kind === "error") {
    const name = lastLog.text.match(/\[([^\]]+)\]/)?.[1] ?? "error";
    return { badge: "ERR", bg: "red", fg: "white", label: name };
  }

  const req = lastLog.text.match(/\[(\d{3})\]\s+(\S+)(?:\s+(\d+)ms)?/);
  if (req) {
    const code = req[1];
    const bg = code.startsWith("2") ? "green" : "#ffa500";
    return {
      badge: code,
      bg,
      fg: "black",
      label: req[2] + (req[3] ? ` ${req[3]}ms` : ""),
    };
  }

  if (lastLog.kind === "warn") {
    return { badge: "WARN", bg: "#ffa500", fg: "black", label: lastLog.text };
  }

  return {
    badge: lastLog.kind.toUpperCase(),
    bg: "blue",
    fg: "white",
    label: lastLog.text,
  };
}

function ScreenRestore(): null {
  useEffect(() => {
    const restore = () => process.stdout.write("\x1b[?1049l");
    process.on("exit", restore);
    process.on("SIGINT", restore);
    process.on("SIGTERM", restore);
    return () => {
      process.off("exit", restore);
      process.off("SIGINT", restore);
      process.off("SIGTERM", restore);
      restore();
    };
  }, []);
  return null;
}

// ---------- CJK 宽度感知切行 ----------

type Seg = { text: string; style: (s: string) => string };

function charW(ch: string): number {
  const cp = ch.codePointAt(0) ?? 0;
  return (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1faff) ||
    cp >= 0x20000
  ) ? 2 : 1;
}

function layoutSegments(segs: Seg[], width: number): string[] {
  const rows: Array<Array<{ ch: string; style: (s: string) => string }>> = [];
  let cur: Array<{ ch: string; style: (s: string) => string }> = [];
  let curW = 0;
  const flush = () => {
    if (cur.length > 0) {
      rows.push(cur);
      cur = [];
      curW = 0;
    }
  };
  for (const seg of segs) {
    for (const ch of seg.text) {
      const w = charW(ch);
      if (curW + w > width && cur.length > 0) flush();
      cur.push({ ch, style: seg.style });
      curW += w;
    }
  }
  flush();
  return rows.map((r) => r.map((c) => c.style(c.ch)).join(""));
}

function buildLogRows(logs: LogLine[], width: number): Array<{ key: string; text: string }> {
  const rows: Array<{ key: string; text: string }> = [];
  const PAD = "  ";

  logs.forEach((rec, i) => {
    const prefixSegs: Seg[] = [
      { text: rec.time, style: chalk.gray },
      { text: " ", style: (s) => s },
      { text: ` ${rec.kind.toUpperCase()} `, style: LEVEL_BADGE_STYLE[rec.kind] },
      { text: " ", style: (s) => s },
    ];

    const contentSegs = (seg: string): Seg[] => {
      const codeM = seg.match(/^(\[\d{3}\])(.*)$/);
      if (codeM) {
        return [
          { text: codeM[1], style: codeStyle(codeM[1]) },
          { text: codeM[2], style: KIND_COLOR[rec.kind] },
        ];
      }
      const srcM = seg.match(/^\[([a-z][\w.-]*)\](.*)$/i);
      if (srcM) {
        return [
          { text: `[${srcM[1]}]`, style: sourceStyle(srcM[1]) },
          { text: srcM[2], style: KIND_COLOR[rec.kind] },
        ];
      }
      return [{ text: seg, style: KIND_COLOR[rec.kind] }];
    };

    const segs = rec.text.split("\n");
    if (segs.length === 1) {
      layoutSegments([...prefixSegs, ...contentSegs(segs[0])], width).forEach((text, j) =>
        rows.push({ key: `${i}-${j}`, text }),
      );
    } else {
      layoutSegments(prefixSegs, width).forEach((text, j) =>
        rows.push({ key: `${i}-p${j}`, text }),
      );
      segs.forEach((seg, j) => {
        layoutSegments([{ text: PAD, style: (s) => s }, ...contentSegs(seg)], width).forEach(
          (text, k) => rows.push({ key: `${i}-${j}-${k}`, text }),
        );
      });
    }
  });

  return rows;
}

function ProgressBar({ p, width = 24 }: { p: number; width?: number }) {
  const clamped = Math.max(0, Math.min(1, p));
  const filled = Math.round(clamped * width);
  return (
    <Text>
      <Text color="cyan" bold>{"-".repeat(filled)}</Text>
      <Text color="gray">{"-".repeat(width - filled)}</Text>
      <Text dimColor>{` ${Math.round(clamped * 100)}%`}</Text>
    </Text>
  );
}

function HintBar({ pairs }: { pairs: Array<[string, string]> }) {
  return (
    <Box paddingLeft={1}>
      {pairs.map(([key, word], i) => (
        <React.Fragment key={key}>
          {i > 0 && <Text dimColor> · </Text>}
          <Text> </Text>
          <Text color="white" bold>{key}</Text>
          <Text> {word}</Text>
        </React.Fragment>
      ))}
    </Box>
  );
}

// 可滚动的日志/错误面板（logs 与 errors 共用）
function ScrollPanel({
  title,
  logs,
  rows,
  cols,
  copiedMsg,
}: {
  title: string;
  logs: LogLine[];
  rows: number;
  cols: number;
  copiedMsg: string | null;
}) {
  const [scrollOffset, setScrollOffset] = useState(0);
  const viewHeight = Math.max(1, rows - 4);
  const contentWidth = Math.max(10, cols - 4);

  const logRows = useMemo(() => buildLogRows(logs, contentWidth), [logs, contentWidth]);
  const maxOffset = Math.max(0, logRows.length - viewHeight);
  const offset = Math.min(scrollOffset, maxOffset);
  const hiddenAbove = Math.max(0, logRows.length - viewHeight - offset);
  const hiddenBelow = Math.min(offset, logRows.length);
  const visibleStart = Math.max(0, logRows.length - viewHeight - offset);
  const visibleRows = logRows.slice(visibleStart, visibleStart + viewHeight);

  useInput((input, key) => {
    if (key.upArrow || input === "k") setScrollOffset((o) => Math.min(maxOffset, o + 1));
    if (key.downArrow || input === "j") setScrollOffset((o) => Math.max(0, o - 1));
    if (input === "g") setScrollOffset(maxOffset);
    if (input === "G") setScrollOffset(0);
  });

  return (
    <Box flexDirection="column" height={rows} width={cols}>
      <Box paddingLeft={1}>
        <Text bold color="cyan">◆ {title}</Text>
        <Text dimColor>  {logs.length} 条</Text>
      </Box>
      <Box height={1} paddingX={2}>
        <Text wrap="truncate">
          {hiddenAbove > 0 && (
            <Text color="cyan" bold>▲ {hiddenAbove} more above • scroll to see</Text>
          )}
        </Text>
      </Box>
      <Box flexDirection="column" paddingX={2} height={viewHeight} width={cols}>
        {Array.from({ length: viewHeight }, (_, i) => {
          const row = visibleRows[i];
          return <Text key={i} wrap="truncate">{row ? row.text : ""}</Text>;
        })}
        {logs.length === 0 && <Text dimColor> 暂无记录</Text>}
      </Box>
      <Box height={1} paddingX={2}>
        <Text wrap="truncate">
          {hiddenBelow > 0 && (
            <Text color="cyan" bold>▼ {hiddenBelow} more below • scroll to see</Text>
          )}
        </Text>
      </Box>
      <Box height={1} paddingLeft={1}>
        {copiedMsg ? (
          <Text color="green" bold>{copiedMsg}</Text>
        ) : (
          <HintBar
            pairs={[
              ["↑↓", "scroll"],
              ["g", "top"],
              ["G", "bottom"],
              ["j/k", "line"],
              ...(title.includes("Error") ? ([["c", "copy"]] as Array<[string, string]>) : []),
              ...(title.includes("Error") ? ([["e", "close"]] as Array<[string, string]>) : []),
              ...(!title.includes("Error") ? ([["l", "close"]] as Array<[string, string]>) : []),
              ["q", "quit"],
            ]}
          />
        )}
      </Box>
    </Box>
  );
}

type Phase = "running" | "shuttingDown";

function App(): React.ReactElement {
  const [view, setView] = useState<View>("main");
  const [phase, setPhase] = useState<Phase>("running");
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const { cols, rows } = useScreenSize();
  const { logs, booted, ready, readyMs, url, failed, restart, shutdown } = useDevServer();
  const elapsedMs = useElapsed(phase === "running" && booted && !ready && !failed);
  const elapsed = elapsedMs / 1000;
  const sessionStart = useRef(Date.now()).current;
  const summaryRef = useRef("");
  const exitLogsRef = useRef<LogLine[]>([]);

  const errors = useMemo(() => logs.filter((l) => l.kind === "error"), [logs]);
  const counts = {
    hmr: logs.filter((l) => l.kind === "hmr").length,
    warn: logs.filter((l) => l.kind === "warn").length,
    err: errors.length,
  };

  const lastLog = logs.length > 0 ? logs[logs.length - 1] : null;
  const lastSummary = parseLastLog(lastLog);

  const version = useMemo(() => {
    for (const l of logs) {
      const m = l.text.match(/astro v([\d.]+)/);
      if (m) return m[1];
    }
    return "";
  }, [logs]);

  const milestones = useMemo(() => {
    const has = (re: RegExp) => logs.some((l) => re.test(l.text));
    return [
      booted,
      has(/\[vite\] connected/),
      has(/\[types\] Generated/),
      has(/\[content\] Synced content/),
      has(/astro v[\d.]+ ready in/),
      has(/watching for file changes/i),
    ];
  }, [logs, booted]);
  const stepsDone = milestones.filter(Boolean).length;

  const requestQuit = () => {
    exitLogsRef.current = logs;
    const dur = Math.max(0, Math.round((Date.now() - sessionStart) / 1000));
    const mm = Math.floor(dur / 60);
    const ss = dur % 60;
    summaryRef.current =
      `本次会话 ${mm}m ${String(ss).padStart(2, "0")}s` +
      ` · dev 启动用时 ${fmtMs(readyMs)}` +
      ` · 日志 ${logs.length} 条（ERR ${counts.err} · WARN ${counts.warn} · HMR ${counts.hmr}）`;
    setPhase("shuttingDown");
  };

  useEffect(() => {
    if (phase !== "shuttingDown") return;
    (async () => {
      await shutdown();
      inkUnmount?.();
      const out: string[] = [];
      for (const l of exitLogsRef.current) {
        const badge = LEVEL_BADGE_STYLE[l.kind](` ${l.kind.toUpperCase()} `);
        out.push(`${chalk.gray(l.time)} ${badge} ${KIND_COLOR[l.kind](l.text)}`);
      }
      if (out.length > 0) process.stdout.write(out.join("\n") + "\n");
      process.stdout.write("\n" + chalk.green("✔ ") + summaryRef.current + "\n");
      process.exit(0);
    })();
  }, [phase]);

  const showToast = (msg: string) => {
    setCopiedMsg(msg);
    setTimeout(() => setCopiedMsg(null), 2000);
  };

  useInput((input, key) => {
    if (phase === "shuttingDown") return;
    if (input === "q") {
      requestQuit();
      return;
    }
    if (view === "errors" && input === "c") {
      const text = errors
        .map((l) => `${l.time} ${l.kind.toUpperCase()} ${l.text}`)
        .join("\n");
      showToast(copyToClipboard(text) ? "✔ copied " + errors.length + " errors" : "✖ copy failed");
      return;
    }
    if (input === "r") {
      restart();
      setView("main");
      return;
    }
    if (input === "o") {
      openBrowser(url);
      return;
    }
    if (input === "l") {
      setView((v) => (v === "logs" ? "main" : "logs"));
      return;
    }
    if (input === "e") {
      setView((v) => (v === "errors" ? "main" : "errors"));
      return;
    }
  });

  if (view === "logs") {
    return (
      <ScrollPanel
        title="Logs"
        logs={logs}
        rows={rows}
        cols={cols}
        copiedMsg={copiedMsg}
      />
    );
  }

  if (view === "errors") {
    return (
      <ScrollPanel
        title="Errors"
        logs={errors}
        rows={rows}
        cols={cols}
        copiedMsg={copiedMsg}
      />
    );
  }

  const starting = phase === "running" && !ready && !failed;

  const rightStatus = phase === "shuttingDown"
    ? "shutting down…"
    : failed
      ? "failed"
      : ready
        ? `ready in ${fmtMs(readyMs)}`
        : `starting… ${elapsed.toFixed(1)}s`;

  return (
    <Box flexDirection="column" height={rows} width={cols} justifyContent="flex-end">
      <Box paddingLeft={1} width={cols - 2} justifyContent="space-between">
        <Box>
          <Text color="magenta" bold>⣠⣦⣠⡀</Text>
          <Text>  </Text>
          <Text bold>Astro{version ? ` ${version}` : ""}</Text>
        </Box>
        <Text dimColor={phase !== "shuttingDown" && ready}>{rightStatus}</Text>
      </Box>

      {/* 启动进度条（启动期间 Local/Network 不显示） */}
      {starting && (
        <Box paddingLeft={3} marginTop={1}>
          <ProgressBar p={stepsDone / 6} />
          <Text dimColor> Starting…</Text>
        </Box>
      )}

      {/* Local / Network：仅就绪后显示 */}
      {ready && url && (
        <Box paddingLeft={1} marginTop={1}>
          <Text>  </Text>
          <Text>Local   </Text>
          <Text color="cyan" underline>{url}</Text>
        </Box>
      )}
      {ready && (
        <Box paddingLeft={1}>
          <Text>  </Text>
          <Text>Network </Text>
          <Text dimColor>use --host to expose</Text>
        </Box>
      )}

      {/* 警告 / 错误概览（e 进入错误面板） */}
      {counts.warn > 0 && (
        <Box paddingLeft={1} marginTop={1}>
          <Text>  </Text>
          <Text color="yellow" bold>⚠ </Text>
          <Text color="yellow">{counts.warn} warning{counts.warn > 1 ? "s" : ""}</Text>
        </Box>
      )}
      {counts.err > 0 && (
        <Box paddingLeft={1}>
          <Text>  </Text>
          <Text color="red" bold>✖ </Text>
          <Text color="red">{counts.err} error{counts.err > 1 ? "s" : ""} </Text>
          <Text dimColor>(e to view)</Text>
        </Box>
      )}

      <Box paddingLeft={1} marginTop={1}>
        {phase === "shuttingDown" ? (
          <>
            <Text backgroundColor="#ffa500" color="black" bold> STOP  </Text>
            <Text dimColor> shutting down…</Text>
          </>
        ) : ready ? (
          <>
            <Text backgroundColor="green" color="black" bold> READY </Text>
            <Text dimColor> </Text>
            <Shimmer text="watching for changes" running={ready} />
          </>
        ) : failed ? (
          <>
            <Text backgroundColor="red" color="white" bold> FAILED </Text>
            <Text dimColor> press e to view errors</Text>
          </>
        ) : (
          <>
            <Text backgroundColor="blue" color="white" bold> START </Text>
            <Text dimColor> </Text>
            <Shimmer text="starting dev server…" running={starting} />
          </>
        )}
      </Box>

      {lastSummary && (
        <Box paddingLeft={1} marginTop={1}>
          <Text backgroundColor={lastSummary.bg} color={lastSummary.fg} bold>
            {" " + lastSummary.badge + " "}
          </Text>
          <Text> </Text>
          {lastSummary.label ? <Text wrap="truncate">{lastSummary.label}</Text> : null}
        </Box>
      )}

      <Box marginTop={1}>
        <HintBar
          pairs={[
            ["r", "restart"],
            ["o", "open"],
            ["l", "logs"],
            ["e", "errors"],
            ["q", "quit"],
          ]}
        />
      </Box>
    </Box>
  );
}

// 进入 alternate screen，退出时还原
process.stdout.write("\x1b[?1049h\x1b[H");

const inkInstance = render(
  <>
    <ScreenRestore />
    <App />
  </>,
  { exitOnCtrlC: true },
);
inkUnmount = () => inkInstance.unmount();
