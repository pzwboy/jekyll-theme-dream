/* Jekyll 静态站适配：将 Markdown 中的公式按 KaTeX 自动渲染（Halo 由服务端生成公式占位）。 */
(function () {
  function renderMath() {
    if (typeof window.renderMathInElement !== 'function') return;
    document.querySelectorAll('.main-content').forEach(function (el) {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false },
          { left: '$', right: '$', display: false }
        ],
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option'],
        throwOnError: false
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderMath);
  } else {
    renderMath();
  }

  if (window.jQuery) {
    window.jQuery(document).on('pjax:success', renderMath);
  }
})();
