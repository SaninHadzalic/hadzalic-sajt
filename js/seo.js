(function (root) {
  'use strict';
  var origin = 'https://hadzalic.co';
  var pages = {
    '/': ['KORHEX ECU unlock i kodiranje | Hadzalic Coding Prijepolje', 'Flex + KORHEX u Prijepolju. Provera ECU otključavanja za vozila posle 2021, CarPlay, kodiranje i chiptuning. Pošaljite model i motor za proveru podrške.', 'page-home'],
    '/usluge': ['Usluge kodiranja i auto softvera | Hadzalic Coding', 'Pogledajte usluge: CarPlay, kodiranje funkcija, mape, dijagnostika i chiptuning uz partnera. Provera kompatibilnosti pre dogovora.', 'page-usluge'],
    '/usluge/carplay': ['CarPlay i Android Auto aktivacija | Prijepolje', 'Provera CarPlay i Android Auto podrške za vaš sistem. Pošaljite model, godište i fotografiju multimedije za ponudu u Prijepolju.', 'page-service'],
    '/usluge/aktivacija': ['Kodiranje Audi, BMW, VW i Škoda | Prijepolje', 'Aktivacija podržanih fabričkih funkcija za VAG, BMW i Mercedes. Mogućnosti zavise od opreme i sistema vašeg vozila.', 'page-service'],
    '/usluge/navi': ['Ažuriranje navigacije i mapa | Prijepolje', 'Provera verzije i ažuriranje navigacionih mapa za podržane sisteme. Pošaljite fotografiju verzije navigacije za dogovor.', 'page-service'],
    '/usluge/errors': ['Dijagnostika automobila Prijepolje | Hadzalic Coding', 'Očitavanje grešaka, dijagnostički izveštaj i savet o daljem postupku. Brisanje grešaka nije zamena za otklanjanje uzroka kvara.', 'page-service'],
    '/usluge/remote': ['Udaljena softverska podrška | Hadzalic Coding', 'Konsultacije i udaljena podrška za podržane automobilske softverske poslove. Najpre proveravamo opremu i uslove za izvođenje.', 'page-service'],
    '/usluge/chiptuning': ['Stage 1 i chiptuning Prijepolje | Hadzalic Coding', 'ECU optimizacija uz tuning partnera. Provera vozila, individualni dogovor i jasna ograničenja pre Stage 1 ili Stage 2 zahvata.', 'page-service'],
    '/usluge/dpf': ['DPF, EGR i AdBlue dijagnostika | Hadzalic Coding', 'Provera problema DPF, EGR i AdBlue sistema. Kontaktirajte nas sa opisom simptoma za procenu konkretnog vozila i mogućih postupaka.', 'page-service'],
    '/usluge/adapter': ['CarPlay adapteri i retrofit | Hadzalic Coding', 'Provera odgovarajućeg CarPlay rešenja za postojeću multimediju. Adapter, retrofit modul i aktivacija imaju različite preduslove.', 'page-service'],
    '/usluge/vulkanizer': ['Vulkanizer Prijepolje | Hadzalic Coding', 'Montaža, balansiranje i zamena guma. Kontaktirajte Hadzalic Coding za dogovor o usluzi i terminu u Prijepolju.', 'page-service'],
    '/usluge/auspuh': ['Auspuh servis Prijepolje | Hadzalic Coding', 'Popravka i zamena auspušnog lonca i cevi. Pošaljite opis problema i model vozila za dogovor u Prijepolju.', 'page-service'],
    '/usluge/faq': ['Pitanja o kodiranju i CarPlay-u | Hadzalic Coding', 'Odgovori o kompatibilnosti, postupku, terminima i podršci za automobilske softverske usluge.', 'page-service'],
    '/radovi': ['Radovi na vozilima | Hadzalic Coding Prijepolje', 'Pogledajte prikazane radove i primere automobilskog kodiranja, CarPlay-a i softverskih usluga Hadzalic Coding.', 'page-radovi'],
    '/o-nama': ['O nama | Hadzalic Coding Prijepolje', 'Upoznajte Hadzalic Coding, servis za automobilsko kodiranje i softverske usluge u Kovačevcu, Prijepolje.', 'page-o-nama'],
    '/za-servise': ['Softverska podrška za servise | Hadzalic Coding', 'Partnerska saradnja za servise i tuning radionice. DPF, EGR i AdBlue softverska rešenja sa doživotnom garancijom, Flex + KORHEX i dolazak po dogovoru.', 'page-partners'],
    '/kontakt': ['Kontakt i lokacija | Hadzalic Coding Prijepolje', 'Bjelopoljski put 219, Kovačevac, Prijepolje 31300. Svakog dana 09:00–15:00. Telefon i WhatsApp: 060 077 9443.', 'page-kontakt'],
    '/zakazi': ['Zahtev za termin | Hadzalic Coding Prijepolje', 'Pošaljite podatke o vozilu i željenoj usluzi preko WhatsApp-a. Termin potvrđujemo nakon dogovora o mogućnostima, ceni i vremenu.', 'page-booking'],
    '/blog/korhex-ecu-otkljucavanje-2021': ['Flex + KORHEX: ECU otključavanje za vozila 2021+ | Hadzalic Coding', 'Nova Magicmotorsport Flex + KORHEX oprema u Hadzalic Coding. Saznajte šta donosi za VAG, Mercedes-Benz, Peugeot i kako proveravamo podršku za vaše vozilo.', 'page-korhex-article'],
    '/blog': ['Saveti o kodiranju i multimediji | Hadzalic Coding', 'Vodiči i novosti o CarPlay-u, navigaciji, kodiranju i automobilskom softveru. Proverite mogućnosti svog vozila.', 'page-blog']
  };
  var aliases = {'/index.html':'/', '/booking':'/zakazi', '/info/carplay':'/usluge/carplay', '/info/hidden':'/usluge/aktivacija', '/info/chiptuning':'/usluge/chiptuning', '/info/navi':'/usluge/navi', '/info/dpf':'/usluge/dpf', '/info/obd':'/usluge/aktivacija'};
  function get(route) {
    route = route.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    var canonical = aliases[route] || route;
    var page = pages[canonical];
    if (!page && /^\/(blog|posts?|articles?)\//.test(route)) page = pages['/blog'];
    return { title: page ? page[0] : 'Hadzalic Coding', description: page ? page[1] : '',
      pageId: page ? page[2] : 'page-home', canonical: origin + canonical,
      image: (canonical === '/' || canonical === '/blog/korhex-ecu-otkljucavanje-2021') ? origin + '/images/korhex-flex.webp' : 'https://res.cloudinary.com/dgsgohodv/image/upload/v1772801234/Hadzalic_Coding-01_gfzvxw.jpg',
      robots: page ? 'index, follow' : 'noindex, follow' };
  }
  var article = {
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: 'Flex + KORHEX je stigao: nove mogućnosti za vozila posle 2021.',
    description: pages['/blog/korhex-ecu-otkljucavanje-2021'][1],
    image: origin + '/images/korhex-flex.webp',
    datePublished: '2026-12-09', dateModified: '2026-12-09', inLanguage: 'sr-Latn',
    author: {'@type':'Organization', name:'Hadzalic Coding', url:origin},
    publisher: {'@type':'Organization', name:'Hadzalic Coding', url:origin},
    mainEntityOfPage: origin + '/blog/korhex-ecu-otkljucavanje-2021'
  };
  var api = { pages: pages, get: get, article: article };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.HadzalicSEO = api;
  function update() {
    var meta = get(root.location.pathname);
    root.document.title = meta.title;
    function set(selector, value) {
      var element = root.document.querySelector(selector);
      if (element) element.setAttribute('content', value);
    }
    set('meta[name="description"]', meta.description);
    set('meta[name="robots"]', meta.robots);
    set('meta[property="og:title"]', meta.title);
    set('meta[property="og:description"]', meta.description);
    set('meta[property="og:url"]', meta.canonical);
    set('meta[name="twitter:title"]', meta.title);
    set('meta[name="twitter:description"]', meta.description);
    set('meta[property="og:image"]', meta.image);
    set('meta[name="twitter:image"]', meta.image);
    set('meta[property="og:type"]', meta.pageId === 'page-korhex-article' ? 'article' : 'website');
    var schema = root.document.getElementById('korhexArticleSchema');
    if (meta.pageId === 'page-korhex-article') {
      if (!schema) { schema = root.document.createElement('script'); schema.id = 'korhexArticleSchema'; schema.type = 'application/ld+json'; root.document.head.appendChild(schema); }
      schema.textContent = JSON.stringify(article);
    } else if (schema) schema.remove();
    var link = root.document.querySelector('link[rel="canonical"]');
    if (link) link.href = meta.canonical;
  }
  ['pushState', 'replaceState'].forEach(function (method) {
    var original = root.history[method];
    root.history[method] = function () { var result = original.apply(this, arguments); update(); return result; };
  });
  root.addEventListener('popstate', update);
  update();
})(typeof window !== 'undefined' ? window : globalThis);
