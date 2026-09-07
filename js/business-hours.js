(function (root) {
  'use strict';
  var formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Belgrade', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  var api = {
    isOpen: function (date) {
      var parts = formatter.formatToParts(date || new Date());
      var hour = Number(parts.find(function (p) { return p.type === 'hour'; }).value);
      var minute = Number(parts.find(function (p) { return p.type === 'minute'; }).value);
      var time = hour * 60 + minute;
      return time >= 9 * 60 && time < 15 * 60;
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HadzalicHours = api;
})(typeof window !== 'undefined' ? window : globalThis);
