(function () {
  'use strict';

  function getApiUrl() {
    var cfg = window.SRG_CONFIG || {};
    var url = String(cfg.GAS_API_URL || '').trim();
    if (!url || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(url)) {
      return '';
    }
    return url;
  }

  function parseJsonResponse(res) {
    if (!res.ok) {
      throw new Error('Server merespons status HTTP ' + res.status);
    }
    return res.text().then(function (txt) {
      try {
        return JSON.parse(txt);
      } catch (e) {
        throw new Error('Respons server bukan JSON valid. Pastikan Web App GAS di-deploy dengan akses "Anyone".');
      }
    });
  }

  window.SRG_API = {
    isConfigured: function () {
      return Boolean(getApiUrl());
    },

    get: function (action, params) {
      var baseUrl = getApiUrl();
      if (!baseUrl) {
        return Promise.reject(new Error('GAS_API_URL belum diisi di file js/config.js.'));
      }
      var query = ['action=' + encodeURIComponent(action)];
      if (params && typeof params === 'object') {
        Object.keys(params).forEach(function (k) {
          if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
            query.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
          }
        });
      }
      var sep = baseUrl.indexOf('?') === -1 ? '?' : '&';
      return fetch(baseUrl + sep + query.join('&'), {
        method: 'GET',
        redirect: 'follow'
      }).then(parseJsonResponse);
    },

    post: function (action, payload, token) {
      var baseUrl = getApiUrl();
      if (!baseUrl) {
        return Promise.reject(new Error('GAS_API_URL belum diisi di file js/config.js.'));
      }
      return fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify({
          action: action,
          token: token || '',
          payload: payload || {}
        }),
        redirect: 'follow'
      }).then(parseJsonResponse);
    }
  };
})();
