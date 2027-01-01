import { useSyncExternalStore } from 'react';
import { CHECK_START, getCheckProgress, subscribeCheckProgress } from '@/domain/check/progress';

/** 이 탭에서 하던 이해 테스트. 서버가 그린 첫 화면은 늘 시작 전이다. */
export const useCheckProgress = () => useSyncExternalStore(subscribeCheckProgress, getCheckProgress, () => CHECK_START);
