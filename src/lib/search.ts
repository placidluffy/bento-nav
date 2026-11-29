import type { LinkItem } from './schema';

export function getDisplayDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getFaviconUrl(link: Pick<LinkItem, 'url' | 'icon'>): string {
  if (link.icon && link.icon.trim()) return link.icon.trim();
  try {
    const domain = new URL(link.url).hostname;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
  } catch {
    return '';
  }
}

const GRADIENTS = [
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-violet-500 to-purple-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-sky-600',
] as const;

export function getFallbackGradient(title: string): string {
  let hash = 0;
  for (let index = 0; index < title.length; index += 1) {
    hash = title.charCodeAt(index) + ((hash << 5) - hash);
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

export function matchesSearch(link: LinkItem, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return (
    link.title.toLowerCase().includes(normalized) ||
    link.desc.toLowerCase().includes(normalized) ||
    link.url.toLowerCase().includes(normalized)
  );
}

export function filterLinks(links: LinkItem[], query: string, categoryId: string): LinkItem[] {
  const normalized = query.trim();
  return links.filter((link) => {
    const matchesCategory =
      normalized !== '' || categoryId === 'all' || link.categoryId === categoryId;
    return matchesCategory && matchesSearch(link, normalized);
  });
}
