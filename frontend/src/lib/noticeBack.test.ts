import { beforeEach, describe, expect, it, vi } from 'vitest';
import { redirectTo, resolveContextualBackTarget, resolveNoticeBackHref } from '@/lib/navigateBack';

function visit(...paths: string[]) {
  sessionStorage.setItem('herfree_nav_stack', JSON.stringify(paths));
}

describe('notice list back target', () => {
  beforeEach(() => sessionStorage.clear());

  it.each(['/', '/mypage', '/community', '/community/9'])('returns to %s when the notice list was opened from there', (from) => {
    visit(from, '/notice');
    expect(resolveNoticeBackHref()).toBe(from);
  });

  it('falls back to the community when opened directly or from an unrelated page', () => {
    expect(resolveContextualBackTarget('/notice')).toBe('/community');
    visit('/contents/3', '/notice');
    expect(resolveNoticeBackHref()).toBe('/community');
  });

  it('forgets the old notice board address so going back never returns to it', () => {
    visit('/community/1');
    const replace = vi.fn();
    redirectTo({ replace } as never, '/notice');
    expect(replace).toHaveBeenCalledWith('/notice');
    expect(resolveNoticeBackHref()).toBe('/community');
  });
});
