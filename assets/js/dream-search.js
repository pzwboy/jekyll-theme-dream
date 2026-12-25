(function () {
  var root = null;
  var input = null;
  var results = null;
  var indexUrl = '';
  var indexData = null;
  var loading = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadIndex() {
    if (indexData) return Promise.resolve(indexData);
    if (loading) return loading;
    loading = fetch(indexUrl)
      .then(function (res) { return res.json(); })
      .then(function (data) { indexData = data || []; return indexData; })
      .catch(function () { indexData = []; return indexData; });
    return loading;
  }

  function render(items, keyword) {
    if (!items.length) {
      results.innerHTML = '<div class="dream-search-empty">没有找到相关文章</div>';
      return;
    }
    results.innerHTML = items.map(function (item) {
      var excerpt = item.excerpt || '';
      if (keyword && excerpt) {
        try {
          var reg = new RegExp('(' + keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
          excerpt = escapeHtml(excerpt).replace(reg, '<mark>$1</mark>');
        } catch (e) { excerpt = escapeHtml(excerpt); }
      } else {
        excerpt = escapeHtml(excerpt);
      }
      var tags = (item.tags || []).join(' / ');
      return '<a class="dream-search-item" href="' + escapeHtml(item.url) + '">' +
        '<div class="title">' + escapeHtml(item.title) + '</div>' +
        '<div class="meta">' + escapeHtml(item.date || '') + (tags ? ' · ' + escapeHtml(tags) : '') + '</div>' +
        '<div class="excerpt">' + excerpt + '</div>' +
        '</a>';
    }).join('');
  }

  function search() {
    var keyword = (input.value || '').trim();
    if (!keyword) {
      results.innerHTML = '';
      return;
    }
    loadIndex().then(function (data) {
      var lower = keyword.toLowerCase();
      var matched = data.filter(function (item) {
        var text = [item.title, item.excerpt, (item.tags || []).join(' '), (item.categories || []).join(' ')].join(' ').toLowerCase();
        return text.indexOf(lower) !== -1;
      }).slice(0, 20);
      render(matched, keyword);
    });
  }

  function open() {
    if (!root) return;
    root.classList.add('active');
    root.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('disable-scroll');
    setTimeout(function () { input.focus(); }, 30);
    loadIndex();
  }

  function close() {
    if (!root) return;
    root.classList.remove('active');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('disable-scroll');
  }

  function init() {
    root = document.getElementById('dream-search');
    if (!root) return;
    input = document.getElementById('dream-search-input');
    results = document.getElementById('dream-search-results');
    indexUrl = root.getAttribute('data-index') || '/search.json';

    root.querySelector('.dream-search-mask').addEventListener('click', close);
    document.getElementById('dream-search-close').addEventListener('click', close);
    input.addEventListener('input', search);
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        open();
      }
    });
  }

  window.DreamSearch = { open: open, close: close };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
