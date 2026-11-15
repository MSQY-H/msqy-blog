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

function init() {
  initCodeActions();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

document.addEventListener('swup:page:view', init);