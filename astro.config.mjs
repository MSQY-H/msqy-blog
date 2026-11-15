import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import swup from '@swup/astro';
import icon from 'astro-icon';
import { satteri } from '@astrojs/markdown-satteri';
import { satteriGithubAlerts } from '@mirrordown/sat-github-alerts';
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationHighlight,
} from '@shikijs/transformers';
import { satteriCodeBlock } from './src/plugins/satteri-code-block.mts';

export default defineConfig({
  site: 'https://example.com',
  markdown: {
    processor: satteri({
      mdastPlugins: [satteriGithubAlerts(), satteriCodeBlock()],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark-dimmed',
      },
      defaultColor: false,
      wrap: false,
      transformers: [
        transformerMetaHighlight(),
        transformerNotationDiff(),
        transformerNotationHighlight(),
      ],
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