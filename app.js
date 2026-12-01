'use strict';

const properties = [
  {
    id: 'cedar', title: 'رزیدنس سدر', place: 'زعفرانیه، تهران',
    type: 'buy', area: 168, beds: 3, price: 26500, age: 'نوساز',
    features: ['پارکینگ', 'تراس', 'آسانسور'],
    copy: 'واحدی با پلان باز، پنجره‌های سرتاسری و تراسی رو به باغ. ورودی اصلی از حیاط محوطه است و طبقه‌های بالایی تراس مستقل دارند.',
    model: { width: 345, depth: 170, floors: 3, step: 27, tone: 'stone', landscape: 'garden', floor: 2 },
  },
  {
    id: 'atlas', title: 'خانهٔ اطلس', place: 'جردن، تهران',
    type: 'rent', area: 116, beds: 2, price: 48, deposit: 800, age: 'ساخت ۱۴۰۲',
    features: ['انباری', 'آسانسور', 'لابی'],
    copy: 'آپارتمانی دوخوابه با پنجره‌های قدی در نمای شیشه‌ای. واحد در طبقهٔ سوم است و فضای نشیمن از بخش خصوصی خانه جداست.',
    model: { width: 226, depth: 146, floors: 5, step: 0, tone: 'glass', landscape: 'court', floor: 2 },
  },
  {
    id: 'olive', title: 'خانه‌باغ زیتون', place: 'لواسان، تهران',
    type: 'buy', area: 237, beds: 4, price: 41900, age: 'ساخت ۱۴۰۱',
    features: ['حیاط خصوصی', 'استخر روباز', 'تراس'],
    copy: 'خانه‌ای دوطبقه با حیاط خصوصی و استخر روباز. نشیمن طبقهٔ همکف به محوطه باز می‌شود و اتاق‌ها و تراس در طبقهٔ بالا قرار دارند.',
    model: { width: 375, depth: 158, floors: 2, step: 62, tone: 'wood', landscape: 'pool', floor: 0 },
  },
];

const find = (selector) => document.querySelector(selector);
const format = new Intl.NumberFormat('fa-IR');
const number = (value) => format.format(value);
const grid = find('#property-grid');
const dialog = find('#details');
const favorites = find('#favorites');
const storageKey = 'khone-land:saved';
let showSaved = false;
let saved = new Set();
let activeDetails;

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) saved = new Set(stored.filter((id) => properties.some((property) => property.id === id)));
} catch {
  // The current session can still save listings if browser storage is unavailable.
}

function priceText(property) {
  if (property.type === 'rent') {
    return `${number(property.price)} میلیون تومان اجارهٔ ماهانه + ${number(property.deposit)} میلیون تومان ودیعه`;
  }
  return `${number(property.price / 1000)} میلیارد تومان`;
}

function filterText(value) {
  return value.trim().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c]+/g, ' ');
}

function selectModel(property) {
  window.KhoneViewer.show(property);
  find('#viewer').scrollIntoView();
  find('#model-title').focus({ preventScroll: true });
}

function showDetails(property) {
  activeDetails = property;
  const image = find('#detail-image');
  image.src = `${property.id}.webp`;
  image.alt = `تصویر معماری ${property.title}`;
  find('#detail-place').textContent = property.place;
  find('#detail-title').textContent = property.title;
  find('#detail-copy').textContent = property.copy;
  const specs = [
    ['قیمت', priceText(property)],
    ['متراژ', `${number(property.area)} مترمربع`],
    ['اتاق خواب', number(property.beds)],
    ['سال ساخت', property.age],
    ['امکانات', property.features.join('، ')],
  ];
  find('#detail-specs').replaceChildren(...specs.map(([label, value]) => {
    const pair = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    pair.append(term, detail);
    return pair;
  }));
  dialog.showModal();
}

function updateSavedButton(button, property) {
  const isSaved = saved.has(property.id);
  button.textContent = isSaved ? '♥ ذخیره شد' : '♡ ذخیره';
  button.setAttribute('aria-pressed', String(isSaved));
  button.setAttribute('aria-label', isSaved ? `حذف ${property.title} از علاقه‌مندی‌ها` : `ذخیرهٔ ${property.title}`);
}

function card(property) {
  const element = find('#property-card').content.cloneNode(true);
  const image = element.querySelector('img');
  image.src = `${property.id}.webp`;
  image.alt = `تصویر معماری ${property.title}`;
  element.querySelector('.property-place').textContent = property.place;
  element.querySelector('h3').textContent = property.title;
  element.querySelector('.property-meta').textContent = [
    property.type === 'buy' ? 'خرید' : 'اجاره',
    `${number(property.area)} مترمربع`,
    `${number(property.beds)} خواب`,
  ].join(' · ');
  element.querySelector('.property-price').textContent = priceText(property);
  const button = element.querySelector('.save');
  updateSavedButton(button, property);
  button.addEventListener('click', () => {
    if (saved.has(property.id)) saved.delete(property.id);
    else saved.add(property.id);
    try { localStorage.setItem(storageKey, JSON.stringify([...saved])); } catch {}
    find('#favorite-count').textContent = number(saved.size);
    if (showSaved) {
      renderListings();
      favorites.focus({ preventScroll: true });
    } else {
      updateSavedButton(button, property);
    }
  });
  element.querySelector('.details-button').addEventListener('click', () => showDetails(property));
  element.querySelector('.preview-button').addEventListener('click', () => selectModel(property));
  return element;
}

function renderListings() {
  const query = filterText(find('#search').value);
  const transaction = find('#transaction').value;
  const minimumArea = Number(find('#area').value);
  const budget = find('#budget');
  budget.disabled = !transaction;
  budget.placeholder = transaction === 'buy' ? 'میلیون تومان' : transaction === 'rent' ? 'اجارهٔ ماهانه، میلیون' : 'نوع معامله را انتخاب کن';
  const maximumPrice = transaction ? Number(budget.value) : 0;
  const sorting = find('#sort').value;
  const matches = properties.filter((property) =>
    (!showSaved || saved.has(property.id)) &&
    (!transaction || property.type === transaction) &&
    property.area >= minimumArea &&
    (!maximumPrice || property.price <= maximumPrice) &&
    filterText(`${property.title} ${property.place}`).includes(query)
  );
  if (sorting === 'area' || sorting === 'beds') matches.sort((a, b) => b[sorting] - a[sorting]);
  grid.replaceChildren(...matches.map(card));
  find('#result-count').textContent = `${number(matches.length)} ملک`;
  const empty = find('#empty');
  empty.hidden = Boolean(matches.length);
  empty.textContent = showSaved && !saved.size
    ? 'هنوز ملکی را ذخیره نکرده‌ای.'
    : 'ملکی با این شرایط پیدا نشد. فیلترها را تغییر بده.';
}

find('#filters').addEventListener('submit', (event) => {
  event.preventDefault();
  renderListings();
});
find('#filters').addEventListener('input', (event) => {
  if (event.target.id === 'transaction') find('#budget').value = '';
  renderListings();
});
favorites.addEventListener('click', () => {
  showSaved = !showSaved;
  favorites.setAttribute('aria-pressed', String(showSaved));
  find('#properties-title').textContent = showSaved ? 'ملک‌های ذخیره‌شده' : 'ملک‌ها';
  if (showSaved) find('#filters').reset();
  renderListings();
  find('#properties').scrollIntoView();
});
find('#detail-view').addEventListener('click', () => {
  dialog.close();
  selectModel(activeDetails);
});

find('#favorite-count').textContent = number(saved.size);
window.KhoneViewer.show(properties[0]);
renderListings();
