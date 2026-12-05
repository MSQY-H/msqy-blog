let codeActionsBound = false;

function initCodeActions() {
  if (codeActionsBound) return;
  codeActionsBound = true;

  document.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;

    const copyBtn = target.closest<HTMLButtonElement>('.code-block-copy');
    if (copyBtn) {
      const wrapper = copyBtn.closest('.code-block');
      const code = wrapper?.querySelector('pre code')?.textContent ?? '';
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = '已复制';
        copyBtn.classList.add('success');
        window.setTimeout(() => {
          copyBtn.textContent = '复制';
          copyBtn.classList.remove('success');
        }, 2000);
      } catch {
        // 复制失败时不改变按钮状态
      }
      return;
    }

    const wrapBtn = target.closest<HTMLButtonElement>('.code-block-wrap');
    if (wrapBtn) {
      const wrapper = wrapBtn.closest<HTMLElement>('.code-block');
      if (!wrapper) return;
      const wrapped = wrapper.getAttribute('data-wrapped') === 'true';
      wrapper.setAttribute('data-wrapped', String(!wrapped));
      wrapBtn.classList.toggle('active', !wrapped);
    }
  });
}

function initPostMetaCards() {
  document
    .querySelectorAll<HTMLElement>('[data-post-meta-cards]')
    .forEach((root) => {
      if (root.dataset.initialized === 'true') return;
      root.dataset.initialized = 'true';

      const track = root.querySelector<HTMLElement>('[data-cards-track]');
      const fadeLeft = root.querySelector<HTMLElement>('[data-cards-fade-left]');
      const fadeRight = root.querySelector<HTMLElement>('[data-cards-fade-right]');
      const cards = track?.querySelectorAll<HTMLElement>('.post-meta-card');
      const dots = root.querySelectorAll<HTMLElement>('[data-dot]');
      const prevBtn = root.querySelector<HTMLButtonElement>('[data-cards-prev]');
      const nextBtn = root.querySelector<HTMLButtonElement>('[data-cards-next]');

      if (!track || !cards || cards.length === 0 || !prevBtn || !nextBtn) return;

      let cardStep = 0;

      const measure = () => {
        const card = cards[0].getBoundingClientRect();
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        cardStep = card.width + gap;
      };

      const updateState = () => {
        const trackRect = track.getBoundingClientRect();
        const maxScroll = track.scrollWidth - track.clientWidth;
        const atStart = track.scrollLeft <= 2;
        const atEnd = track.scrollLeft >= maxScroll - 2;

        let activeIndex = 0;
        if (atEnd) {
          activeIndex = cards.length - 1;
        } else if (atStart) {
          activeIndex = 0;
        } else {
          let minDistance = Infinity;
          cards.forEach((card, i) => {
            const cardRect = card.getBoundingClientRect();
            const distance = Math.abs(cardRect.left - trackRect.left);
            if (distance < minDistance) {
              minDistance = distance;
              activeIndex = i;
            }
          });
        }

        dots.forEach((dot, i) => {
          dot.classList.toggle('active', i === activeIndex);
        });

        prevBtn.disabled = atStart;
        nextBtn.disabled = atEnd;

        if (fadeLeft) {
          fadeLeft.classList.toggle('is-hidden', atStart || maxScroll <= 0);
        }
        if (fadeRight) {
          fadeRight.classList.toggle('is-hidden', atEnd || maxScroll <= 0);
        }
      };

      prevBtn.addEventListener('click', () => {
        track.scrollBy({ left: -cardStep, behavior: 'smooth' });
      });

      nextBtn.addEventListener('click', () => {
        track.scrollBy({ left: cardStep, behavior: 'smooth' });
      });

      track.addEventListener(
        'scroll',
        () => {
          window.requestAnimationFrame(updateState);
        },
        { passive: true }
      );

      measure();
      updateState();

      if ('ResizeObserver' in window) {
        new ResizeObserver(() => {
          measure();
          updateState();
        }).observe(track);
      }
    });
}

function init() {
  initCodeActions();
  initPostMetaCards();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

document.addEventListener('swup:page:view', init);