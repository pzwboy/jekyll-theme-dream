(function () {
  var STORAGE_KEY = 'dream-search-history';
  var MAX_HISTORY = 10;

  var root = null;
  var input = null;
  var results = null;
  var section = null;
  var clearBtn = null;

  var indexUrl = '';
  var indexData = null;
  var indexLoading = null;

  var historyList = [];
  var items = [];
  var activeIndex = -1;
  var composing = false;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlight(text, keyword) {
    var str = String(text == null ? '' : text);
    if (!keyword) return escapeHtml(str);
    var lower = str.toLowerCase();
    var key = String(keyword).toLowerCase();
    var out = '';
    var from = 0;
    var idx;
    while ((idx = lower.indexOf(key, from)) !== -1) {
      out += escapeHtml(str.slice(from, idx)) + '<mark>' + escapeHtml(str.slice(idx, idx + key.length)) + '</mark>';
      from = idx + key.length;
    }
    out += escapeHtml(str.slice(from));
    return out;
  }

  /* ---------- 搜索历史 ---------- */

  function loadHistory() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      historyList = Array.isArray(parsed)
        ? parsed.filter(function (item) { return typeof item === 'string' && item.trim(); }).slice(0, MAX_HISTORY)
        : [];
    } catch (e) {
      historyList = [];
    }
  }

  function saveHistory() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(historyList));
    } catch (e) {
      /* 隐私模式或存储不可用时忽略 */
    }
  }

  function addHistory(keyword) {
    keyword = String(keyword || '').trim();
    if (!keyword) return;
    historyList = historyList.filter(function (item) { return item !== keyword; });
    historyList.unshift(keyword);
    if (historyList.length > MAX_HISTORY) historyList = historyList.slice(0, MAX_HISTORY);
    saveHistory();
  }

  function clearHistory() {
    historyList = [];
    saveHistory();
  }

  /* ---------- 搜索索引 ---------- */

  function loadIndex() {
    if (indexData) return Promise.resolve(indexData);
    if (indexLoading) return indexLoading;
    indexLoading = fetch(indexUrl)
      .then(function (res) { return res.json(); })
      .then(function (data) { indexData = Array.isArray(data) ? data : []; return indexData; })
      .catch(function () { indexData = []; return indexData; });
    return indexLoading;
  }

  /* ---------- 渲染 ---------- */

  function showSection(visible) {
    if (!section) return;
    section.classList.toggle('is-hidden', !visible);
  }

  function getNodes() {
    return results ? Array.prototype.slice.call(results.querySelectorAll('.dream-search-item')) : [];
  }

  function setActive(index, scroll) {
    var nodes = getNodes();
    if (!nodes.length) {
      activeIndex = -1;
      return;
    }
    if (index < 0) index = nodes.length - 1;
    if (index >= nodes.length) index = 0;
    nodes.forEach(function (node, i) {
      var selected = i === index;
      node.classList.toggle('active', selected);
      node.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
    activeIndex = index;
    if (scroll !== false) {
      var target = nodes[index];
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function renderHistory() {
    showSection(historyList.length > 0);
    if (!historyList.length) {
      renderEmpty();
      return;
    }
    items = historyList.map(function (query) {
      return { type: 'history', query: query };
    });
    results.innerHTML = historyList.map(function (query, i) {
      return '<div class="dream-search-item" role="option" aria-selected="false" data-index="' + i + '" data-query="' + escapeHtml(query) + '">' +
        '<i class="ri-history-line dream-search-icon"></i>' +
        '<div class="dream-search-item-body">' +
          '<div class="dream-search-item-title">' + highlight(query, '') + '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    setActive(0, false);
  }

  function renderResults(list, keyword) {
    showSection(false);
    if (!list.length) {
      items = [];
      activeIndex = -1;
      results.innerHTML = '<div class="dream-search-empty">' +
        '<i class="ri-search-eye-line"></i>' +
        '<p>没有找到与「' + escapeHtml(keyword) + '」相关的文章</p>' +
        '<span>换个关键词试试吧</span>' +
      '</div>';
      return;
    }
    items = list;
    results.innerHTML = list.map(function (item, i) {
      var tags = (item.tags || []).join(' / ');
      return '<a class="dream-search-item" role="option" aria-selected="false" data-index="' + i + '" href="' + escapeHtml(item.url) + '">' +
        '<i class="ri-file-text-line dream-search-icon"></i>' +
        '<div class="dream-search-item-body">' +
          '<div class="dream-search-item-title">' + highlight(item.title, keyword) + '</div>' +
          '<div class="dream-search-item-excerpt">' + highlight(item.excerpt || tags || '', keyword) + '</div>' +
        '</div>' +
      '</a>';
    }).join('');
    setActive(0, false);
  }

  function renderEmpty() {
    items = [];
    activeIndex = -1;
    results.innerHTML = '<div class="dream-search-empty">' +
      '<i class="ri-search-line"></i>' +
      '<p>输入关键词开始搜索</p>' +
      '<span>支持搜索标题、标签与摘要</span>' +
    '</div>';
  }

  function renderLoading() {
    results.innerHTML = '<div class="dream-search-loading">' +
      '<span class="dream-search-spinner"></span>' +
      '<span>正在加载搜索索引...</span>' +
    '</div>';
  }

  function performSearch() {
    var keyword = String(input.value || '').trim();
    if (!keyword) {
      renderHistory();
      return;
    }
    if (!indexData) {
      showSection(false);
      renderLoading();
      loadIndex().then(function () {
        if (isOpen() && String(input.value || '').trim() === keyword) performSearch();
      });
      return;
    }
    var lower = keyword.toLowerCase();
    var matched = indexData.filter(function (item) {
      var text = [item.title, item.excerpt, (item.tags || []).join(' '), (item.categories || []).join(' ')].join(' ').toLowerCase();
      return text.indexOf(lower) !== -1;
    }).slice(0, 20);
    renderResults(matched, keyword);
  }

  /* ---------- 交互 ---------- */

  function activateNode(node) {
    if (!node) return;
    var query = node.getAttribute('data-query');
    if (query !== null) {
      input.value = query;
      addHistory(query);
      input.focus();
      performSearch();
      return;
    }
    addHistory(String(input.value || '').trim());
    close();
    /* 使用原生 click 触发跳转，保持与 Pjax 兼容 */
    if (typeof node.click === 'function') {
      node.click();
    } else if (node.getAttribute('href')) {
      window.location.href = node.getAttribute('href');
    }
  }

  function moveActive(step) {
    var nodes = getNodes();
    if (!nodes.length) return;
    if (activeIndex < 0) {
      setActive(step > 0 ? 0 : nodes.length - 1);
    } else {
      setActive(activeIndex + step);
    }
  }

  function isOpen() {
    return !!root && root.classList.contains('active');
  }

  function open() {
    if (!root || isOpen()) return;
    root.classList.add('active');
    root.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('disable-scroll');
    input.value = '';
    renderHistory();
    loadIndex();
    window.setTimeout(function () {
      try {
        input.focus({ preventScroll: true });
      } catch (e) {
        input.focus();
      }
    }, 60);
  }

  function close() {
    if (!root || !isOpen()) return;
    root.classList.remove('active');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('disable-scroll');
  }

  function init() {
    root = document.getElementById('dream-search');
    if (!root) return;
    input = document.getElementById('dream-search-input');
    results = document.getElementById('dream-search-results');
    section = document.getElementById('dream-search-section');
    clearBtn = document.getElementById('dream-search-clear');
    indexUrl = root.getAttribute('data-index') || '/search.json';

    loadHistory();

    root.querySelector('.dream-search-mask').addEventListener('click', close);
    document.getElementById('dream-search-close').addEventListener('click', close);

    clearBtn.addEventListener('click', function () {
      clearHistory();
      renderHistory();
      input.focus();
    });

    input.addEventListener('compositionstart', function () { composing = true; });
    input.addEventListener('compositionend', function () {
      composing = false;
      performSearch();
    });
    input.addEventListener('input', function () {
      if (!composing) performSearch();
    });

    results.addEventListener('click', function (event) {
      var node = event.target && event.target.closest ? event.target.closest('.dream-search-item') : null;
      if (!node) return;
      var query = node.getAttribute('data-query');
      if (query !== null) {
        event.preventDefault();
        activateNode(node);
        return;
      }
      /* 普通结果：记录搜索词并关闭弹窗，链接跳转交给浏览器 / Pjax */
      addHistory(String(input.value || '').trim());
      close();
    });

    results.addEventListener('mousemove', function (event) {
      var node = event.target && event.target.closest ? event.target.closest('.dream-search-item') : null;
      if (!node) return;
      var nodes = getNodes();
      var idx = nodes.indexOf(node);
      if (idx !== -1 && idx !== activeIndex) setActive(idx, false);
    });

    document.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (isOpen()) close(); else open();
        return;
      }
      if (!isOpen()) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        moveActive(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        moveActive(-1);
      } else if (event.key === 'Enter') {
        if (composing || event.isComposing) return;
        var nodes = getNodes();
        if (!nodes.length) return;
        event.preventDefault();
        activateNode(nodes[activeIndex >= 0 ? activeIndex : 0]);
      }
    });

    if (window.jQuery) {
      window.jQuery(document).on('pjax:end', function () {
        /* Pjax 切换页面后关闭可能残留的弹窗 */
        if (isOpen()) close();
      });
    }
  }

  window.DreamSearch = { open: open, close: close };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
