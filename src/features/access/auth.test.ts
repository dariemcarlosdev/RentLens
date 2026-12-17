import { describe, expect, it } from 'vitest';
import { isAuthorized, isSameOriginRequest, safeEqual } from '@/features/access/auth';

const basic = (user: string, password: string) => `Basic ${btoa(`${user}:${password}`)}`;

describe('safeEqual', () => {
  it('matches equal strings only', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
    expect(safeEqual('', 'a')).toBe(false);
  });
});

describe('isAuthorized', () => {
  it('accepts the right password with any username', () => {
    expect(isAuthorized(basic('', 's3cret'), 's3cret')).toBe(true);
    expect(isAuthorized(basic('anyone', 's3cret'), 's3cret')).toBe(true);
  });

  it('keeps colons that belong to the password', () => {
    expect(isAuthorized(basic('u', 'a:b:c'), 'a:b:c')).toBe(true);
  });

  it('rejects wrong, missing or malformed credentials', () => {
    expect(isAuthorized(basic('u', 'nope'), 's3cret')).toBe(false);
    expect(isAuthorized(null, 's3cret')).toBe(false);
    expect(isAuthorized('Bearer s3cret', 's3cret')).toBe(false);
    expect(isAuthorized('Basic !!!not-base64!!!', 's3cret')).toBe(false);
    expect(isAuthorized(`Basic ${btoa('no-colon')}`, 's3cret')).toBe(false);
  });

  it('never authorizes against an empty configured password', () => {
    expect(isAuthorized(basic('u', ''), '')).toBe(false);
  });
});

describe('isAuthorized with username', () => {
  it('requires the matching username when one is configured', () => {
    expect(isAuthorized(basic('dariem', 's3cret'), 's3cret', 'dariem')).toBe(true);
    expect(isAuthorized(basic('other', 's3cret'), 's3cret', 'dariem')).toBe(false);
    expect(isAuthorized(basic('', 's3cret'), 's3cret', 'dariem')).toBe(false);
  });

  it('still rejects a wrong password with the right username', () => {
    expect(isAuthorized(basic('dariem', 'nope'), 's3cret', 'dariem')).toBe(false);
  });

  it('ignores the username when none is configured', () => {
    expect(isAuthorized(basic('anyone', 's3cret'), 's3cret', undefined)).toBe(true);
    expect(isAuthorized(basic('anyone', 's3cret'), 's3cret', '')).toBe(true);
  });
});

describe('isSameOriginRequest', () => {
  it('lets safe methods through', () => {
    expect(isSameOriginRequest('GET', 'https://evil.example', 'app.example')).toBe(true);
  });

  it('accepts state-changing calls from the same host', () => {
    expect(isSameOriginRequest('PUT', 'https://app.example', 'app.example')).toBe(true);
  });

  it('rejects state-changing calls from another site', () => {
    expect(isSameOriginRequest('DELETE', 'https://evil.example', 'app.example')).toBe(false);
    expect(isSameOriginRequest('POST', 'not a url', 'app.example')).toBe(false);
  });

  it('allows calls with no Origin header (non-browser clients)', () => {
    expect(isSameOriginRequest('POST', null, 'app.example')).toBe(true);
  });
});
