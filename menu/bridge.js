// Own navigation here so Telegram and the in-app back button behave alike.
function createMenuBridge(tg, showScreen, bookingState) {
  const mount = document.getElementById('menuMount');
  const fallback = document.getElementById('menuBack');
  const notice = document.getElementById('menuNotice');
  const status = document.getElementById('menuLoading');
  const retry = document.getElementById('menuReload');
  const nativeBack = tg?.initData && tg.isVersionAtLeast?.('6.1') && tg.BackButton;
  const branches = ['40 лет Победы 148/2', 'Северная 299А'];
  let frame, timer, inCatalog = false, bookingFromMenu = false;

  function removePage() {
    clearTimeout(timer);
    frame?.remove();
    frame = null;
  }

  function display(venue) {
    removePage();
    inCatalog = venue === 0 || venue === 1;
    fallback.textContent = inCatalog ? '← Выбрать адрес' : '← Назад';
    fallback.hidden = !!nativeBack;
    notice.hidden = false;
    retry.hidden = true;
    retry.onclick = () => display(venue);
    status.textContent = 'Загружаем меню…';

    const page = document.createElement('iframe');
    frame = page;
    page.title = inCatalog ? 'Меню · ' + branches[venue] : 'Выберите адрес';
    page.referrerPolicy = 'no-referrer';
    page.src = inCatalog ? '/menu/catalog.html?venue=' + venue : '/menu/doors.html';
    const failed = () => {
      if (page !== frame) return;
      retry.hidden = false;
      status.textContent = 'Не удалось загрузить меню. Проверьте соединение.';
    };
    timer = setTimeout(failed, 15000);
    page.onload = () => {
      if (page !== frame) return;
      clearTimeout(timer);
      if (!page.contentDocument?.querySelector(inCatalog ? '.featured' : '#dpdoors')) return failed();
      notice.hidden = true;
    };
    mount.prepend(page);
  }

  function back() {
    if (bookingFromMenu) return showScreen('menuScreen');
    if (inCatalog) {
      if (frame?.contentWindow?.menuBack?.()) return;
      return display();
    }
    showScreen('homeScreen');
  }

  function book(venue) {
    if (!inCatalog || !branches[venue]) return;
    if (bookingState() === 'idle') {
      document.getElementById('bookingBranch').value = branches[venue];
      window.selectedBookingEvent = null;
    }
    bookingFromMenu = true;
    showScreen('bookingScreen');
  }

  function screenChanged(screen) {
    const visible = screen === 'menuScreen';
    bookingFromMenu = bookingFromMenu && screen === 'bookingScreen';
    document.body.classList.toggle('menu-open', visible);
    if (visible && !frame) display();
    if (!visible && !bookingFromMenu) {
      removePage();
      inCatalog = false;
    }
    if (nativeBack) {
      if (visible || bookingFromMenu) nativeBack.show();
      else nativeBack.hide();
    }
  }

  if (nativeBack) nativeBack.onClick(back);
  return { screenChanged, openVenue: display, back, book };
}
