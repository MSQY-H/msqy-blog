import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import swup from '@swup/astro';
import icon from 'astro-icon';
import expressiveCode from 'astro-expressive-code';
import { satteri } from '@astrojs/markdown-satteri';
import { satteriGithubAlerts } from '@mirrordown/sat-github-alerts';

export default defineConfig({
  site: 'https://example.com',
  markdown: {
    processor: satteri({
      mdastPlugins: [satteriGithubAlerts()],
    }),
  },
  integrations: [
    svelte(),
    expressiveCode({
      themes: ['github-light', 'github-dark-dimmed'],
      themeCssSelector: (theme) => `[data-theme="${theme.type}"]`,
      defaultProps: {
        showLineNumbers: true,
        wrap: true,
      },
      styleOverrides: {
        borderRadius: '12px',
        codeFontSize: '13.5px',
        codeLineHeight: '1.6',
      },
    }),
    swup({
      theme: false,
      animationClass: 'transition-',
      containers: ['#swup-container'],
      cache: true,
      preload: true,
      updateHead: true,
      globalInstance: true,
    }),
    icon({
      include: {
        'material-symbols': ['*'],
      },
    }),
  ],
});