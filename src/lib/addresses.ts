export const SITE_URL = 'https://gymdiary.pages.dev';

export const REPO_URL = 'https://github.com/GianSegura/reps';

export const newIssueUrl = (title: string, body: string) =>
  `${REPO_URL}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
