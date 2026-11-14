import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import swup from '@swup/astro';
import icon from 'astro-icon';
import { satteri } from '@astrojs/markdown-satteri';
import { satteriGithubAlerts } from '@mirrordown/sat-github-alerts';

export default defineConfig({
  site: 'https://example.com',
  markdown: {
    processor: satteri({
      mdastPlugins: [satteriGithubAlerts()],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-dimmed',
      },
      defaultColor: false,
      wrap: false,
    },
  },
  integrations: [
    svelte(),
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