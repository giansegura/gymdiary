export const ALTERNATIVE_CHECKED = '2026-12-02';

export const OFFICIAL_HOSTS = ['www.hevyapp.com', 'hevy.com', 'www.strong.app', 'help.strongapp.io'] as const;

export const ALTERNATIVE_SOURCES = {
  hevyHome: { label: 'Hevy: home page', href: 'https://www.hevyapp.com/' },
  hevyWeb: { label: 'Hevy: web app', href: 'https://hevy.com/' },
  hevyPricing: { label: 'Hevy: pricing comparison', href: 'https://www.hevyapp.com/hevy-pricing-comparison/' },
  hevyDevices: { label: 'Hevy help: switching devices or platforms', href: 'https://www.hevyapp.com/help/switch-devices-or-platforms/' },
  hevyPlate: { label: 'Hevy: weight plate calculator', href: 'https://www.hevyapp.com/features/weight-plate-calculator/' },
  hevyRpe: { label: 'Hevy: logging RPE', href: 'https://www.hevyapp.com/features/how-to-calculate-rpe/' },
  hevyImport: { label: 'Hevy: import from Strong', href: 'https://www.hevyapp.com/import/strong/' },
  strongHome: { label: 'Strong: home page', href: 'https://www.strong.app/' },
  strongAccount: { label: 'Strong help: why you need an account', href: 'https://help.strongapp.io/article/143-strong-account' },
  strongPro: { label: 'Strong help: what Strong PRO is', href: 'https://help.strongapp.io/article/132-strong-pro' },
  strongPlate: { label: 'Strong help: plate calculator', href: 'https://help.strongapp.io/article/169-plate-calculator' },
} as const;

export type SourceId = keyof typeof ALTERNATIVE_SOURCES;

type Claim = { text: string; sources: readonly SourceId[] };

type Row = {
  topic: string;
  gymdiary: string | ((routines: string) => string);
  link?: { page: 'plates'; label: string };
  hevy: Claim;
  strong: Claim;
};

