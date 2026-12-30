// Builds src/content/seed.json from the current static site (../index.html, ../js/data.js, ../js/resume.js).
// Run once; afterwards the content lives in the database and is edited from the dashboard.
import { parseHTML } from 'linkedom';
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (f) => readFileSync(path.join(root, f), 'utf8');
const { document } = parseHTML(read('index.html'));

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const html = (el) => (el ? el.innerHTML.replace(/\s+/g, ' ').trim() : '');
const style = (el, prop) => { const m = (el?.getAttribute('style') || '').match(new RegExp(prop + '\\s*:\\s*([^;]+)')); return m ? m[1].trim() : ''; };

// ---- window.PORTFOLIO_DATA and RESUME from the existing JS files
function load(file, pick) {
  const ctx = { window: {}, document: {}, console };
  vm.createContext(ctx);
  vm.runInContext(read(file), ctx);
  return pick(ctx.window);
}
const DATA = load('js/data.js', (w) => w.PORTFOLIO_DATA);
let RESUME; {
  const src = read('js/resume.js');
  const m = src.match(/var RESUME = (\{[\s\S]*?\n  \});/);
  RESUME = vm.runInNewContext('(' + m[1] + ')');
}

// ---- sections
const hero = $('.hero');
const heroTitle = $('.hero-title', hero);
const seed = {};

seed.site = {
  name: 'S M Jobaer Alam',
  domain: 'www.jobaeralam.com',
  email: DATA.EMAIL_CONFIG.recipientEmail,
  whatsappNumber: '8801712695028',
  whatsappDisplay: '+880 1712-695028',
  whatsappMessage: 'Hello Jobaer, I visited your portfolio and would like to connect.',
  linkedin: 'https://www.linkedin.com/in/smjobaeralam',
  github: 'https://github.com/jobaeralam',
  upwork: 'https://www.upwork.com/freelancers/~019254d8594a75ff82',
  careerMatchUrl: 'https://careermatch.jobaeralam.com',
  resumePdf: 'downloads/S_M_Jobaer_Alam_Resume.pdf',
  tagline: text($('.site-footer .footer-row > div'))?.replace(/^S M Jobaer Alam — /, ''),
  showLearning: DATA.SHOW_LEARNING_SECTION,
  learningAccessOpen: DATA.LEARNING_ACCESS_OPEN,
  timezone: { label: 'Dhaka', offset: 'UTC+6' },
};

seed.hero = {
  status: text($('.status-pill', hero)),
  nameLine: 'S M Jobaer Alam',
  titles: $$('.hero-title-line', heroTitle).map(text),
  lead: html($('.hero-lead', hero)),
  engage: $$('.hero-engage li', hero).map(text),
  primaryCta: text($('.hero-cta-group a.btn-primary', hero)),
  contactCta: text($('.hero-cta-group a.btn-emerald', hero)),
  metrics: $$('.metric-card', hero).map((c) => ({ value: text($('.metric-value', c)), label: text($('.metric-label', c)) })),
};

const expertise = $('#expertise');
seed.expertise = {
  eyebrow: text($('.eyebrow', expertise)),
  title: text($('.section-title', expertise)),
  desc: text($('.section-desc', expertise)),
  skills: $$('.skill-card', expertise).map((c) => ({
    tone: (style($('.skill-icon', c), 'background').match(/badge-(\w+)-bg/) || [])[1] || 'blue',
    title: text($('h3', c)),
    subtitle: text($('.skill-card-head span', c)),
    body: text($('p', c)),
    tags: $$('.tag', c).map(text),
  })),
  certsEyebrow: text($('.eyebrow', $$('.card', expertise).at(-1))),
  certsTitle: 'Microsoft Expert, Associate & Cloud Certifications',
  certsBadge: 'Active Enterprise Credentials',
  certs: $$('.cert-item', expertise).map((c) => ({
    badge: text($('.cert-badge-icon', c)),
    color: style($('.cert-badge-icon', c), 'background'),
    meta: text($('.cert-meta', c)),
    name: text($('.cert-name', c)),
    code: text($('.cert-code', c)),
  })),
};

const exp = $('#experience');
seed.experience = {
  eyebrow: text($('.eyebrow', exp)),
  title: text($('.section-title', exp)),
  desc: text($('.section-desc', exp)),
  roles: $$('.exp-card', exp).map((c) => ({
    date: text($('.exp-date', c)),
    org: text($('.exp-org', c)),
    role: text($('.exp-role', c)),
    open: c.classList.contains('expanded'),
    points: $$('.exp-body li', c).map(html),
  })),
};

