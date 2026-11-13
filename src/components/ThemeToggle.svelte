<script lang="ts">
  import Icon from '@iconify/svelte';
  import { onMount } from 'svelte';

  let theme = $state<'light' | 'dark'>('light');

  onMount(() => {
    theme = (document.documentElement.dataset.theme as 'light' | 'dark') || 'light';
  });

  function toggle() {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }
</script>

<button class="nav-icon-btn" type="button" onclick={toggle} aria-label="切换主题">
  <span class="icon-stack">
    <span class="icon-layer" class:visible={theme === 'dark'}>
      <Icon icon="material-symbols:light-mode" width={20} />
    </span>
    <span class="icon-layer" class:visible={theme !== 'dark'}>
      <Icon icon="material-symbols:dark-mode" width={20} />
    </span>
  </span>
</button>

<style>
  .nav-icon-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: none;
    padding: 0;
    color: var(--text);
    cursor: pointer;
    flex: none;
    -webkit-tap-highlight-color: transparent;
    transition: opacity 0.2s ease;
  }
  .nav-icon-btn:hover { opacity: 0.6; }
  .nav-icon-btn :global(svg) { display: block; }

  /* 主题图标叠层动画 */
  .icon-stack {
    position: relative;
    width: 20px;
    height: 20px;
    display: block;
  }
  .icon-layer {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transform: scale(0.6) rotate(-90deg);
    transition: opacity 0.3s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .icon-layer.visible {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .icon-layer { transition: none; }
  }
</style>