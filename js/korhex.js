(function () {
  'use strict';
  // Keep article anchors within the current page without retriggering SPA routing.
  document.addEventListener('click', function(event) {
    var link = event.target.closest('#page-korhex-article a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var target = document.getElementById(link.getAttribute('href').slice(1));
    if (!target) return;
    event.preventDefault();
    history.replaceState(history.state, '', location.pathname + location.search + link.getAttribute('href'));
    target.scrollIntoView({behavior:'smooth', block:'start'});
  });
  var form = document.getElementById('korhexInquiry');
  if (!form) return;
  form.elements.year.max = String(new Date().getFullYear() + 1);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    var values = new FormData(form);
    var model = String(values.get('model') || '').trim();
    var engine = String(values.get('engine') || '').trim();
    if (!model || !engine) {
      var field = !model ? form.elements.model : form.elements.engine;
      field.setCustomValidity('Unesite podatak o vozilu.');
      field.reportValidity();
      field.addEventListener('input', function clearError() { field.setCustomValidity(''); }, {once:true});
      return;
    }
    var message = 'Zdravo! Zanima me provera podrške za Flex + KORHEX.\n\n'
      + 'Marka: ' + values.get('brand') + '\n'
      + 'Model: ' + model + '\n'
      + 'Godište: ' + values.get('year') + '\n'
      + 'Motor i snaga: ' + engine + '\n\n'
      + 'Molim vas za proveru mogućnosti ECU otključavanja i daljeg rada na mom vozilu.';
    // Opens a draft only; the visitor sends the message in WhatsApp.
    window.open('https://wa.me/381600779443?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  });
})();