const cs = $('#case-studies');
seed.caseStudies = {
  eyebrow: text($('.eyebrow', cs)),
  title: text($('.section-title', cs)),
  desc: text($('.section-desc', cs)),
  filters: $$('[data-case-filter]', cs).map((b) => ({ id: b.dataset.caseFilter, label: text(b) })),
  items: $$('.case-card', cs).map((c) => {
    const id = $('.js-open-case', c).dataset.caseId;
    const d = DATA.CASE_STUDIES[id];
    return {
      id, category: c.dataset.category,
      badge: text($('.case-badge', c)), metric: text($('.case-metric', c)),
      title: text($('.case-title', c)), summary: text($('.case-summary', c)),
      tags: $$('.tag', c).map(text),
      challenge: d.challenge, solution: d.solution, outcome: d.outcome,
    };
  }),
};

const hire = $('#hire-me');
const chips = (id) => $$('#' + id + ' .choice-chip', hire).map((b) => ({ value: b.dataset.val, label: text(b), active: b.classList.contains('active') }));
seed.hire = {
  eyebrow: text($('.eyebrow', hire)),
  title: text($('.section-title', hire)),
  desc: text($('.section-desc', hire)),
  optionsTitle: 'Engagement Options',
  whatsappMessage: 'Hello Jobaer, I would like to discuss an opportunity.',
  models: $$('.model-item', hire).map((m) => ({ meta: text($('.cert-meta', m)), title: text($('h4', m)), body: text($('p', m)) })),
  builder: {
    title: 'Interactive Scope & Role Builder',
    desc: text($('p', $$('.card', hire)[1])),
    engagement: chips('builder-engagement'),
    domains: chips('builder-domains'),
    timeline: chips('builder-timeline'),
  },
  servicesEyebrow: text($('.services-head .eyebrow', hire)),
  servicesTitle: text($('.services-head h3', hire)),
  servicesDesc: text($('.services-head p', hire)),
  services: $$('.service-card', hire).map((s) => ({ title: text($('h4', s)), body: text($('p', s)), quote: $('.js-service-quote', s).dataset.service })),
};

const tools = $('#tools');
seed.tools = {
  eyebrow: text($('.eyebrow', tools)),
  title: text($('.section-title', tools)),
  desc: text($('.section-desc', tools)),
  badge: text($('.overlap-status', tools)),
  filters: $$('[data-tool-filter]', tools).map((b) => ({ id: b.dataset.toolFilter, label: text(b) })),
  ctaMeta: text($('.tools-cta-banner .cert-meta')),
  ctaTitle: text($('.tools-cta-banner h3')),
  ctaBody: text($('.tools-cta-banner p')),
  items: DATA.FREE_TOOLS_CATALOG,
};

const learn = $('#learning');
const sp = DATA.SHAREPOINT_LEARNING_LINKS;
seed.learning = {
  eyebrow: text($('.eyebrow', learn)),
  title: text($('.section-title', learn)),
  desc: text($('.section-desc', learn)),
  status: text($('#learning-status')),
  topics: $$('.learning-card', learn).map((c) => ({
    tone: [...c.classList].find((x) => x.startsWith('tone-'))?.slice(5) || 'blue',
    title: text($('h3', c)),
    body: text($('p', c)),
    bullets: $$('.learning-list li', c).map(text),
    topic: $('.js-learning-request', c).dataset.topic,
    inquiry: $('.js-learning-request', c).getAttribute('data-inquiry'),
    key: $('.js-learning-open', c).dataset.sharepointTopic,
    url: sp[$('.js-learning-open', c).dataset.sharepointTopic],
  })),
};

const about = $('#about');
const cards = $$('.edu-lang-grid > .card', about);
seed.about = {
  eyebrow: text($('.eyebrow', about)),
  title: text($('.section-title', about)),
  bio: $$('.about-bio', about).map(html),
  photo: 'images/profile.jpg',
  profileTitle: text($('.about-profile-card h3')),
  profileSubtitle: text($('.about-profile-card .profile-top > div:last-child > div')),
  profileTags: $$('.about-profile-card .tag', about).map(text),
  profileNote: text($('.about-profile-cta-note', about)),
  stats: $$('.p-stat', about).map((s) => ({ value: text($('strong', s)), label: text($('span', s)) })),
  educationTitle: text($('h3', cards[0])),
  education: $$('.edu-item', cards[0]).map((e) => ({ degree: text($('.edu-deg', e)), title: text($('.edu-title', e)), institute: text($('.edu-inst', e)) })),
  remoteTitle: text($('h3', cards[1])),
  remote: $$('li', cards[1]).map(html),
  languagesTitle: text($('h3', cards[2])),
  languages: $$('.lang-item', cards[2]).map((l) => ({ name: text($('span', l)), level: text($('.tag', l)) })),
  languagesNote: text($('p', cards[2])),
};

const faq = $('#faq');
seed.faq = {
  eyebrow: text($('.eyebrow', faq)),
  title: text($('.section-title', faq)),
  desc: text($('.section-desc', faq)),
  items: $$('.faq-item', faq).map((f) => ({ q: text($('.faq-q span', f)), a: html($('.faq-a', f)), open: f.classList.contains('open') })),
};

