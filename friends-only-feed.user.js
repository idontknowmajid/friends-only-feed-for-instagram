// ==UserScript==
// @name         Friends-Only Feed for Instagram
// @namespace    https://github.com/idontknowmajid
// @description  Instagram in Safari without Reels browsing, suggested posts, ads or app prompts. Unofficial.
// @version      0.5.1
// @homepageURL  https://friends-only-feed.pages.dev/
// @downloadURL  https://friends-only-feed.pages.dev/friends-only-feed.user.js
// @updateURL    https://friends-only-feed.pages.dev/friends-only-feed.user.js
// @match        https://www.instagram.com/*
// @run-at       document-start
// @inject-into  content
// @noframes
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // Labels Instagram puts on things you did not ask for (English site).
  // If your Instagram is in another language, add its wording here.
  const POST_LABELS = new Set(['suggested for you', 'suggested posts', 'suggested', 'sponsored', 'ad', 'follow']);
  const SECTION_LABELS = new Set(['suggested for you', 'suggested posts', 'suggested reels', 'reels', 'threads for you', 'suggested threads']);
  // The badge on a post that a friend reposted from someone else.
  const REPOST_BADGE = 'svg[aria-label="Repost"]';
  // Buttons and titles that push you to the Instagram app.
  const APP_PROMPTS = new Set([
    'use the app', 'use app', 'open app', 'open the app', 'open in app', 'open instagram', 'open instagram app',
    'get the app', 'get app', 'get the instagram app', 'go to the app', 'switch to the app', 'use instagram lite',
    'continue on the instagram app', 'see more in the app', 'discover more in the app',
    'see full profile in the app', 'see this post in the app', 'watch this reel in the app',
  ]);
  const APP_SENTENCE = /^use the app to (see more|view all|find more)/;
  const DISMISS = new Set(['not now', 'continue on web', 'close', 'dismiss']);
  // Stop loading once this many posts in a row at the bottom were hidden.
  const END_AFTER = 12;

  const root = document.documentElement;
  const HIDE = 'data-fo-hidden';

  const style = document.createElement('style');
  style.textContent = `
    [${HIDE}]:not(article) { display: none !important; }
    /* Instagram's feed stalls on posts with no height, so keep a 1px sliver. */
    article[${HIDE}] {
      height: 1px !important; min-height: 0 !important; margin: 0 !important;
      padding: 0 !important; border: 0 !important; overflow: hidden !important;
    }
    article[${HIDE}] > * { display: none !important; }
    [data-fo-app], a[href*="//applink.instagram.com"]:not(:has(img, video)) { display: none !important; }
    html[data-fo-unlock], html[data-fo-unlock] body { overflow: auto !important; position: static !important; }
    a[href="/reels/"], a[href="/reels"] { display: none !important; }
    html[data-fo-route="explore"] main a[href*="/p/"],
    html[data-fo-route="explore"] main a[href*="/reel/"],
    html[data-fo-route="explore"] main a[href*="/reels/"] {
      visibility: hidden !important; pointer-events: none !important;
    }
    html[data-fo-route="explore"]:not([data-fo-searching]),
    html[data-fo-route="explore"]:not([data-fo-searching]) body { overflow: hidden !important; }
    [data-fo-results] { min-height: calc(100dvh - 120px) !important; }
    html[data-fo-end] main [role="progressbar"],
    html[data-fo-end] main [data-visualcompletion="loading-state"] { display: none !important; }
    html[data-fo-end][data-fo-route="home"] body::after {
      content: "You're all caught up"; display: block; text-align: center;
      padding: 24px 0 96px; font: 14px system-ui; color: #737373;
    }`;
  root.appendChild(style);

  // "Use this audio" pages are an endless grid of strangers' reels.
  const isAudio = (path) => /^\/reels?\/audio\b/.test(path);
  const reelCode = (path) => isAudio(path) ? undefined : (path.match(/^\/(?:[^/]+\/)?reels?\/([\w-]+)\/?$/) || [])[1];

  const routeOf = (path) => {
    if (path === '/') return 'home';
    if (/^\/reels\/?$/.test(path) || isAudio(path)) return 'reels';
    if (/^\/explore\/?$|^\/explore\/(search|tags)\b/.test(path)) return 'explore';
    if (reelCode(path)) return 'reel';
    if (/^\/(?:[^/]+\/)?p\/[\w-]+/.test(path)) return 'post';
    return 'other';
  };

  // --- Reels: only ever the one you opened -------------------------------

  let allowedReel = null;
  let lastPath = null;

  function onRoute() {
    const path = location.pathname;
    if (path === lastPath) return;
    const cameFromReel = lastPath !== null && routeOf(lastPath) === 'reel';
    lastPath = path;
    const route = routeOf(path);
    root.setAttribute('data-fo-route', route);
    root.removeAttribute('data-fo-end');

    if (route === 'reels') return location.replace('/');
    if (route !== 'reel') { allowedReel = null; return; }

    const code = reelCode(path);
    if (cameFromReel && allowedReel && code !== allowedReel) {
      // The viewer moved on to another reel: go back to the one you opened.
      return openSingle(allowedReel, true);
    }
    allowedReel = code;
    openSingle(code, false);
  }

  // Post pages (/p/) show one reel with no viewer around it. If Instagram
  // sends us back to the viewer, stay there with swiping locked.
  function openSingle(code, force) {
    const key = 'fo-single-' + code;
    const justTried = Date.now() - Number(sessionStorage.getItem(key)) < 10000;
    if (!force && justTried) return;
    sessionStorage.setItem(key, String(Date.now()));
    location.replace('/p/' + code + '/');
  }

  document.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const link = e.target.closest && e.target.closest('a[href]');
    if (!link || link.origin !== location.origin) return;
    const code = reelCode(link.pathname);
    if (!code && !isAudio(link.pathname)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (code) location.assign('/p/' + code + '/');
  }, true);

  const lockSwipe = (e) => {
    if (routeOf(location.pathname) !== 'reel') return;
    if (e.type === 'keydown' && !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key)) return;
    // Comments and text boxes still need to scroll and type.
    if (e.target.closest && e.target.closest('[role="dialog"], input, textarea, [contenteditable="true"]')) return;
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  };
  for (const type of ['touchmove', 'wheel', 'keydown']) {
    window.addEventListener(type, lockSwipe, { capture: true, passive: false });
  }

  // --- Feed: only accounts you follow -------------------------------------

  // Elements whose own text is the whole label, so captions never match.
  function* labels(scope, maxLength = 30) {
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.nodeValue.trim().toLowerCase();
      if (text && text.length < maxLength) yield [text, n.parentElement];
    }
  }

  // Accounts you follow, learned from ordinary posts in your feed and kept on
  // this device only. Reposts carry no "Follow" label, so this is how we tell
  // a repost of someone you follow from a repost of a stranger.
  const FOLLOWS_KEY = 'fo-follows';
  let follows = new Set();
  try { follows = new Set(JSON.parse(localStorage.getItem(FOLLOWS_KEY)) || []); } catch {}

  function learn(user, followed) {
    if (!user || follows.has(user) === followed) return;
    if (followed) follows.add(user); else follows.delete(user);
    try { localStorage.setItem(FOLLOWS_KEY, JSON.stringify([...follows])); } catch {}
  }

  const isBefore = (el, other) => el.compareDocumentPosition(other) === Node.DOCUMENT_POSITION_FOLLOWING;

  function isUnwanted(article) {
    const actions = article.querySelector('section'); // like/comment row
    if (!actions) return hasUnwantedLabel(article, null);
    const authors = [...article.querySelectorAll('img[alt$="\'s profile picture"]')]
      .filter((img) => isBefore(img, actions))
      .map((img) => img.alt.replace(/'s profile picture$/, ''));

    if (hasUnwantedLabel(article, actions)) {
      if (authors.length === 1) learn(authors[0], false);
      return true;
    }
    // Every post has a Repost button in the like row. Above it, it is the badge.
    const badge = article.querySelector(REPOST_BADGE);
    if (badge && isBefore(badge, actions)) return !authors.some((a) => follows.has(a));
    // Joint posts may include someone you do not follow, so learn nothing there.
    if (authors.length === 1) learn(authors[0], true);
    return false;
  }

  function hasUnwantedLabel(article, actions) {
    for (const [text, el] of labels(article)) {
      // Only the header counts: stop at the like/comment row or caption.
      if (actions && !(el.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
      if (!POST_LABELS.has(text)) continue;
      const link = el.closest('a[href]');
      if (link && link.getAttribute('href') === '/' + text + '/') continue; // a username
      return true;
    }
    return false;
  }

  const mark = (el, hide) => {
    if (hide !== el.hasAttribute(HIDE)) el.toggleAttribute(HIDE, hide);
  };

  function cleanFeed() {
    const main = document.querySelector('main');
    if (!main) return;
    const articles = [...main.querySelectorAll('article')];
    let tail = 0;
    for (const a of articles) {
      const hide = isUnwanted(a);
      mark(a, hide);
      tail = hide ? tail + 1 : 0;
    }
    const ended = tail >= END_AFTER;
    if (ended !== root.hasAttribute('data-fo-end')) root.toggleAttribute('data-fo-end', ended);

    // Carousels between posts ("Suggested for you", "Reels").
    if (!articles.length) return;
    for (const [text, el] of labels(main)) {
      if (!SECTION_LABELS.has(text) || el.closest(`article, [${HIDE}]`)) continue;
      let block = el;
      while (block.parentElement && block.parentElement !== main &&
             !block.parentElement.querySelector('article, canvas, a[href^="/stories/"]')) {
        block = block.parentElement;
      }
      mark(block, true);
    }
  }

  // --- Navigation bar: remove the whole Reels slot, so the rest spread out --

  function closeReelsGap() {
    for (const link of document.querySelectorAll('a[href="/reels/"], a[href="/reels"]')) {
      let slot = link;
      while (slot.parentElement && slot.parentElement !== document.body &&
             slot.parentElement.querySelectorAll('a[href], button, [role="button"]').length === 1) {
        slot = slot.parentElement;
      }
      mark(slot, true);
    }
  }

  // --- Explore: search bar only -------------------------------------------

  function updateSearch() {
    const box = document.activeElement;
    const input = document.querySelector('input[type="search"], input[placeholder="Search"]');
    const searching = !!input && (input === box || input.value !== '');
    if (searching !== root.hasAttribute('data-fo-searching')) root.toggleAttribute('data-fo-searching', searching);
    for (const v of document.querySelectorAll('main video')) if (!v.paused) v.pause();

    // In narrow windows Instagram can squash the results into a thin strip.
    const result = input && document.querySelector('main nav a[href]');
    if (!searching || !result) return;
    for (let el = result.parentElement; el && !el.contains(input); el = el.parentElement) {
      if (el.offsetHeight < 120 && /auto|scroll|hidden/.test(getComputedStyle(el).overflowY)) {
        el.setAttribute('data-fo-results', '');
      }
    }
  }

  // --- Single post or reel: no "More posts from..." grid underneath --------

  function cleanPost() {
    const main = document.querySelector('main');
    const media = main && main.querySelector('article, video');
    if (!media) return;
    for (const [text, el] of labels(main)) {
      if (!text.startsWith('more posts from') || el.closest(`[${HIDE}]`)) continue;
      let block = el;
      while (block.parentElement !== main && !block.parentElement.contains(media)) block = block.parentElement;
      if (!block.contains(media)) mark(block, true);
    }
  }

  // --- "Use the app" buttons, banners and pop-ups --------------------------

  const CONTROLS = 'a[href], button, [role="button"], [role="link"]';
  const lastClick = new WeakMap();
  const wording = (el) => el.textContent.trim().toLowerCase();
  const isPrompt = (el) => APP_PROMPTS.has(wording(el)) || /open app$/i.test(el.getAttribute('aria-label') || '');
  const isDismiss = (el) => DISMISS.has(wording(el)) ||
    [el, ...el.querySelectorAll('[aria-label]')].some((e) => DISMISS.has((e.getAttribute('aria-label') || '').toLowerCase()));

  function removeAppPrompts() {
    if (!document.body) return;
    const blocks = new Set();
    let stuck = false;
    for (const [text, el] of labels(document.body, 90)) {
      const sentence = APP_SENTENCE.test(text);
      if (!sentence && !APP_PROMPTS.has(text)) continue;
      if (el.closest('article ul, [role="row"], script, style')) continue; // comments and messages
      const dialog = el.closest('[role="dialog"]');
      const control = el.closest(CONTROLS);
      if (dialog && !dialog.querySelector('input, textarea, [contenteditable="true"]')) {
        // Close pop-ups the normal way, so the page behind scrolls again.
        let layer = dialog;
        let button = null;
        for (let up = dialog; up && up !== document.body && !up.querySelector('main'); up = up.parentElement) {
          layer = up;
          button = button || [...up.querySelectorAll(CONTROLS)].find(isDismiss);
        }
        // Try again while it stays open: the button may not be ready at first.
        if (button && Date.now() - (lastClick.get(button) || 0) > 900) {
          lastClick.set(button, Date.now());
          button.click();
        }
        blocks.add(layer);
        stuck = true;
      } else if (sentence || (control && isPrompt(control))) {
        blocks.add(promptBlock(control || el));
      }
    }
    for (const old of document.querySelectorAll('[data-fo-app]')) if (!blocks.has(old)) old.removeAttribute('data-fo-app');
    for (const b of blocks) if (!b.hasAttribute('data-fo-app')) b.setAttribute('data-fo-app', '');
    if (stuck !== root.hasAttribute('data-fo-unlock')) root.toggleAttribute('data-fo-unlock', stuck);
  }

  // Grow from the button to its whole banner, but never swallow anything else
  // you can use: stop at the first box holding any other button, link or media.
  function promptBlock(start) {
    let block = start;
    for (let up = start.parentElement; up && up !== document.body; up = up.parentElement) {
      if (up.matches('main, article, nav, header') || up.textContent.length > 200) break;
      if (up.querySelector('main, article, nav, input, textarea, video, canvas')) break;
      if (![...up.querySelectorAll(CONTROLS)].every((c) => isPrompt(c) || isDismiss(c))) break;
      block = up;
    }
    return block;
  }

  function run() {
    onRoute();
    closeReelsGap();
    removeAppPrompts();
    const route = root.getAttribute('data-fo-route');
    if (route === 'home') cleanFeed();
    else if (route === 'explore') updateSearch();
    else if (route === 'post') cleanPost();
  }

  new MutationObserver(run).observe(root, { childList: true, subtree: true, characterData: true });
  for (const type of ['popstate', 'focusin', 'focusout', 'input']) window.addEventListener(type, () => setTimeout(run), true);
  setInterval(run, 500); // catches address changes that alter nothing else
  run();
})();
