let scrollHandler: (() => void) | null = null;

function initReveal() {
  const els = document.querySelectorAll('.reveal:not(.visible)');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );
  els.forEach((el) => io.observe(el));
}

function initLocalNav() {
  const nav = document.querySelector<HTMLElement>('[data-localnav]');
  if (!nav) return;

  const toggle = nav.querySelector<HTMLButtonElement>('[data-localnav-toggle]');

  if (scrollHandler) {
    window.removeEventListener('scroll', scrollHandler);
    scrollHandler = null;
  }

  const onScroll = () => {
    if (window.scrollY > 80) nav.classList.add('visible');
    else {
      nav.classList.remove('visible');
      nav.classList.remove('expanded');
      toggle?.setAttribute('aria-expanded', 'false');
    }
  };
  scrollHandler = onScroll;
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toggle) {
    toggle.addEventListener('click', () => {
      const expanded = nav.classList.toggle('expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
    });
  }
}

function init() {
  initReveal();
  initLocalNav();
}

init();

// Swup 切换页面后重新初始化
document.addEventListener('swup:page:view', init);