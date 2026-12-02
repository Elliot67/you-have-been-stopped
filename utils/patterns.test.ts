import { describe, expect, it } from 'vitest';
import { commentSpans, compileSites, matchesGroup } from './patterns';

function matcher(sites: string, matchAllSubdomains = false): (url: string) => boolean {
  const compiled = compileSites(sites, matchAllSubdomains);
  return (url) => matchesGroup(url, compiled);
}

describe('compileSites', () => {
  it('returns null regexps for an empty list', () => {
    expect(compileSites('', false)).toEqual({ block: null, allow: null, invalidLines: [] });
    expect(compileSites('\n  \n', false)).toEqual({ block: null, allow: null, invalidLines: [] });
  });

  it('ignores comments and blank lines', () => {
    const compiled = compileSites('# work stuff\n\n  #another\nreddit.com', false);
    expect(compiled.invalidLines).toEqual([]);
    expect(compiled.allow).toBeNull();
    expect(compiled.block?.source).toBe('^https?:\\/+([\\w:]+@)?((www\\.)?reddit\\.com(?=[:/?#]|$))');
    expect(compiled.block?.flags).toBe('i');
  });

  it('builds the LeechBlock regexp with one alternative per pattern', () => {
    const compiled = compileSites('a.com\nb.org/x\n+a.com/ok', false);
    expect(compiled.block?.source).toBe('^https?:\\/+([\\w:]+@)?((www\\.)?a\\.com(?=[:/?#]|$)|(www\\.)?b\\.org\\/x)');
    expect(compiled.allow?.source).toBe('^https?:\\/+([\\w:]+@)?((www\\.)?a\\.com\\/ok)');
  });

  it('uses the all-subdomains prefix when asked', () => {
    expect(compileSites('reddit.com', true).block?.source).toBe(
      '^https?:\\/+([\\w:]+@)?(([^/]*\\.)?reddit\\.com(?=[:/?#]|$))',
    );
  });

  it('converts wildcards like LeechBlock', () => {
    const source = (pattern: string) => compileSites(pattern, false).block?.source.replace(/^.*?@\)\?\((.*)\)$/, '$1');
    expect(source('*.a.com')).toBe('(www\\.)?[^\\/]*\\.a\\.com(?=[:/?#]|$)');
    expect(source('a.com/**/c')).toBe('(www\\.)?a\\.com\\/.*\\/c');
    expect(source('a.com/***')).toBe('(www\\.)?a\\.com\\/.*');
    expect(source('a.com/*+')).toBe('(www\\.)?a\\.com\\/.+');
  });

  it('escapes regexp special characters', () => {
    const match = matcher('a.com/?q=(x)|[y]{z}^$\\');
    expect(match('https://a.com/?q=(x)|[y]{z}^$\\')).toBe(true);
    expect(match('https://a.com/q=x')).toBe(false);
    expect(match('https://aXcom/?q=(x)|[y]{z}^$\\')).toBe(false);
  });

  it('URI-encodes non-ASCII characters', () => {
    const match = matcher('example.com/café\nexample.com/😀');
    expect(match('https://example.com/caf%C3%A9')).toBe(true);
    expect(match('https://example.com/%F0%9F%98%80')).toBe(true);
    expect(compileSites('example.com/😀', false).invalidLines).toEqual([]);
  });

  it('reports invalid lines with 1-based line numbers of the raw text', () => {
    const sites = [
      'reddit.com', // 1
      '', // 2
      '# comment with spaces', // 3
      'reddit.com /r/all', // 4: inner space
      '~keyword', // 5
      '>referrer.com', // 6
      'FILE', // 7
      '+FILE', // 8
      '+', // 9: empty exception
      'https://', // 10: empty after normalization
      '++a.com', // 11
      '+ok.com', // 12
    ].join('\n');
    const compiled = compileSites(sites, false);
    expect(compiled.invalidLines).toEqual([4, 5, 6, 7, 8, 9, 10, 11]);
    expect(compiled.block?.source).toBe('^https?:\\/+([\\w:]+@)?((www\\.)?reddit\\.com(?=[:/?#]|$))');
    expect(compiled.allow?.source).toBe('^https?:\\/+([\\w:]+@)?((www\\.)?ok\\.com(?=[:/?#]|$))');
  });

  it('handles Windows line endings and surrounding whitespace', () => {
    const compiled = compileSites('  a.com  \r\nbad line\r\nb.com\t', false);
    expect(compiled.invalidLines).toEqual([2]);
    expect(compiled.block?.source).toBe(
      '^https?:\\/+([\\w:]+@)?((www\\.)?a\\.com(?=[:/?#]|$)|(www\\.)?b\\.com(?=[:/?#]|$))',
    );
  });

  it('strips protocol, leading www. and trailing slashes', () => {
    const expected = compileSites('reddit.com/r', false).block?.source;
    for (const typed of [
      'http://reddit.com/r',
      'https://www.reddit.com/r/',
      'WWW.reddit.com/r//',
      'HTTPS://reddit.com/r',
    ]) {
      expect(compileSites(typed, false).block?.source).toBe(expected);
    }
    expect(compileSites('+https://www.reddit.com/', false).allow?.source).toBe(
      '^https?:\\/+([\\w:]+@)?((www\\.)?reddit\\.com(?=[:/?#]|$))',
    );
  });
});

