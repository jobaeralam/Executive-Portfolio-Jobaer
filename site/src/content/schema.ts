import { z } from 'zod';

/* One schema per content document (a row in the `content` table).
   `.meta({ ui: 'html' })` marks rich text (limited inline HTML), `ui: 'long'` a textarea.
   The dashboard builds its edit forms from these schemas, and every save is validated here. */
const str = z.string();
const long = z.string().meta({ ui: 'long' });
const rich = z.string().meta({ ui: 'html' });
const url = z.string().meta({ ui: 'url' });
const tag = z.array(str);

export const site = z.object({
  name: str, domain: str, email: str.meta({ ui: 'email' }),
  whatsappNumber: str, whatsappDisplay: str, whatsappMessage: str,
  linkedin: url, github: url, upwork: url, careerMatchUrl: url, resumePdf: str,
  tagline: str, showLearning: z.boolean(), learningAccessOpen: z.boolean(),
  timezone: z.object({ label: str, offset: str }),
});

const metric = z.object({ value: str, label: str });
export const hero = z.object({
  status: str, nameLine: str, titles: tag, lead: rich, engage: tag,
  primaryCta: str, contactCta: str, metrics: z.array(metric),
});

export const expertise = z.object({
  eyebrow: str, title: str, desc: long,
  skills: z.array(z.object({ tone: z.enum(['blue', 'emerald', 'indigo', 'amber']), title: str, subtitle: str, body: long, tags: tag })),
  certsEyebrow: str, certsTitle: str, certsBadge: str,
  certs: z.array(z.object({ badge: str, color: str.meta({ ui: 'color' }), meta: str, name: str, code: str })),
});

export const experience = z.object({
  eyebrow: str, title: str, desc: long,
  roles: z.array(z.object({ date: str, org: str, role: str, open: z.boolean(), points: z.array(rich) })),
});

export const caseStudies = z.object({
  eyebrow: str, title: str, desc: long,
  filters: z.array(z.object({ id: str, label: str })),
  items: z.array(z.object({
    id: str, category: str, badge: str, metric: str, title: str, summary: long, tags: tag,
    challenge: long, solution: z.array(long), outcome: long,
  })),
});

const chip = z.object({ value: str, label: str, active: z.boolean() });
export const hire = z.object({
  eyebrow: str, title: str, desc: long, optionsTitle: str, whatsappMessage: str,
  models: z.array(z.object({ meta: str, title: str, body: long })),
  builder: z.object({ title: str, desc: long, engagement: z.array(chip), domains: z.array(chip), timeline: z.array(chip) }),
  servicesEyebrow: str, servicesTitle: str, servicesDesc: str,
  services: z.array(z.object({ title: str, body: long, quote: str })),
});

export const tools = z.object({
  eyebrow: str, title: str, desc: long, badge: str,
  filters: z.array(z.object({ id: str, label: str })),
  ctaMeta: str, ctaTitle: str, ctaBody: long,
  items: z.array(z.object({
    id: str, name: str, version: str, category: str, categoryLabel: str,
    shortDesc: long, fullDesc: long, features: z.array(long),
    requirements: str, packageInfo: str, usage: long, sha256: str, fileName: str,
    downloadUrl: str, isLiveFile: z.boolean(),
  })),
});

export const learning = z.object({
  eyebrow: str, title: str, desc: long, status: str,
  topics: z.array(z.object({
    tone: z.enum(['blue', 'emerald', 'indigo', 'amber']), title: str, body: long, bullets: tag,
    topic: str, inquiry: str, key: str, url: url,
  })),
});

export const about = z.object({
  eyebrow: str, title: str, bio: z.array(rich), photo: str,
  profileTitle: str, profileSubtitle: str, profileTags: tag, profileNote: long,
  stats: z.array(metric),
  educationTitle: str, education: z.array(z.object({ degree: str, title: str, institute: str })),
  remoteTitle: str, remote: z.array(rich),
  languagesTitle: str, languages: z.array(z.object({ name: str, level: str })), languagesNote: long,
});

export const faq = z.object({
  eyebrow: str, title: str, desc: long,
  items: z.array(z.object({ q: str, a: rich, open: z.boolean() })),
});

export const contact = z.object({
  eyebrow: str, title: str, desc: long, formTitle: str, formIntro: long,
  inquiryTypes: z.array(z.object({ value: str, label: str })),
  platformsTitle: str, platforms: z.array(z.object({ name: str, title: str, subtitle: str })),
  cards: z.array(z.object({ meta: str, value: str })),
});

export const inquirySuggestions = z.record(str, z.array(z.object({ label: str, desc: str, text: long })));
export const m365Checklist = long;

export const resume = z.object({
  name: str, headline: str, contact: tag, availability: str, summary: long,
  achievements: z.array(z.tuple([str, long])),
  skills: z.array(z.tuple([str, long])),
  experience: z.array(z.object({ title: str, dates: str, org: str, points: z.array(long) })),
  certifications: tag, education: tag, extras: z.array(z.tuple([str, long])),
});

export const seo = z.object({
  home: z.object({ title: str, description: long, keywords: long, ogTitle: str, ogDescription: long, ogImage: str }),
  resume: z.object({ title: str, description: long }),
});

export const navigation = z.object({
  links: z.array(z.object({ label: str, mobileLabel: str, href: str })),
  toolsMenu: z.object({ after: str, label: str, careerLabel: str, toolsLabel: str }),
  resumeButton: str,
});

export const schemas = {
  site, hero, expertise, experience, caseStudies, hire, tools, learning, about, faq, contact,
  inquirySuggestions, m365Checklist, resume, seo, navigation,
} as const;

export type ContentKey = keyof typeof schemas;
export const contentKeys = Object.keys(schemas) as ContentKey[];
export type SiteContent = { [K in ContentKey]: z.infer<(typeof schemas)[K]> };
