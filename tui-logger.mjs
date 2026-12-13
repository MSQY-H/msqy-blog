// tui-logger.mjs
export default function astroTuiLogger() {
  return {
    write(message) {
      globalThis.__astroTuiSink?.(message);
    },
  };
}
