import { describe, expect, it } from 'vitest';
import { filterLinks, getDisplayDomain, getFallbackGradient, matchesSearch } from '@/lib/search';
import type { LinkItem } from '@/lib/schema';

const links: LinkItem[] = [
  {
    id: '1',
    title: 'GitHub',
    desc: '代码托管',
    url: 'https://github.com',
    icon: '',
    categoryId: 'dev',
    pinned: true,
  },
  {
    id: '2',
    title: 'Docker Hub',
    desc: '容器镜像',
    url: 'https://hub.docker.com',
    icon: '',
    categoryId: 'ops',
    pinned: false,
  },
];

describe('search', () => {
  it('filters by category when there is no query', () => {
    expect(filterLinks(links, '', 'dev').map((link) => link.id)).toEqual(['1']);
    expect(filterLinks(links, '', 'all')).toHaveLength(2);
  });

  it('searches across categories when a query is present', () => {
    expect(filterLinks(links, 'docker', 'dev').map((link) => link.id)).toEqual(['2']);
    expect(filterLinks(links, '代码', 'ops').map((link) => link.id)).toEqual(['1']);
  });

  it('matches title, description and url', () => {
    expect(matchesSearch(links[0], 'github')).toBe(true);
    expect(matchesSearch(links[0], '代码')).toBe(true);
    expect(matchesSearch(links[0], 'github.com')).toBe(true);
    expect(matchesSearch(links[0], 'nothing')).toBe(false);
  });

  it('extracts domain and a stable fallback gradient', () => {
    expect(getDisplayDomain('https://www.github.com/a')).toBe('github.com');
    expect(getDisplayDomain('not a url')).toBe('not a url');
    expect(getFallbackGradient('GitHub')).toBe(getFallbackGradient('GitHub'));
  });
});
