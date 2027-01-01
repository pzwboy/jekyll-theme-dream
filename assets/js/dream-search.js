(function () {
  /* 社区版搜索插件的历史记录结构与存储键（这里使用独立命名空间） */
  var HISTORY_KEY = 'dream:search-widgets:history:hits';
  var MAX_HISTORY_ITEMS = 50;
  var SEARCH_DELAY = 180;
  var MAX_RESULTS = 20;

  var root = null;
  var input = null;
  var form = null;
  var statusIcon = null;
  var clearInputBtn = null;
  var body = null;

  var indexUrl = '';
  var indexData = null;
  var indexLoading = null;

  var historyHits = [];
  var keyword = '';
  var searchResult = null;
  var selectedIndex = 0;
  var loading = false;
  var composing = false;
  var debounceTimer = null;
  var isActive = false;
  var previouslyFocused = null;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlight(text, key) {
    var str = String(text == null ? '' : text);
    var kw = String(key || '').trim();
    if (!kw) return escapeHtml(str);
    var lower = str.toLowerCase();
    var needle = kw.toLowerCase();
    var out = '';
    var from = 0;
    var idx;
    while ((idx = lower.indexOf(needle, from)) !== -1) {
      out += escapeHtml(str.slice(from, idx)) +
        '<mark>' + escapeHtml(str.slice(idx, idx + needle.length)) + '</mark>';
      from = idx + needle.length;
    }
    out += escapeHtml(str.slice(from));
    return out;
  }

  function normalizeHit(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var url = raw.url || raw.permalink || '';
    if (!url) return null;
    return {
      title: raw.title || '',
      url: url,
      excerpt: raw.excerpt || raw.description || ''
    };
  }

  /* ---------- 搜索历史 ---------- */

  function loadHistory() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(HISTORY_KEY) || '[]');
      if (!Array.isArray(parsed)) {
        historyHits = [];
        return;
      }
      historyHits = parsed.map(normalizeHit).filter(Boolean).slice(0, MAX_HISTORY_ITEMS);
    } catch (e) {
      historyHits = [];
    }
  }

  function saveHistory() {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(historyHits));
    } catch (e) {
      /* 隐私模式或存储不可用时忽略 */
    }
  }

  function pushHistory(hit) {
    var normalized = normalizeHit(hit);
    if (!normalized) return;
    historyHits = [normalized].concat(historyHits.filter(function (item) {
      return item.url !== normalized.url;
    })).slice(0, MAX_HISTORY_ITEMS);
    saveHistory();
  }

  function clearHistory() {
    historyHits = [];
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch (e) {
      /* 忽略存储异常 */
    }
    selectedIndex = 0;
    render();
  }

  /* ---------- 索引加载与搜索 ---------- */

  function loadIndex() {
    if (indexData) return Promise.resolve(indexData);
    if (indexLoading) return indexLoading;
    indexLoading = fetch(indexUrl)
      .then(function (res) {
        if (!res.ok) throw new Error('search index request failed');
        return res.json();
      })
      .then(function (data) {
        indexData = Array.isArray(data) ? data : [];
        return indexData;
      })
      .catch(function () {
        indexLoading = null;
        return [];
      });
    return indexLoading;
  }

  function performSearch(kw) {
    loadIndex().then(function (data) {
      if (kw !== keyword || !isActive) return;
      var lower = kw.toLowerCase();
      searchResult = data
        .filter(function (item) {
          var text = [
            item.title,
            item.excerpt,
            (item.tags || []).join(' '),
            (item.categories || []).join(' ')
          ].join(' ').toLowerCase();
          return text.indexOf(lower) !== -1;
        })
        .slice(0, MAX_RESULTS)
        .map(normalizeHit)
        .filter(Boolean);
      loading = false;
      selectedIndex = 0;
      updateStatus();
      render();
    });
  }

  /* ---------- 状态与渲染 ---------- */

  function getHits() {
    return keyword ? (searchResult || []) : historyHits;
  }

  function updateStatus() {
    if (statusIcon) {
      statusIcon.innerHTML = loading
        ? '<i class="ri-loader-4-line dream-search-spin"></i>'
        : '<i class="ri-search-line"></i>';
    }
    if (clearInputBtn) {
      clearInputBtn.classList.toggle('is-hidden', !keyword);
    }
  }

  function updateSelected(scroll) {
    if (!body) return;
    var nodes = body.querySelectorAll('.dream-search-item');
    if (!nodes.length) {
      selectedIndex = 0;
      return;
    }
    if (selectedIndex < 0) selectedIndex = 0;
    if (selectedIndex >= nodes.length) selectedIndex = nodes.length - 1;
    Array.prototype.forEach.call(nodes, function (node, i) {
      var active = i === selectedIndex;
      node.classList.toggle('active', active);
      node.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (scroll && nodes[selectedIndex] && typeof nodes[selectedIndex].scrollIntoView === 'function') {
      nodes[selectedIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function renderItem(hit, index, iconClass) {
    var active = index === selectedIndex;
    var desc = hit.excerpt ? '<p class="dream-search-item-desc">' +
      highlight(hit.excerpt, keyword) + '</p>' : '';
    return '<li class="dream-search-entry">' +
      '<a class="dream-search-item' + (active ? ' active' : '') + '"' +
      ' role="option" aria-selected="' + (active ? 'true' : 'false') + '"' +
      ' data-index="' + index + '" href="' + escapeHtml(hit.url) + '">' +
        '<i class="' + iconClass + ' dream-search-item-icon"></i>' +
        '<div class="dream-search-item-body">' +
          '<h2 class="dream-search-item-title">' + highlight(hit.title, keyword) + '</h2>' +
          desc +
        '</div>' +
        '<i class="ri-corner-down-left-line dream-search-item-enter"></i>' +
      '</a>' +
    '</li>';
  }

  function renderEmpty() {
    body.innerHTML = '<div class="dream-search-empty"><span>没有搜索结果</span></div>';
  }

  function renderHistory() {
    if (!historyHits.length) {
      renderEmpty();
      return;
    }
    body.innerHTML =
      '<div class="dream-search-history-head">' +
        '<h3 class="dream-search-history-title">最近搜索</h3>' +
        '<button type="button" id="dream-search-clear-history" class="dream-search-history-clear">清空</button>' +
      '</div>' +
      '<ul class="dream-search-list" role="list">' +
        historyHits.map(function (hit, i) {
          return renderItem(hit, i, 'ri-history-line');
        }).join('') +
      '</ul>';
  }

  function renderResults() {
    var hits = searchResult || [];
    if (!hits.length) {
      renderEmpty();
      return;
    }
    body.innerHTML =
      '<ul class="dream-search-list" role="list">' +
        hits.map(function (hit, i) {
          return renderItem(hit, i, 'ri-file-text-line');
        }).join('') +
      '</ul>';
  }

  function render() {
    if (!body) return;
    if (keyword) {
      renderResults();
    } else {
      renderHistory();
    }
  }

  /* ---------- 输入 / 打开 / 关闭 ---------- */

  function handleInput() {
    keyword = input.value || '';
    selectedIndex = 0;
    updateStatus();
    if (keyword === '') {
      searchResult = null;
      loading = false;
      window.clearTimeout(debounceTimer);
      render();
      return;
    }
    loading = true;
    updateStatus();
    render();
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(function () {
      performSearch(keyword);
    }, SEARCH_DELAY);
  }

  function clearInput() {
    keyword = '';
    searchResult = null;
    loading = false;
    selectedIndex = 0;
    window.clearTimeout(debounceTimer);
    input.value = '';
    updateStatus();
    render();
    try {
      input.focus({ preventScroll: true });
    } catch (e) {
      input.focus();
    }
  }

  function open() {
    if (!root || isActive) return;
    isActive = true;
    previouslyFocused = document.activeElement && document.activeElement.isConnected
      ? document.activeElement
      : null;
    keyword = '';
    searchResult = null;
    selectedIndex = 0;
    loading = false;
    window.clearTimeout(debounceTimer);
    if (input) input.value = '';
    loadHistory();
    updateStatus();
    render();
    root.classList.add('active');
    root.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('disable-scroll');
    window.setTimeout(function () {
      if (!input) return;
      try {
        input.focus({ preventScroll: true });
      } catch (e) {
        input.focus();
      }
    }, 0);
    loadIndex();
  }

  function close() {
    if (!root || !isActive) return;
    isActive = false;
    window.clearTimeout(debounceTimer);
    loading = false;
    root.classList.remove('active');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('disable-scroll');
    var trigger = previouslyFocused;
    previouslyFocused = null;
    if (trigger && trigger.isConnected && typeof trigger.focus === 'function') {
      try {
        trigger.focus({ preventScroll: true });
      } catch (e) {
        trigger.focus();
      }
    }
  }

  /* ---------- 选择与翻页 ---------- */

  function moveSelection(step) {
    var hits = getHits();
    if (!hits.length) return;
    selectedIndex = Math.min(Math.max(selectedIndex + step, 0), hits.length - 1);
    updateSelected(true);
  }

  function activateSelected() {
    var hits = getHits();
    if (!hits.length) return;
    var idx = Math.min(Math.max(selectedIndex, 0), hits.length - 1);
    var hit = hits[idx];
    if (!hit) return;
    pushHistory(hit);
    var node = body.querySelector('.dream-search-item[data-index="' + idx + '"]');
    close();
    if (node && typeof node.click === 'function') {
      node.click();
    } else {
      window.location.href = hit.url;
    }
  }

  function handleBodyClick(event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var clearNode = target.closest('#dream-search-clear-history');
    if (clearNode) {
      event.preventDefault();
      clearHistory();
      return;
    }

    var itemNode = target.closest('.dream-search-item');
    if (!itemNode) return;
    var hits = getHits();
    var idx = parseInt(itemNode.getAttribute('data-index'), 10);
    var hit = hits[idx];
    if (!hit) return;

    pushHistory(hit);
    /* 不阻止默认跳转，保留 <a> 语义并兼容 Pjax；带修饰键时不关闭弹窗 */
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      close();
    }
  }

  /* ---------- 初始化 ---------- */

  function init() {
    root = document.getElementById('dream-search');
    if (!root) return;
    input = document.getElementById('dream-search-input');
    form = root.querySelector('.dream-search-form');
    statusIcon = document.getElementById('dream-search-status');
    clearInputBtn = document.getElementById('dream-search-clear-input');
    body = document.getElementById('dream-search-body');
    indexUrl = root.getAttribute('data-index') || '/search.json';

    loadHistory();
    updateStatus();
    render();

    root.querySelector('.dream-search-layer').addEventListener('click', close);

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
      });
    }

    clearInputBtn.addEventListener('click', function (event) {
      event.preventDefault();
      clearInput();
    });

    input.addEventListener('compositionstart', function () {
      composing = true;
    });
    input.addEventListener('compositionend', function () {
      composing = false;
      handleInput();
    });
    input.addEventListener('input', function () {
      if (!composing) handleInput();
    });

    body.addEventListener('click', handleBodyClick);

    body.addEventListener('mouseover', function (event) {
      var target = event.target;
      var node = target && target.closest ? target.closest('.dream-search-item') : null;
      if (!node || !body.contains(node)) return;
      var idx = parseInt(node.getAttribute('data-index'), 10);
      if (!isNaN(idx) && idx !== selectedIndex) {
        selectedIndex = idx;
        updateSelected(false);
      }
    });

    document.addEventListener('keydown', function (event) {
      var key = event.key || '';
      if (!isActive) {
        if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'k') {
          event.preventDefault();
          open();
        }
        return;
      }

      if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'k') {
        event.preventDefault();
        moveSelection(-1);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'j') {
        event.preventDefault();
        moveSelection(1);
        return;
      }
      if (key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (key === 'ArrowUp') {
        event.preventDefault();
        moveSelection(-1);
        return;
      }
      if (key === 'ArrowDown') {
        event.preventDefault();
        moveSelection(1);
        return;
      }
      if (key === 'Enter') {
        if (composing || event.isComposing) return;
        if (!getHits().length) return;
        event.preventDefault();
        activateSelected();
      }
    });

    document.addEventListener('pjax:end', function () {
      if (isActive) close();
    });
  }

  window.DreamSearch = { open: open, close: close };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
