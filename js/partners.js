(function () {
  'use strict';
  var form = document.getElementById('partnerInquiry');
  if (!form) return;
  form.addEventListener('input', function (event) {
    if (typeof event.target.setCustomValidity === 'function') event.target.setCustomValidity('');
  });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var names = ['workshop', 'city', 'contact', 'phone', 'service', 'message'];
    var data = {};
    names.forEach(function (name) {
      var field = form.elements[name];
      data[name] = field.value.trim();
      field.setCustomValidity(data[name] ? '' : 'Unesite traženi podatak.');
    });
    if (!form.reportValidity()) return;
    var message = 'Zdravo! Zanima me partnerska saradnja sa Hadzalic Coding.\n\n'
      + 'Servis: ' + data.workshop + '\nGrad: ' + data.city
      + '\nKontakt osoba: ' + data.contact + '\nTelefon: ' + data.phone
      + '\nVrsta podrške: ' + data.service + '\n\nOpis zahteva:\n' + data.message;
    window.open('https://wa.me/381600779443?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  });
})();
