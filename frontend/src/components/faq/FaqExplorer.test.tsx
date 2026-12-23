import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FaqExplorer } from '@/components/faq/FaqExplorer';

const state = vi.hoisted(() => ({
  params: '',
  isLoggedIn: false,
  boards: [] as Array<{ id: number; boardType: string }>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(state.params),
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isLoggedIn: state.isLoggedIn }) }));
vi.mock('@/hooks/useBoards', () => ({ useBoards: () => ({ boards: state.boards, isLoading: false }) }));

const chip = (name: RegExp) => within(screen.getByRole('group', { name: 'FAQ 분류' })).getByRole('button', { name });

describe('FaqExplorer', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
    state.params = '';
    state.isLoggedIn = false;
    state.boards = [{ id: 7, boardType: 'ANONYMOUS_QUESTION' }, { id: 9, boardType: 'RELATIONSHIP' }];
  });

  it('renders each question once on the first view', () => {
    const { container } = render(<FaqExplorer />);
    const ids = Array.from(container.querySelectorAll('details')).map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe('faq-1-0');
  });

  it('opens a deep link and then lets the reader filter freely', () => {
    state.params = 'faq=3-3';
    const { container } = render(<FaqExplorer />);
    expect(container.querySelector('#faq-3-3')).toHaveAttribute('open');
    fireEvent.click(chip(/기초정보/));
    expect(container.querySelector('#faq-3-3')).toBeNull();
    expect(chip(/기초정보/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('selects the category from a deep link', () => {
    state.params = `category=${encodeURIComponent('재발관리')}`;
    const { container } = render(<FaqExplorer />);
    expect(chip(/재발관리/)).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('#faq-3-0')).toHaveAttribute('open');
  });

  it('searches across categories and explains empty results', () => {
    render(<FaqExplorer />);
    fireEvent.click(chip(/마음건강/));
    fireEvent.change(screen.getByRole('searchbox', { name: 'FAQ 검색' }), { target: { value: '제왕절개' } });
    expect(screen.getByText('헤르페스 때문에 난임·불임이 생기나요?')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: 'FAQ 검색' }), { target: { value: 'zzzz' } });
    expect(screen.getByText('맞는 질문을 찾지 못했어요')).toBeInTheDocument();
  });

  it('never sends people to the write screen without the anonymous board', () => {
    const askLinks = (name: string) => screen.getAllByRole('link', { name, hidden: true });
    const { unmount } = render(<FaqExplorer />);
    expect(askLinks('익명으로 물어보기')[0]).toHaveAttribute('href', '/login?from=%2Fcommunity%2Fwrite%3FboardId%3D7');
    unmount();

    state.isLoggedIn = true;
    const loggedIn = render(<FaqExplorer />);
    expect(askLinks('익명으로 물어보기')[0]).toHaveAttribute('href', '/community/write?boardId=7');
    loggedIn.unmount();

    state.boards = [];
    render(<FaqExplorer />);
    expect(askLinks('커뮤니티 둘러보기')[0]).toHaveAttribute('href', '/community');
  });
});