const contact = $('#contact');
seed.contact = {
  eyebrow: text($('.eyebrow', contact)),
  title: text($('.section-title', contact)),
  desc: text($('.section-desc', contact)),
  formTitle: text($('.contact-form-card h3')),
  formIntro: text($('.contact-form-card h3 + p')),
  inquiryTypes: $$('#contact-type option').map((o) => ({ value: o.getAttribute('value'), label: text(o) })),
  platforms: $$('.js-platform-btn', contact).map((b) => ({ name: b.dataset.platform, title: text($('strong', b)), subtitle: text($('span', b)).replace(/\s*→\s*$/, '') })),
  platformsTitle: text($('.platforms-grid').previousElementSibling),
  cards: $$('.contact-card', contact).map((c) => ({ meta: text($('.cert-meta', c)), value: text($('.cert-meta', c)?.nextElementSibling) })),
};

seed.inquirySuggestions = DATA.INQUIRY_SUGGESTIONS;
seed.m365Checklist = DATA.M365_CHECKLIST_TEXT;
seed.resume = RESUME;
seed.seo = {
  home: {
    title: text($('title')),
    description: $('meta[name="description"]').getAttribute('content'),
    keywords: $('meta[name="keywords"]').getAttribute('content'),
    ogTitle: $('meta[property="og:title"]').getAttribute('content'),
    ogDescription: $('meta[property="og:description"]').getAttribute('content'),
    ogImage: 'images/og-image.png',
  },
  resume: {
    title: 'S M Jobaer Alam — Resume | Microsoft 365, Azure & Security',
    description: 'Resume of S M Jobaer Alam: Microsoft 365, Azure and security expert with 16+ years in enterprise IT. Open to USA, Canada and EU roles and freelance projects.',
  },
};
seed.navigation = {
  links: [
    { label: 'Expertise', mobileLabel: 'Expertise & Certifications', href: 'expertise' },
    { label: 'Experience', mobileLabel: 'Experience', href: 'experience' },
    { label: 'Case Studies', mobileLabel: 'Case Studies', href: 'case-studies' },
    { label: 'Hire Me', mobileLabel: 'Hire Me (USA/Canada/EU Roles & Freelance)', href: 'hire-me' },
    { label: 'Learning', mobileLabel: 'Learning (M365, Cloud & Security)', href: 'learning' },
    { label: 'About', mobileLabel: 'About', href: 'about' },
    { label: 'FAQ', mobileLabel: 'FAQ', href: 'faq' },
    { label: 'Contact', mobileLabel: 'Contact', href: 'contact' },
  ],
  toolsMenu: { after: 'hire-me', label: 'Free Tools', careerLabel: 'Career Analysis', toolsLabel: 'Free Tools' },
  resumeButton: 'Download Resume',
};

writeFileSync(path.join(root, 'site/src/content/seed.json'), JSON.stringify(seed, null, 2) + '\n');
const sizes = Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, Array.isArray(v) ? v.length : Object.keys(v).length]));
console.log('seed written', sizes);
console.log('counts:', { skills: seed.expertise.skills.length, certs: seed.expertise.certs.length, roles: seed.experience.roles.length, cases: seed.caseStudies.items.length, services: seed.hire.services.length, tools: seed.tools.items.length, topics: seed.learning.topics.length, faq: seed.faq.items.length, cards: seed.contact.cards });

// ---- SVG icons reused by the Astro components (exact markup from the current site)
const svg = (sel, i = 0) => { const el = $$(sel)[i]; if (!el) throw new Error('missing icon ' + sel + '[' + i + ']'); return el.outerHTML.replace(/\s+/g, ' '); };
const icons = {
  sun: svg('#icon-sun'), moon: svg('#icon-moon'), menu: svg('#mobile-menu-btn svg'),
  download: svg('.header-resume-btn svg'), heroDownload: svg('.hero-cta-group a.btn-primary svg'),
  globe: svg('.timezone-card .tz-icon-box svg'), mail: svg('.tz-email-display svg'),
  ext: svg('.nav-dropdown-menu .nav-ext-icon'), chevron: svg('.nav-dropdown-trigger .nav-dropdown-chevron'),
  skill: $$('.skill-icon svg').map((e) => e.outerHTML.replace(/\s+/g, ' ')),
  learning: $$('.learning-card .tz-icon-box svg').map((e) => e.outerHTML.replace(/\s+/g, ' ')),
  contact: $$('.contact-icon-wrap svg').map((e) => e.outerHTML.replace(/\s+/g, ' ')),
  close: svg('.js-close-modal svg'), up: svg('#back-to-top-btn svg'),
  whatsapp: svg('.wa-float-circle svg'),
};
writeFileSync(path.join(root, 'site/src/content/icons.json'), JSON.stringify(icons, null, 1) + '\n');
console.log('icons', Object.keys(icons).map((k) => k + (Array.isArray(icons[k]) ? '[' + icons[k].length + ']' : '')).join(' '));

// brand mark inside the header (the inline logo svg)
writeFileSync(path.join(root, 'site/src/content/brand.svg.txt'), $('.brand-badge').innerHTML.trim() + '\n');