export const alternative = {
  name: 'Hevy & Strong alternative',
  title: 'Free Hevy Alternative & Strong App Alternative · gymdiary',
  description:
    "Looking for a free Hevy alternative or Strong app alternative? gymdiary is a workout log in your browser, with no account or subscription. See how they compare.",
  headline: 'A free Hevy and Strong app alternative',
  lead: "gymdiary is a workout log that opens in your browser: no store, no account and no subscription. Each set comes filled in with what you lifted last time. Here is how it compares with Hevy and Strong, what each does better, and how to switch.",
  landingLink: 'Switching from Hevy or Strong? See how gymdiary compares →',
  homeLink: 'How gymdiary works →',
  compareTitle: 'gymdiary, Hevy and Strong compared',
  checked: 'Details about Hevy and Strong checked on',
  checkedNote:
    "Each claim about Hevy or Strong links to the page it comes from. The Strong help articles cited here are from 2021, so check them in the app before you decide.",
  hevyLabel: 'Hevy',
  strongLabel: 'Strong',
  rows: [
    {
      topic: 'Price',
      gymdiary: 'Free, with everything included. There is no paid plan and no ads.',
      hevy: {
        text: 'Free to use, with a paid Pro plan for more routines and custom exercises, more advanced analytics and its Trainer feature.',
        sources: ['hevyPricing'],
      },
      strong: {
        text: 'Free accounts, plus a paid Strong PRO that adds unlimited workout templates, all charts and a plate calculator, among other things.',
        sources: ['strongHome', 'strongPro'],
      },
    },
    {
      topic: 'Account',
      gymdiary: 'None. Open it and start logging.',
      hevy: {
        text: 'You sign in with a username and password, and the web app asks you to log in.',
        sources: ['hevyDevices', 'hevyWeb'],
      },
      strong: {
        text: 'Its help center says users are prompted to sign up for an account before using it. The article dates from 2021.',
        sources: ['strongAccount'],
      },
    },
    {
      topic: 'Where it runs',
      gymdiary: "In the browser of any phone or computer. You can install it from there, with no app store.",
      hevy: {
        text: 'iOS and Android apps, Apple Watch and Wear OS, and a web app.',
        sources: ['hevyHome'],
      },
      strong: {
        text: 'iPhone, Android and Apple Watch.',
        sources: ['strongHome'],
      },
    },
    {
      topic: 'Where your data lives',
      gymdiary:
        'Only in your browser, on your device. Nothing is sent anywhere. To use it on another device, move a backup file: there is no sync.',
      hevy: {
        text: 'Tied to your account: you sign in with the same username and password on any device or platform, even on two at once.',
        sources: ['hevyDevices'],
      },
      strong: {
        text: 'In the cloud through your account, so you can open your workouts from any device.',
        sources: ['strongAccount'],
      },
    },
    {
      topic: 'Routines',
      gymdiary: (routines: string) =>
        `Ready routines (${routines}) or plans of your own, which you can duplicate, reorder and edit.`,
      hevy: {
        text: 'The free plan stores up to 4 routines. More needs Pro.',
        sources: ['hevyPricing'],
      },
      strong: {
        text: 'Unlimited workout templates are part of Strong PRO.',
        sources: ['strongPro'],
      },
    },
    {
      topic: 'Progress',
      gymdiary:
        'Progress for each exercise, by week or by month, in volume or top weight, with a “Record” badge when you lift more than ever.',
      hevy: {
        text: 'Lists exercise charts and personal records among its features. More advanced analytics need Pro.',
        sources: ['hevyHome', 'hevyPricing'],
      },
      strong: {
        text: 'Access to all charts is part of Strong PRO.',
        sources: ['strongPro'],
      },
    },
    {
      topic: 'Plate calculator',
      gymdiary: 'Not in the workout screen. A separate plate calculator page is free on this site.',
      link: { page: 'plates', label: 'Open the plate calculator' },
      hevy: {
        text: 'Built in. You turn it on in the workout settings and open it from a barbell exercise.',
        sources: ['hevyPlate'],
      },
      strong: {
        text: 'A Strong PRO feature.',
        sources: ['strongPlate'],
      },
    },
  ] as readonly Row[],
  whyTitle: 'What gymdiary does',
  why: [
    'Every set comes filled in with what you lifted last time, so you start from your last numbers.',
    'There is no account, and what you log never leaves your device.',
    'It works without a signal, in kilograms or pounds, in English and Spanish.',
    'It is free and open source, with no paid plan to upgrade to.',
  ],
  betterTitle: 'When Hevy or Strong fits you better',
  betterLead: 'gymdiary is deliberately small. Pick Hevy or Strong if you want any of these:',
  better: [
    {
      text: 'Your workouts on several devices with one login. Strong keeps them in its cloud, and Hevy lets you sign in on several devices and platforms at once.',
      sources: ['hevyDevices', 'strongAccount'],
    },
    {
      text: 'A watch app. Strong has one for Apple Watch, and Hevy for Apple Watch and Wear OS.',
      sources: ['strongHome', 'hevyHome'],
    },
    {
      text: 'RPE on each set. Hevy lets you log values from 6 to 10.',
      sources: ['hevyRpe'],
    },
    {
      text: 'A plate calculator inside the workout. It is built into Hevy, and Strong has it in PRO.',
      sources: ['hevyPlate', 'strongPlate'],
    },
    {
      text: 'Your Strong history in a new app. Hevy imports it from a CSV file.',
      sources: ['hevyImport'],
    },
  ] as readonly { text: string; sources: readonly SourceId[] }[],
  switchTitle: 'How to switch to gymdiary',
  switchSteps: [
    "Export your history from Hevy or Strong first if you want to keep a copy. gymdiary doesn't import it, so you start with a clean log.",
    'Open gymdiary and pick a ready routine, or build your own plan.',
    'Log your first workout. From the next one, every set comes filled in with what you did.',
  ],
  sourcesTitle: 'Sources',
  disclaimer:
    "Hevy and Strong are trademarks of their owners, and gymdiary isn't affiliated with either. Their plans and prices can change: check them before you decide.",
} as const;
