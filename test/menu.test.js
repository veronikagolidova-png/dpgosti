const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '../menu', file), 'utf8');

for (const [file, name] of [['40letpobedy.js', 'pobedy'], ['severnaya.js', 'severnaya']]) {
  test(file + ' has unique IDs and local photos for illustrated items', () => {
    const items = vm.runInNewContext(read(file) + '\n' + name);
    assert.ok(items.length);
    assert.equal(new Set(items.map(item => item.id)).size, items.length);
    for (const item of items) {
      assert.match(item.id, /^[a-zA-Z0-9_-]+$/);
      assert.ok(item.n && item.c);
      if (item.img) assert.ok(fs.statSync(path.join(__dirname, '../menu/media', item.id + '.webp')).size);
    }
  });
}

test('menu opens locally, backs out of dialogs first and retains the catalog during booking', () => {
  const elements = {};
  let onBack, activeScreen, frame, bridge;
  const document = {
    body: { classList: { toggle() {} } },
    getElementById: id => elements[id] ||= { prepend(page) { frame = page; } },
    createElement: () => ({ remove() {}, contentWindow: {} })
  };
  const tg = {
    initData: 'test', isVersionAtLeast: () => true,
    BackButton: { onClick(fn) { onBack = fn; }, show() {}, hide() {} }
  };
  const create = vm.runInNewContext(read('bridge.js') + '\ncreateMenuBridge', {
    document, window: {}, clearTimeout, setTimeout: () => null
  });
  const showScreen = id => { activeScreen = id; bridge.screenChanged(id); };
  bridge = create(tg, showScreen, () => 'idle');
  showScreen('menuScreen');
  assert.equal(frame.src, '/menu/doors.html');
  bridge.openVenue(1);
  const catalog = frame;
  assert.equal(frame.src, '/menu/catalog.html?venue=1');
  frame.contentWindow.menuBack = () => true;
  onBack();
  assert.equal(frame, catalog);
  bridge.book(1);
  assert.equal(activeScreen, 'bookingScreen');
  assert.equal(elements.bookingBranch.value, 'Северная 299А');
  onBack();
  assert.equal(activeScreen, 'menuScreen');
  assert.equal(frame, catalog);
  frame.contentWindow.menuBack = () => false;
  onBack();
  assert.equal(frame.src, '/menu/doors.html');
  onBack();
  assert.equal(activeScreen, 'homeScreen');
});
