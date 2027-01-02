(() => {
  const phones = ['+7 918 698-51-10', '+7 918 234-47-74'],
    addresses = ['40 лет Победы, 148/2', 'Северная, 299А'],
    menus = [pobedy, severnaya];
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const icons = {
    menu: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3" stroke-width="2.1"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1m4 4h.1m4 4h.1M8 16h.1M16 8h.1" stroke-width="2.7"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    list: '<path d="M8 5H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M8 11h8m-8 5h6"/><rect x="8" y="2" width="8" height="5" rx="1.5"/>',
    search: '<circle cx="10.6" cy="10.6" r="7.7"/><path d="m16.4 16.4 5 5"/>',
    close: '<path d="M5 5l14 14m-14 0L19 5"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    tune: '<path d="M2 7h3m5 0h12M2 17h12m5 0h3"/><circle cx="7.5" cy="7" r="2.5"/><circle cx="16.5" cy="17" r="2.5"/>',
    plus: '<path d="M4 12h16M12 4v16"/>',
    minus: '<path d="M4 12h16"/>',
    check: '<path d="M3 12l6 6L21 6"/>',
  };
  const svg = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[k] + '</svg>';
  $$('[data-svg]').forEach((e) => (e.innerHTML = svg(e.dataset.svg)));
  const order = [0, 1, 2, 7, 3, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 4, 5, 6];
  const catOrder = [
    'Закуски',
    'Салаты',
    'Горячее',
    'Паста и вок',
    'Пицца',
    'Десерты',
    'Авторские коктейли',
    'Спритцы',
    'Глинтвейн',
    'Настойки',
    'Сеты настоек',
    'Шоты',
    'Шотландский виски',
    'Ирландский виски',
    'Американский виски',
    'Японский виски',
    'Ром',
    'Водка',
    'Белое вино',
    'Красное вино',
    'Игристое вино',
    'Джин',
    'Текила',
    'Коньяк и бренди',
    'Вермут',
    'Аперитивы',
    'Ликёры',
    'Пиво',
    'Сидр',
    'Медовуха',
    'Лимонады',
    'Безалкогольный глинтвейн',
    'Прохладительные напитки',
    'Авторский чай',
    'Листовой чай',
    'Кофе',
    'Кальяны',
  ];
  const sectionShort = {
    'Шотландский виски': 'Шотландия',
    'Ирландский виски': 'Ирландия',
    'Американский виски': 'США',
    'Японский виски': 'Япония',
    'Красное вино': 'Красное',
    'Белое вино': 'Белое',
    'Игристое вино': 'Игристое',
    Настойки: 'По одной',
    'Сеты настоек': 'Сеты',
  };
  function classify(x) {
    const key = x.c,
      n = x.n,
      d = x.d || '';
    function section(g, c) {
      return { ...x, g, c };
    }
    if (key === 'Настойки')
      return section(7, /сет|сундук|бубен|шашки|набор/i.test(n) ? 'Сеты настоек' : 'Настойки');
    if (key === 'Шоты') return section(3, 'Шоты');
    if (key === 'Вино')
      return section(
        11,
        /игрист|просекко/i.test(d + ' ' + n)
          ? 'Игристое вино'
          : /красн/i.test(d)
            ? 'Красное вино'
            : 'Белое вино',
      );
    if (key.startsWith('Пиво'))
      return /медовух/i.test(n)
        ? section(20, 'Медовуха')
        : /сидр/i.test(n)
          ? section(19, 'Сидр')
          : section(18, 'Пиво');
    if (key !== 'Крепкий алкоголь') return x;
    if (/виски/i.test(d)) {
      const region = /шотланд/i.test(d)
        ? 'Шотландский'
        : /ирланд/i.test(d)
          ? 'Ирландский'
          : /япон/i.test(d)
            ? 'Японский'
            : /сша|американ/i.test(d)
              ? 'Американский'
              : '';
      return section(8, region ? region + ' виски' : 'Виски');
    }
    if (/^ром/i.test(d)) return section(9, 'Ром');
    if (/^водка/i.test(d)) return section(10, 'Водка');
    if (/^джин/i.test(d)) return section(12, 'Джин');
    if (/^текила/i.test(d)) return section(13, 'Текила');
    if (/коньяк|бренди/i.test(d)) return section(14, 'Коньяк и бренди');
    if (/^вермут/i.test(d)) return section(15, 'Вермут');
    if (/кампари|апероль|сарти/i.test(n)) return section(16, 'Аперитивы');
    if (/лик[её]р/i.test(d)) return section(17, 'Ликёры');
    if (/аперитив/i.test(d)) return section(16, 'Аперитивы');
    return section(21, key);
  }
  function initGroups() {
    menu = menu.map(classify);
    labels = [
      'Всё меню',
      loc ? 'Закуски и десерты' : 'Кухня',
      'Коктейли',
      'Шоты',
      'Без алкоголя',
      loc ? 'Чай' : 'Чай и кофе',
      'Кальяны',
      'Настойки',
      'Виски',
      'Ром',
      'Водка',
      'Вино',
      'Джин',
      'Текила',
      'Коньяк и бренди',
      'Вермут',
      'Аперитивы',
      'Ликёры',
      'Пиво',
      'Сидр',
      'Медовуха',
      'Другие напитки',
    ];
    for (const x of menu) {
      if (!catOrder.includes(x.c)) catOrder.push(x.c);
      if (!order.includes(x.g)) order.push(x.g);
    }
  }
  const visibleGroups = () => order.filter((g) => !g || menu.some((x) => x.g === g));
  function jumpMenu() {
    const jump = (g) => by('go', g, labels[g], 'option');
    const part = (title, gs) => {
      const a = gs.filter((g) => visibleGroups().includes(g));
      return a.length
        ? '<h3 class="indexTitle">' +
            title +
            '</h3><div class="choices quick">' +
            a.map(jump).join('') +
            '</div>'
        : '';
    };
    const primary =
      '<div class="choices quick">' +
      [1, 2, 7, 3]
        .filter((g) => visibleGroups().includes(g))
        .map(jump)
        .join('') +
      '</div>';
    const more = catOrder
      .filter((c) => menu.some((x) => [1, 2, 4, 5].includes(x.g) && x.c === c))
      .map((c) => by('section', c, c, 'option'))
      .join('');
    show(
      'jump',
      addresses[loc],
      'Разделы меню',
      act('all', 'Смотреть всё меню', 'cta') +
        primary +
        part('Крепкие напитки', [8, 9, 10, 12, 13, 14, 17, 21]) +
        part('Вино и аперитивы', [11, 15, 16]) +
        part('Пиво, сидр и медовуха', [18, 19, 20]) +
        part('Другие разделы', [4, 5, 6]) +
        '<h3 class="indexTitle">По категориям</h3><div class="choices quick">' +
        more +
        '</div>' +
        act('book', 'Бронь стола', 'textbtn space'),
    );
  }
  function bindRail() {
    const rail = $('nav');
    function syncRail() {
      const max = rail.scrollWidth - rail.clientWidth;
      $('.rail-prev').disabled = rail.scrollLeft < 2;
      $('.rail-next').disabled = rail.scrollLeft >= max - 2;
      rail.classList.toggle('more', rail.scrollLeft < max - 2);
    }
    for (const sign of [-1, 1])
      $(sign < 0 ? '.rail-prev' : '.rail-next').onclick = () =>
        rail.scrollBy({
          left: sign * rail.clientWidth * 0.76,
          behavior: reduce.matches ? 'instant' : 'smooth',
        });
    rail.addEventListener('scroll', syncRail, { passive: true });
    window.addEventListener('resize', syncRail);
    syncRail();
  }
  function rowInfo(x) {
    if (x.g === 8) {
      const kind = (x.d || '').match(/односолодовый|купажированный|солодовый/i);
      return kind ? kind[0] : '';
    }
    if (
      x.g >= 9 &&
      x.g <= 17 &&
      x.g !== 11 &&
      x.g !== 15 &&
      /^(водка|ром|джин|текила|коньяк( и |\/)бренди|аперитивы и лик[её]ры|лик[её]ры)$/i.test(x.d)
    )
      return '';
    return x.d;
  }

  const modal = $('dialog'),
    body = $('#body'),
    catalog = $('#catalog');
  const short = {
    'Авторские коктейли': 'Авторские',
    'Прохладительные напитки': 'Вода и напитки',
    'Безалкогольный глинтвейн': 'Глинтвейн б/а',
  };
  let loc = new URLSearchParams(location.search).get('venue') === '1' ? 1 : 0,
    menu,
    group = 2,
    cat = '',
    labels,
    pos = 0,
    slides,
    mode = '',
    returnTo = '',
    query = '',
    offset = 0;
  const find = (id) => menu.find((x) => x.id === id);
  const price = (x) =>
    '<span class="price' +
    (x.p ? '' : ' ask') +
    '">' +
    (x.p ? x.p.toLocaleString('ru-RU') + ' ₽' : 'Уточнить цену') +
    '</span>';
  const image = (x, cls) =>
    x.img
      ? '<span class="' +
        cls +
        '"><img loading="lazy" src="' +
        ('media/' + x.id + '.webp') +
        '" alt=""></span>'
      : '';
  const by = (k, v, name, cls = '') =>
    '<button class="' + cls + '" data-' + k + '="' + v + '">' + name + '</button>';
  const act = (k, name, cls = '') => by('act', k, name, cls);
  const phone = () => '<a href="tel:' + phones[loc].replace(/[^0-9+]/g, '') + '">' + phones[loc] + '</a>';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let lists = [{}, {}];
  try {
    const data = JSON.parse(sessionStorage.getItem('dp-list-v2'));
    if (Array.isArray(data) && data.length === 2) lists = data;
  } catch {}
  function sync() {
    const el = $('[data-act=order]');
    el.querySelector('i').hidden = !Object.keys(lists[loc]).length;
    try {
      sessionStorage.setItem('dp-list-v2', JSON.stringify(lists));
    } catch {}
  }
  let shelf = 0,
    quizGroup = 2;
  const shelves = () => [
    ['Коктейли', 2, ['7-1', '8-0', '7-5', '7-7', '7-3', '7-4', '7-6', '7-2', '7-0']],
    loc
      ? ['Шоты', 3, ['9-0', '9-1', '9-4', '9-2', '9-3']]
      : ['Кухня', 1, ['2-2', '3-1', '0-4', '0-0', '3-3', '4-0', '2-3', '1-1', '0-3']],
    ['Лимонады', 4, ['11-4', '11-1', '11-0', '11-3', '11-5', '11-2']],
    ['На компанию', 3, ['8-2', '0-7', '10-9', '0-6', '10-10', '9-4', '4-1', '10-8', '10-7']],
  ];
  const captions = {
    '2-2': 'Говяжья котлета, бриошь, чеддер и соус BBQ',
    '0-4': 'Курица, бекон и яйцо на тостах. Картошка фри прилагается.',
    '1-1': 'Креветки, черри, пармезан и хрустящая чиабатта',
    '3-3': 'Тигровые креветки и сливочный соус с четырьмя сырами',
    '4-0': 'Куриное филе, черри, моцарелла и пармезан',
    '0-6': 'Шесть сыров, виноград, груша, грецкий орех и мёд',
    '0-7': 'Крылья терияки, креветки, фри, наггетсы и сырные палочки',
    '9-4': 'Четыре коктейля в шотах. Тут можно попробовать все сразу.',
    '10-10': 'Вкусы настоек на выбор',
    '7-3': 'Джин, белое вино, груша, бобы тонка и клубничная пена',
    '7-4': 'Смородиновая водка, груша, персик и лавандовая пена',
    '11-3': 'Малина, клубника или облепиха с лимонным соком и содовой',
    '11-5': 'Киви и алоэ',
  };

  const promptFor = (g) => (g === 1 ? 'Что хотите есть?' : 'Что будем пить?');
  function setup(i) {
    shelf = i;
    const [name, g, ids] = shelves()[i];
    $('.hero').dataset.shelf = i;
    $$('[data-shelf-tab]').forEach((el, j) => el.setAttribute('aria-pressed', j === i));
    $('h1').textContent = name;
    slides = ids.map(find).filter(Boolean);
    $('.cast').innerHTML = slides
      .map(
        (x, j) =>
          '<button class="object" data-slide="' +
          j +
          '" aria-label="' +
          x.n +
          '"><img src="' +
          ('media/' + x.id + '.webp') +
          '" alt="" draggable="false"' +
          (j === 0 ? ' fetchpriority="high"' : '') +
          '></button>',
      )
      .join('');
    $('.pips').innerHTML = slides
      .map((x, j) => '<button data-dot="' + j + '" aria-label="Показать ' + x.n + '"></button>')
      .join('');
    slide(0);
    if (!reduce.matches) {
      $('.cast').animate(
        [
          { opacity: 0, translate: '0 7%' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 500, easing: 'ease-out' },
      );
    }
  }
  function slide(n) {
    const len = slides.length;
    pos = (n + len) % len;
    const x = slides[pos],
      g = shelves()[shelf][1];
    $$('.object').forEach((el, j) => {
      let offset = (j - pos + len) % len;
      if (offset > len / 2) offset -= len;
      el.inert = Math.abs(offset) > 2;
      el.dataset.place = Math.max(-3, Math.min(3, offset));
      el.setAttribute('aria-current', offset === 0);
    });
    $$('.pips button').forEach((el, j) => el.setAttribute('aria-pressed', j === pos));
    const summary = captions[x.id] || x.d || x.c;
    const choice =
      shelf === 3
        ? by('act', 'company', 'На всю компанию', 'cta')
        : by('act', 'suggest', svg('tune') + promptFor(g), 'cta');
    $('.about').innerHTML =
      by('item', x.id, x.n, 'featured') +
      '<p>' +
      summary +
      '</p><div class="buy"><div>' +
      price(x) +
      (x.u ? '<small>' + x.u + '</small>' : '') +
      '</div>' +
      choice +
      '</div>';
    if (!reduce.matches)
      $('.about').animate(
        [
          { opacity: 0.55, translate: '0 6px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 330, easing: 'ease-out' },
      );
  }
  function venue(i) {
    loc = i;
    menu = menus[loc];
    ({ food, zero, drinks, hot, alcohol } = recommendations(loc));
    initGroups();
    document.title = 'Давай Покрепче · ' + addresses[loc];
    $$('.address').forEach((e) => (e.textContent = addresses[loc]));
    $('#tel').textContent = phones[loc];
    $('#tel').href = 'tel:' + phones[loc].replace(/[^0-9+]/g, '');
    $('nav').innerHTML = visibleGroups()
      .map((g) => by('group', g, loc && g === 1 ? 'Закуски' : labels[g]))
      .join('');
    $('.editions').innerHTML = shelves()
      .map(([n], j) => by('shelf-tab', j, n))
      .join('');
    setup(0);
    sync();
    select(0, false);
  }
  function row(x) {
    let line = [x.u, mode === 'search' ? x.d : rowInfo(x)].filter(Boolean).join(' · ');
    return by(
      'item',
      x.id,
      image(x, 'mini') +
        '<span><span class="name">' +
        x.n +
        '</span>' +
        (line ? '<span class="desc">' + line + '</span>' : '') +
        '</span>' +
        price(x),
      'row',
    );
  }
  function tile(x) {
    return by(
      'item',
      x.id,
      image(x, 'glass') +
        '<span class="copy"><span class="name">' +
        x.n +
        '</span>' +
        (x.d ? '<span class="desc">' + x.d + '</span>' : '') +
        '<span class="line">' +
        price(x) +
        (x.u ? '<small>' + x.u + '</small>' : '') +
        '</span></span>',
      'tile',
    );
  }
  function cats() {
    return catOrder.filter((c) => menu.some((x) => (!group || x.g === group) && x.c === c));
  }
  function select(g, jump = true, filter = '') {
    group = g;
    cat = filter;
    $$('nav button').forEach((e) => e.setAttribute('aria-pressed', String(+e.dataset.group === g)));
    $('.heading h2').textContent = labels[g];
    $('.pick').hidden = ![1, 2, 3, 4, 5, 7, 11, 18].includes(g);
    $('.prompt').textContent = g === 1 ? 'Что хотите есть?' : 'Что будем пить?';
    const choices = cats();
    $('.tabs').classList.toggle('regions', [7, 8, 11].includes(g));
    $('.tabs').hidden = !group || choices.length === 1;
    $('.tabs').innerHTML = ['', ...choices]
      .map((c) => by('cat', c, sectionShort[c] || short[c] || c || 'Все'))
      .join('');
    $('.tabs').scrollLeft = 0;
    const nav = $('nav'),
      btn = $('nav [aria-pressed=true]');
    const bounds = nav.getBoundingClientRect(),
      box = btn.getBoundingClientRect();
    if (box.right > bounds.right - 20) nav.scrollLeft += box.right - bounds.right + 25;
    else if (box.left < bounds.left + 10) nav.scrollLeft += box.left - bounds.left - 15;
    for (const el of [nav, $('.tabs')]) el.classList.toggle('overflow', el.scrollWidth > el.clientWidth + 1);
    render();
    if (jump) catalog.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth' });
  }
  function render() {
    $$('.tabs button').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.cat === cat)));
    const sections = cat ? [cat] : cats();
    let html = '';
    const pictureList = (data) => '<div class="tiles">' + data.map(tile).join('') + '</div>';
    if (!group) {
      html +=
        '<div class="section"><h3>На компанию</h3>' +
        pictureList(shelves()[3][2].map(find).filter(Boolean).slice(0, 4)) +
        '</div>';
    }
    for (const c of sections) {
      let entries = menu.filter((x) => x.c === c && (!group || x.g === group));
      const title =
        (sections.length > 1 || cat) && (c !== labels[group] || c === 'Настойки')
          ? '<h3>' + (c === 'Настойки' ? 'Настойки по одной' : c) + '</h3>'
          : '';
      html +=
        '<div class="section">' +
        title +
        (entries.every((x) => x.img) ? pictureList(entries) : entries.map(row).join('')) +
        '</div>';
      if (loc && c === 'Лимонады') {
        html +=
          '<aside class="review"><h3>Лимонад за отзыв</h3><p>Оставьте честный отзыв о визите на Северную и покажите его бармену. Лимонад за наш счёт!</p>' +
          [
            'https://go.2gis.com/fyRDE',
            'https://yandex.ru/maps/-/CLEwnU3Q',
            'https://g.page/r/CadlkSufxdinEBM/review',
          ]
            .map(
              (url, i) =>
                '<a class="textbtn" target="_blank" rel="noopener" href="' +
                url +
                '">' +
                ['2ГИС', 'Яндекс', 'Google'][i] +
                '</a>',
            )
            .join('') +
          '</aside>';
      }
    }
    $('#items').innerHTML = html;
  }
  function show(type, label, title, html, top = 0) {
    mode = type;
    body.innerHTML =
      '<div class="fade"><div class="kicker">' +
      label +
      '</div><h2 id="modalHeading">' +
      title +
      '</h2>' +
      html +
      '</div>';
    if (!modal.open) modal.showModal();
    modal.scrollTop = top;
    const first = body.querySelector('button,a,input');
    if (first) first.focus({ preventScroll: true });
  }
  function close() {
    mode = '';
    modal.close();
    returnTo = '';
  }
  function stepper(x) {
    const n = lists[loc][x.id];
    return n
      ? '<div class="stepper"><button class="ico circle" data-dec="' +
          x.id +
          '" aria-label="Убрать порцию">' +
          svg('minus') +
          '</button><span>' +
          n +
          ' шт.</span><button class="ico circle" data-inc="' +
          x.id +
          '" aria-label="Добавить порцию">' +
          svg('plus') +
          '</button></div>'
      : by('inc', x.id, 'В список', 'cta');
  }
  function detail(id, recommend = false) {
    if (mode === 'search' || mode === 'order') {
      returnTo = mode;
      offset = modal.scrollTop;
    }
    const x = find(id);
    show(
      'detail',
      (recommend ? 'Ваш вариант · ' : '') + x.c + (x.u ? ' · ' + x.u : ''),
      x.n,
      image(x, 'art') +
        (x.d ? '<p>' + x.d + '</p>' : '') +
        (x.info ? '<p>' + x.info + '</p>' : '') +
        (id.startsWith('6-') ? '<p>Изображение создано по составу напитка.</p>' : '') +
        (!x.p ? '<p>Уточните цену у официанта.</p>' : '') +
        '<div class="bottom">' +
        price(x) +
        '<div class="qty" data-qty="' +
        id +
        '">' +
        stepper(x) +
        '</div></div><div class="space">' +
        act('order', 'Показать список', 'textbtn') +
        '</div>' +
        (recommend
          ? '<div class="bottom">' +
            act('qback', 'Изменить ответ') +
            act('quiz', 'Подобрать заново') +
            '</div>'
          : '') +
        (returnTo ? act('return', returnTo === 'order' ? 'Назад к списку' : 'Назад к поиску', 'space') : ''),
    );
  }
  function viewList(scroll = 0) {
    returnTo = '';
    const picks = menu.filter((x) => lists[loc][x.id]);
    show(
      'order',
      addresses[loc],
      'Список для официанта',
      picks.length
        ? '<p>Покажите этот список официанту. Заказ не отправляется автоматически.</p>' +
            picks
              .map(
                (x) =>
                  '<div class="order">' +
                  by(
                    'item',
                    x.id,
                    image(x, 'mini') + '<span>' + x.n + (x.u ? ' · ' + x.u : '') + '</span>',
                    'row',
                  ) +
                  '<div class="bottom"><span>' +
                  price(x) +
                  (x.p ? ' за порцию' : '') +
                  '</span>' +
                  stepper(x) +
                  '</div></div>',
              )
              .join('') +
            act('close', 'Вернуться в меню', 'space textbtn')
        : '<p>Откройте блюдо или напиток и нажмите «В список». Здесь можно выбрать количество порций.</p>' +
            act('close', 'К меню', 'cta'),
      scroll,
    );
  }
  const norm = (v) =>
    v
      .toLowerCase()
      .replaceAll('ё', 'е')
      .replace(/[^а-яa-z0-9]+/g, ' ')
      .trim();
  function results() {
    query = $('#query').value;
    const words = norm(query).split(' ').filter(Boolean);
    const hits = words.length
      ? menu.filter((x) =>
          words.every((w) =>
            norm([x.n, x.c, x.d, labels[x.g]].join(' ')).includes(w.length > 5 ? w.slice(0, -1) : w),
          ),
        )
      : slides.slice(0, 5);
    $('#results').innerHTML = hits.length
      ? hits.map(row).join('')
      : '<p>Попробуйте другое название или ингредиент.</p>';
  }
  function search(v = '', y = 0) {
    returnTo = '';
    show(
      'search',
      addresses[loc],
      'Поиск по меню',
      '<div class="search">' +
        svg('search') +
        '<input id="query" type="search" autocomplete="off" placeholder="Название или ингредиент" aria-label="Название или ингредиент"></div><div id="results"></div>',
    );
    $('#query').value = v;
    $('#query').oninput = results;
    results();
    modal.scrollTop = y;
  }
  function goBack() {
    if (returnTo === 'search') search(query, offset);
    else if (returnTo === 'order') viewList(offset);
    else close();
  }
  function recommendations(loc) {
    if (loc) {
      const food = {
        'Что-нибудь лёгкое': {
          'Овощи и сыр': '1-2',
          'Креветки и зелень': '1-1',
          'Салат с курицей': '1-0',
          'Немного орехов': 'sn346',
        },
        Посытнее: {
          'Бургер с говядиной': '2-2',
          'Рёбра с картофелем': '2-3',
          'Курица с грибами': '2-0',
          'Паста с беконом': '3-1',
          'Лапша с курицей': '3-4',
          'Чиабатта с начинкой': 'sn334',
        },
        'Закуску на компанию': {
          'Креветки темпура': '0-3',
          'Сырная тарелка': '0-6',
          'Пицца с ветчиной и грибами': '4-2',
          'Ассорти горячих закусок': '0-7',
          Чипсы: 'sn340',
          Попкорн: 'sn343',
          Орехи: 'sn346',
        },
        'Что-нибудь сладкое': {
          'Шоколадный чизкейк': '5-1',
          'Манго и маракуйя': '5-2',
          'Маковый торт': '5-0',
          'Молочный шоколад': 'sn349',
        },
      };
      const zero = {
        Освежающий: { Цитрус: '11-2', 'Щавель и лимон': '11-1', 'Киви и алоэ': '11-5' },
        'Фруктовый или ягодный': { 'Манго и маракуйя': '11-4', 'Ягоды и лимон': '11-3', Саперави: '11-0' },
        Согревающий: {
          'Яблоко и корица': '6-1',
          'Вишня и апельсин': '6-3',
          Малина: 'tea321',
          Облепиха: 'tea324',
        },
      };
      const drinks = {
        'С алкоголем': {
          'Ягодный или фруктовый': {
            'Гранат и смородина': '7-1',
            'Малина и ананас': '7-6',
            'Киви и алоэ': '7-0',
          },
          'Нежный, с пенкой': { 'Груша и клубника': '7-3', 'Персик и лаванда': '7-4' },
          Насыщенный: {
            'Виски, банан и какао': '7-2',
            'Травы и клубника': '7-7',
            'Саперави и бузина': '7-5',
          },
          Игристый: { Апероль: '8-0', Сарти: '8-1' },
        },
        'Без алкоголя': zero,
      };
      const hot = {
        'Авторский чай': {
          Марокканский: 'tea315',
          Клубничный: 'tea318',
          Малиновый: 'tea321',
          Облепиховый: 'tea324',
          'Манго и маракуйя': 'tea327',
        },
        'Листовой чай': { Настоем: 'tea309', Проливом: 'tea311', 'Пуэр с вишней': 'tea330' },
        Кофе: {
          'Крепкий и короткий': 'b65',
          Чёрный: 'b66',
          'С молочной пеной': 'b68',
          'Холодный с молоком': 'b69',
        },
      };
      const alcohol = {
        Вино: { 'Белое сухое': 'w183_1', Игристое: 'w191_1', 'Красное полусухое': 'w159_1' },
        Настойки: { 'С кислинкой': '10-4', Сливочные: '10-0', Ягодные: '10-2' },
        'Пиво и сидр': { Светлое: 'beer375', Стаут: 'beer372', 'Без алкоголя': 'beer378' },
        Шоты: { Клубника: '9-0', Маракуйя: '9-1', Смородина: '9-2' },
      };
      return { food, zero, drinks, hot, alcohol };
    }
    const food = {
      'Что-нибудь лёгкое': {
        'Овощи и сыр': '1-2',
        'Креветки и зелень': '1-1',
        'Курица и черри': '1-0',
        'Салат с курицей': 'sn2',
        'Немного орехов': 'sn5',
      },
      Посытнее: {
        'Бургер с говядиной': '2-2',
        'Рёбра с картофелем': '2-3',
        'Курица с грибами': '2-0',
        'Паста с беконом': '3-1',
        'Лапша с курицей': '3-4',
        'Чиабатта с начинкой': 'sn1',
      },
      'Закуску на компанию': {
        'Креветки темпура': '0-3',
        'Сырная тарелка': '0-6',
        'Пицца с ветчиной и грибами': '4-2',
        'Ассорти горячих закусок': '0-7',
        Чипсы: 'sn3',
        Попкорн: 'sn4',
        Орехи: 'sn5',
      },
      'Что-нибудь сладкое': {
        'Шоколадный чизкейк': '5-1',
        'Манго и маракуйя': '5-2',
        'Маковый торт': '5-0',
        'Молочный шоколад': 'sn6',
      },
    };
    const zero = {
      Освежающий: { Цитрус: '11-2', 'Щавель и лимон': '11-1', 'Киви и алоэ': '11-5' },
      'Фруктовый или ягодный': { 'Манго и маракуйя': '11-4', 'Ягоды и лимон': '11-3', Саперави: '11-0' },
      Согревающий: { 'Яблоко и корица': '6-1', 'Вишня и апельсин': '6-3', Малина: 'b62', Облепиха: 'b63' },
    };
    const drinks = {
      'С алкоголем': {
        'Ягодный или фруктовый': {
          'Гранат и смородина': '7-1',
          'Малина и ананас': '7-6',
          'Киви и алоэ': '7-0',
        },
        'Нежный, с пенкой': { 'Груша и клубника': '7-3', 'Персик и лаванда': '7-4' },
        Насыщенный: { 'Виски, банан и какао': '7-2', 'Травы и клубника': '7-7', 'Саперави и бузина': '7-5' },
        Игристый: { Апероль: '8-0', Сарти: '8-1' },
      },
      'Без алкоголя': zero,
    };
    const hot = {
      'Авторский чай': {
        Марокканский: 'b60',
        Клубничный: 'b61',
        Малиновый: 'b62',
        Облепиховый: 'b63',
        'Манго и маракуйя': 'b64',
      },
      'Листовой чай': { Настоем: 'b77', Проливом: 'b78', 'Пуэр с вишней': 'b79' },
      Кофе: {
        'Крепкий и короткий': 'b65',
        Чёрный: 'b66',
        'С молочной пеной': 'b68',
        'Холодный с молоком': 'b69',
      },
    };
    const alcohol = {
      Вино: { 'Белое сухое': 'b9', Игристое: 'b13', 'Красное полусухое': 'b6' },
      Настойки: { 'С кислинкой': '10-4', Сливочные: '10-0', Ягодные: '10-2' },
      'Пиво и сидр': { Светлое: 'b51', Стаут: 'b50', 'Без алкоголя': 'b52' },
      Шоты: { Клубника: '9-0', Маракуйя: '9-1', Смородина: '9-2' },
    };
    return { food, zero, drinks, hot, alcohol };
  }
  let food, zero, drinks, hot, alcohol;
  let path = [],
    tree;
  function available(v) {
    return typeof v === 'string' ? Boolean(find(v)) : Object.values(v).some(available);
  }
  function quiz() {
    tree = path.reduce(
      (t, k) => t[k],
      {
        1: food,
        2: drinks,
        3: alcohol['Шоты'],
        4: zero,
        5: hot,
        7: alcohol['Настойки'],
        11: alcohol['Вино'],
        18: alcohol['Пиво и сидр'],
      }[quizGroup],
    );
    if (typeof tree === 'string') {
      detail(tree, true);
      return;
    }
    const options = Object.keys(tree).filter((k) => available(tree[k]));
    if (options.length === 1 && typeof tree[options[0]] === 'string') {
      detail(tree[options[0]], true);
      return;
    }
    const question = path.length
      ? quizGroup === 1
        ? 'Что вам ближе?'
        : path.length === 1 && quizGroup === 2
          ? 'Какой вкус хотите?'
          : 'Что вам ближе?'
      : promptFor(quizGroup);
    show(
      'quiz',
      path.at(-1) || labels[quizGroup],
      question,
      options.map((k) => by('answer', k, k + svg('next'), 'option')).join('') +
        (path.length ? act('qback', 'Назад', 'space textbtn') : ''),
    );
  }
  function action(k) {
    switch (k) {
      case 'close':
        close();
        break;
      case 'return':
        goBack();
        break;
      case 'prev':
        slide(pos - 1);
        break;
      case 'next':
        slide(pos + 1);
        break;
      case 'search':
        search();
        break;
      case 'order':
        viewList();
        break;
      case 'suggest':
        quizGroup = shelves()[shelf][1];
        path = [];
        quiz();
        break;
      case 'quiz':
        if (!modal.open) quizGroup = group;
        path = [];
        quiz();
        break;
      case 'all':
        close();
        select(0);
        break;
      case 'company':
        select(0);
        break;
      case 'random':
        slide(pos + 1 + Math.floor(Math.random() * (slides.length - 1)));
        break;
      case 'jump':
        jumpMenu();
        break;
      case 'qback':
        path.pop();
        quiz();
        break;
      case 'home':
        select(0, false);
        setup(0);
        window.scrollTo({ top: 0, behavior: reduce.matches ? 'instant' : 'smooth' });
        break;
      case 'place':
        show(
          'place',
          'Давай Покрепче',
          'Выберите адрес',
          addresses
            .map(
              (a, i) =>
                '<button data-venue="' +
                i +
                '" class="option" aria-current="' +
                (i === loc) +
                '">' +
                a +
                svg(i === loc ? 'check' : 'next') +
                '</button>',
            )
            .join('') +
            '<div class="bottom">' +
            phone() +
            act('book', 'Бронь стола', 'textbtn') +
            '</div>',
        );
        break;
      case 'book':
        if (parent.DpMenu) {
          close();
          parent.DpMenu.book(loc);
        } else {
          show('book', addresses[loc], 'Бронь стола', '<div class="bottom">' + phone() + '</div>');
        }
        break;
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.act) action(d.act);
    else if (d.shelfTab !== undefined) setup(+d.shelfTab);
    else if (d.slide !== undefined) {
      if (+d.slide === pos) detail(slides[pos].id);
      else slide(+d.slide);
    } else if (d.dot !== undefined) slide(+d.dot);
    else if (d.go) {
      close();
      select(+d.go);
    } else if (d.section) {
      close();
      select(menu.find((x) => x.c === d.section).g, true, d.section);
      const sub = $('.tabs'),
        active = $('.tabs [aria-pressed=true]');
      if (active)
        sub.scrollLeft += active.getBoundingClientRect().left - sub.getBoundingClientRect().left - 10;
    } else if (d.group) select(+d.group);
    else if (d.cat !== undefined) {
      cat = d.cat;
      render();
      const area = $('.tabs');
      area.scrollLeft += b.getBoundingClientRect().left - area.getBoundingClientRect().left - 12;
      if (catalog.getBoundingClientRect().top < $('header').offsetHeight) catalog.scrollIntoView();
    } else if (d.item) detail(d.item);
    else if (d.venue !== undefined) {
      close();
      if (+d.venue !== loc) {
        venue(+d.venue);
        window.scrollTo(0, 0);
      }
    } else if (d.answer) {
      path.push(d.answer);
      quiz();
    } else if (d.inc || d.dec) {
      const id = d.inc || d.dec,
        L = lists[loc];
      L[id] = (L[id] || 0) + (d.inc ? 1 : -1);
      if (L[id] <= 0) delete L[id];
      sync();
      if (mode === 'order') viewList(modal.scrollTop);
      else $('.qty').innerHTML = stepper(find(id));
    }
  });
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      const r = modal.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) close();
    }
  });
  const hero = $('.hero');
  let ticking = false;
  function shift() {
    ticking = false;
    if (!reduce.matches)
      $('.scene').style.setProperty('--shift', Math.min(scrollY, hero.offsetHeight) * 0.12 + 'px');
  }
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(shift);
      }
    },
    { passive: true },
  );

  let sx, sy;
  hero.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.scene,.caption')) {
      sx = e.clientX;
      sy = e.clientY;
    }
  });
  hero.addEventListener('pointercancel', () => (sx = null));
  hero.addEventListener('pointerup', (e) => {
    if (sx == null) return;
    let dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > 1.3 * Math.abs(e.clientY - sy)) {
      slide(pos + (dx > 0 ? -1 : 1));
      const stop = (evt) => {
        evt.stopPropagation();
        evt.preventDefault();
      };
      hero.addEventListener('click', stop, { once: true, capture: true });
      setTimeout(() => hero.removeEventListener('click', stop, true), 220);
    }
  });
  hero.addEventListener('keydown', (e) => {
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      slide(pos + (e.key === 'ArrowRight' ? 1 : -1));
      $('.object[aria-current=true]').focus({ preventScroll: true });
    }
  });
  venue(loc);
  bindRail();

  window.menuBack = () => {
    if (!modal.open) return false;
    if (mode === 'quiz' && path.length) action('qback');
    else goBack();
    return true;
  };
})();
