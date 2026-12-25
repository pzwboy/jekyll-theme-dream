/* Jekyll 静态站适配：拦截原主题对 Halo 后端 API 的请求，使点赞等交互在静态站中仍可使用（仅本地记录）。 */
(function () {
  if (!window.Utils || typeof window.Utils.request !== 'function') return;
  var originalRequest = window.Utils.request;
  window.Utils.request = function (options) {
    var url = options && options.url ? String(options.url) : '';
    if (url.indexOf('/apis/') === 0) {
      return Promise.resolve('');
    }
    return originalRequest.call(window.Utils, options);
  };
})();