describe('matchesGroup', () => {
  it('matches the whole host name for patterns without path (not a prefix of a longer host)', () => {
    const match = matcher('example.com');
    expect(match('https://example.com')).toBe(true);
    expect(match('https://example.com/')).toBe(true);
    expect(match('https://example.com:8080/x')).toBe(true);
    expect(match('https://example.com?q=1')).toBe(true);
    expect(match('https://example.com#top')).toBe(true);
    expect(match('https://example.community.org/')).toBe(false);
    expect(match('https://example.com.evil.net/')).toBe(false);
    expect(matcher('*.example.com')('https://a.example.community/')).toBe(false);
    expect(matcher('example.*')('https://example.org/')).toBe(true);
  });

  it('matches the domain with or without www, not other subdomains by default', () => {
    const match = matcher('reddit.com');
    expect(match('https://reddit.com/')).toBe(true);
    expect(match('https://www.reddit.com/r/all')).toBe(true);
    expect(match('http://reddit.com')).toBe(true);
    expect(match('https://old.reddit.com/')).toBe(false);
    expect(match('https://notreddit.com/')).toBe(false);
  });

  it('matches all subdomains when the setting is on', () => {
    const match = matcher('reddit.com', true);
    expect(match('https://old.reddit.com/')).toBe(true);
    expect(match('https://a.b.reddit.com/x')).toBe(true);
    expect(match('https://reddit.com/')).toBe(true);
    expect(match('https://notreddit.com/')).toBe(false);
  });

  it('matches subdomains with an explicit *.', () => {
    const match = matcher('*.reddit.com');
    expect(match('https://old.reddit.com/')).toBe(true);
    expect(match('https://www.reddit.com/')).toBe(true);
    // Like LeechBlock, `*.reddit.com` needs a subdomain.
    expect(match('https://reddit.com/')).toBe(false);
  });

  it('matches path prefixes', () => {
    const match = matcher('youtube.com/shorts');
    expect(match('https://www.youtube.com/shorts/abc')).toBe(true);
    expect(match('https://www.youtube.com/watch?v=1')).toBe(false);
  });

  it('keeps * inside one path segment and lets ** cross slashes', () => {
    const single = matcher('x.com/*/status');
    expect(single('https://x.com/user/status/123')).toBe(true);
    expect(single('https://x.com/a/b/status')).toBe(false);

    const double = matcher('example.com/**/comments');
    expect(double('https://example.com/a/b/c/comments')).toBe(true);
    expect(double('https://example.com/comments')).toBe(false);
  });

  it('requires at least one character for *+', () => {
    const match = matcher('a.com/x*+');
    expect(match('https://a.com/xy')).toBe(true);
    expect(match('https://a.com/x')).toBe(false);
  });

  it('lets exceptions win over block patterns', () => {
    const match = matcher('reddit.com\n+reddit.com/r/programming');
    expect(match('https://www.reddit.com/r/all')).toBe(true);
    expect(match('https://www.reddit.com/r/programming/top')).toBe(false);
  });

  it('never matches with exceptions only', () => {
    expect(matcher('+reddit.com')('https://reddit.com/')).toBe(false);
  });

  it('is case-insensitive', () => {
    expect(matcher('Reddit.COM/R/All')('HTTPS://WWW.reddit.com/r/all')).toBe(true);
  });

  it('accepts user info and ports like LeechBlock', () => {
    const match = matcher('reddit.com');
    expect(match('https://user:pass@reddit.com/')).toBe(true);
    expect(match('https://reddit.com:8080/')).toBe(true);
  });

  it('only tracks http and https', () => {
    const match = matcher('reddit.com\n*');
    expect(match('ftp://reddit.com/')).toBe(false);
    expect(match('file:///reddit.com/')).toBe(false);
    expect(match('chrome://extensions')).toBe(false);
    expect(match('about:blank')).toBe(false);
  });

  it('never matches an empty group', () => {
    expect(matcher('')('https://reddit.com/')).toBe(false);
    expect(matcher('# only a comment')('https://reddit.com/')).toBe(false);
  });
});

describe('commentSpans', () => {
  it('covers comment lines from the "#" to the last visible character', () => {
    const value = '# social\nreddit.com\n  # indented  \nx.com # not a comment\n#';
    expect(commentSpans(value).map(([start, end]) => value.slice(start, end))).toEqual(['# social', '# indented', '#']);
  });

  it('returns nothing without comments', () => {
    expect(commentSpans('')).toEqual([]);
    expect(commentSpans('reddit.com\nx.com')).toEqual([]);
  });
});
