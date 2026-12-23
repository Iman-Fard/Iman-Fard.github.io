/* Optional audience analytics: basic consent mode. No Google tag before opt-in. */
(function () {
  'use strict';
  if (window.__imanAnalyticsConsent) return;
  const streams = {
    'iman-fard.github.io': 'G-4DVFGK6S78',
    'iman-professional-platform-production.iman-professional-platform.workers.dev': 'G-JNG4Y4EBQE'
  };
  const id = streams[location.hostname];
  const enabled = document.querySelector('meta[name="analytics-enabled"][content="true"]');
  const publicPath = p => /^\/(?:en|fa)(?:\/[a-z0-9-]+)*\/?$/.test(p) || p === '/';
  if (!id || !enabled || !publicPath(location.pathname)) return;
  window.__imanAnalyticsConsent = true;
  const key = 'iman.analytics-consent.v1';
  const ttl = 180 * 86400000;
  let configured = false;
  let lastPage = '';
  let panel;
  const fa = document.documentElement.lang === 'fa';
  const copy = fa ? {
    title: 'انتخاب حریم خصوصی',
    text: 'Google Analytics فقط با اجازهٔ شما برای آمار بازدید استفاده می‌شود و می‌تواند اطلاعات صفحه، مرورگر و دستگاه را با کوکی تحلیلی پردازش کند. رد کردن، دسترسی به سایت را محدود نمی‌کند.',
    accept: 'اجازه به آمار بازدید', decline: 'رد آمار بازدید', settings: 'تنظیمات آمار بازدید', privacy: 'حریم خصوصی', close: 'بستن'
  } : {
    title: 'Your privacy choice',
    text: 'With your permission, Google Analytics measures visits using page, browser and device information and analytics cookies. Declining does not limit access to this website.',
    accept: 'Allow analytics', decline: 'Decline analytics', settings: 'Analytics preferences', privacy: 'Privacy', close: 'Close'
  };
  function choice() {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && ['granted', 'denied'].includes(v.value) && Date.now() - v.at < ttl ? v.value : null;
    } catch (_) { return null; }
  }
  function save(value) {
    try { localStorage.setItem(key, JSON.stringify({value, at: Date.now()})); } catch (_) {}
  }
  function cleanReferrer() {
    try { const u = new URL(document.referrer); return /^https?:$/.test(u.protocol) ? u.origin + '/' : ''; }
    catch (_) { return ''; }
  }
  function clearAnalyticsCookies() {
    document.cookie.split(';').map(c => c.trim().split('=')[0]).filter(n => /^_ga(?:_|$)/.test(n)).forEach(n => {
      ['', '; Domain=' + location.hostname, '; Domain=.' + location.hostname].forEach(domain => {
        document.cookie = n + '=; Max-Age=0; Path=/; SameSite=Lax; Secure' + domain;
      });
    });
  }
  function pageview() {
    if (!configured || choice() !== 'granted' || !publicPath(location.pathname)) return;
    const page = location.origin + location.pathname;
    if (page === lastPage) return;
    lastPage = page;
    window.gtag('event', 'page_view', {page_location: page, page_referrer: cleanReferrer(), page_title: document.title});
  }
  function start() {
    if (configured || choice() !== 'granted') return;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    const denied = {analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'};
    window.gtag('consent', 'default', denied);
    window.gtag('set', 'ads_data_redaction', true);
    window.gtag('set', 'url_passthrough', false);
    window.gtag('set', {page_location: location.origin + location.pathname, page_referrer: cleanReferrer()});
    window.gtag('consent', 'update', {...denied, analytics_storage: 'granted'});
    window.gtag('js', new Date());
    window.gtag('config', id, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_domain: location.hostname, cookie_expires: 30 * 86400, cookie_flags: 'SameSite=Lax;Secure',
      page_location: location.origin + location.pathname, page_referrer: cleanReferrer()
    });
    configured = true;
    const script = document.createElement('script');
    script.id = 'iman-consented-google-tag'; script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(script);
    pageview();
  }
  function select(value) {
    save(value);
    panel.hidden = true;
    if (value === 'granted') start();
    else {
      window['ga-disable-' + id] = true;
      clearAnalyticsCookies();
      // Stop already loaded Google timers without sending a denied-consent ping.
      if (configured) location.reload();
    }
  }
  function button(label, action) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
    b.addEventListener('click', action); return b;
  }
  function mount() {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/analytics-consent.css';
    document.head.appendChild(css);
    panel = document.createElement('section'); panel.id = 'analytics-consent'; panel.className = 'analytics-consent';
    panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', copy.title); panel.dir = fa ? 'rtl' : 'ltr';
    const title = document.createElement('h2'); title.textContent = copy.title;
    const text = document.createElement('p'); text.textContent = copy.text;
    const actions = document.createElement('div'); actions.className = 'analytics-consent-actions';
    actions.append(button(copy.accept, () => select('granted')), button(copy.decline, () => select('denied')));
    const privacy = document.createElement('a'); privacy.textContent = copy.privacy;
    privacy.href = location.hostname === 'iman-fard.github.io' ? '#analytics-privacy' : '/' + (fa ? 'fa' : 'en') + '/privacy/';
    const close = button(copy.close, () => { panel.hidden = true; });
    close.className = 'analytics-consent-close';
    actions.append(privacy, close); panel.append(title, text, actions); document.body.append(panel);
    const settings = button(copy.settings, () => { panel.hidden = false; actions.querySelector('button').focus(); });
    settings.id = 'analytics-preferences'; settings.className = 'analytics-preferences';
    const footer = document.querySelector('footer') || document.body; footer.append(settings);
    const v = choice(); panel.hidden = !!v; close.hidden = !v;
    if (v === 'granted') start(); else clearAnalyticsCookies();
    // Only public path changes count; query/hash changes never cause another page_view.
    ['pushState', 'replaceState'].forEach(method => {
      const original = history[method];
      history[method] = function () { const result = original.apply(this, arguments); setTimeout(pageview, 0); return result; };
    });
    window.addEventListener('popstate', () => setTimeout(pageview, 0));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true}); else mount();
}());
