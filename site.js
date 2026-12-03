const pages = Array.from(document.querySelectorAll('[data-page]'));
const navLinks = Array.from(document.querySelectorAll('nav a'));
const tabList = document.querySelector('.categories');
const tabs = Array.from(tabList.querySelectorAll('a'));
const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
const main = document.getElementById('main');
let activePage;
let tabScroll;

tabList.setAttribute('role', 'tablist');
tabs.forEach((tab, index) => {
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panels[index].id);
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
});

function selectTab(selected) {
  tabs.forEach((tab, index) => {
    const active = selected === tab;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[index].hidden = !active;
  });
}

function syncRoute() {
  const hash = location.hash;
  const tab = tabs.find(link => link.hash === hash);
  let pageId = tab ? 'research' : hash.slice(1);
  if (pageId === 'main') pageId = activePage?.id;
  const page = pages.find(view => view.id === pageId) || pages[0];
  const changed = page !== activePage;
  const initial = !activePage;
  activePage = page;
  pages.forEach(view => { view.hidden = view !== page; });
  navLinks.forEach(link => {
    if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (page.id === 'research') selectTab(tab || tabs[0]);

  if (hash === '#main') {
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  } else if (changed && !initial) {
    const heading = page.querySelector('h1,h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  // Fragment navigation may scroll to a tab panel before the new view appears.
  // Keep the tab bar still on a category click; start each page at its heading.
  const scrollY = !changed && tab && tabScroll?.hash === hash ? tabScroll.y : 0;
  tabScroll = undefined;
  requestAnimationFrame(() => {
    if (location.hash === hash) window.scrollTo(0, scrollY);
  });
}

function followLocalLink(event, link) {
  if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (tabs.includes(link)) tabScroll = {hash: link.hash, y: window.scrollY};
  if (location.hash === link.hash) syncRoute();
  else location.hash = link.hash;
}

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    if (link.hash === '#main') {
      event.preventDefault();
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
    followLocalLink(event, link);
  });
});

tabs.forEach((tab, index) => {
  tab.addEventListener('keydown', event => {
    const target = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    tabs[target].focus({ preventScroll: true });
    tabs[target].click();
  });
});
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
selectTab(tabs[0]);
syncRoute();
window.addEventListener('hashchange', syncRoute);

const languageKey = 'yulu-he-homepage-language';
const languageButtons = document.querySelectorAll('[data-language]');
const originalTitles = document.querySelectorAll('.original-title');
const translatedText = Array.from(document.querySelectorAll('[data-zh]'), node => ({
  node, en: node.textContent, zh: node.dataset.zh
}));
const translatedAttributes = ['aria-label', 'alt', 'content', 'href'].flatMap(attribute =>
  Array.from(document.querySelectorAll('[data-zh-' + attribute + ']'), node => ({
    node, attribute, en: node.getAttribute(attribute), zh: node.getAttribute('data-zh-' + attribute)
  }))
);

function preferredLanguage() {
  const parameter = new URL(location.href).searchParams.get('lang');
  if (parameter === 'zh' || parameter === 'en') return parameter;
  try {
    return localStorage.getItem(languageKey) === 'zh' ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

function showLanguage(language) {
  const chinese = language === 'zh';
  document.documentElement.lang = chinese ? 'zh-Hans' : 'en';
  const alternateName = document.querySelector('.alternate-name');
  if (alternateName) alternateName.lang = chinese ? 'en' : 'zh-Hans';
  translatedText.forEach(entry => { entry.node.textContent = entry[language]; });
  translatedAttributes.forEach(entry => { entry.node.setAttribute(entry.attribute, entry[language]); });
  originalTitles.forEach(title => { title.hidden = !chinese; });
  languageButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  });
}

function switchLanguage(language) {
  // Retain the reader's place when a translated title or summary wraps to more lines.
  const headerBottom = document.querySelector('.masthead').getBoundingClientRect().bottom;
  const item = document.elementFromPoint(window.innerWidth / 2, headerBottom + 18)
    ?.closest('article, .course, .degree, section');
  const previousTop = item?.getBoundingClientRect().top;
  showLanguage(language);
  if (item) window.scrollBy(0, item.getBoundingClientRect().top - previousTop);
  try {
    localStorage.setItem(languageKey, language);
  } catch {
    // Switching still works when storage is disabled.
  }
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    history.replaceState(null, '', url.href);
    languageSearch = location.search;
  }
}

languageButtons.forEach(button => {
  button.addEventListener('click', () => switchLanguage(button.dataset.language));
});
showLanguage(preferredLanguage());
document.querySelector('.language-switch').hidden = false;
let languageSearch = location.search;
window.addEventListener('popstate', () => {
  if (languageSearch !== location.search) {
    languageSearch = location.search;
    showLanguage(preferredLanguage());
  }
});
