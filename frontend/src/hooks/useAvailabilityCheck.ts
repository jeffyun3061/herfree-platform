'use client';

import { useCallback, useRef, useState } from 'react';

export type AvailabilityStatus = 'idle' | 'invalid' | 'checking' | 'available' | 'unavailable' | 'error';

export type AvailabilityState = {
  /** 이 상태가 가리키는 값(정규화한 키). 입력값과 다르면 결과는 무효다. */
  key: string;
  status: AvailabilityStatus;
  message: string | null;
};

type Options = {
  /** 같은 값인지 판단하는 키(예: 이메일은 소문자·공백 제거). */
  normalize: (value: string) => string;
  /** 형식 오류면 문구, 아니면 null. */
  validate: (value: string) => string | null;
  /** 서버 확인. value는 앞뒤 공백을 뺀 값. */
  check: (value: string) => Promise<{ available: boolean }>;
  availableMessage: string;
  unavailableMessage: string;
};

export const AVAILABILITY_ERROR_MESSAGE = '확인하지 못했어요. 다시 시도해 주세요.';

const IDLE: AvailabilityState = { key: '', status: 'idle', message: null };

/**
 * 이메일·닉네임 자동 확인. 칸을 벗어날 때(blur)와 제출할 때 ensure를 부른다.
 * - 값이 바뀌면 즉시 이전 결과를 지운다(change).
 * - 같은 값을 확인하는 중이면 그 요청을 다시 쓴다.
 * - 응답이 왔을 때 입력값이 이미 바뀌었으면 화면에는 반영하지 않는다.
 */
export function useAvailabilityCheck(options: Options) {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [state, setStateRaw] = useState<AvailabilityState>(IDLE);
  const stateRef = useRef<AvailabilityState>(IDLE);
  const currentKeyRef = useRef('');
  // 값별 진행 중 요청. A→B→A로 돌아와도 A 요청을 다시 쓰고, 값마다 가장 최근 요청의 응답만 반영한다.
  const inflightRef = useRef(new Map<string, { id: number; promise: Promise<AvailabilityStatus> }>());
  const requestSeqRef = useRef(0);

  const setState = useCallback((next: AvailabilityState) => {
    stateRef.current = next;
    setStateRaw(next);
  }, []);

  const change = useCallback((value: string) => {
    const key = optionsRef.current.normalize(value);
    currentKeyRef.current = key;
    if (stateRef.current.key !== key || stateRef.current.status === 'invalid') {
      setState({ key, status: 'idle', message: null });
    }
  }, [setState]);

  const ensure = useCallback((value: string): Promise<AvailabilityStatus> => {
    const { normalize, validate, check, availableMessage, unavailableMessage } = optionsRef.current;
    const key = normalize(value);
    currentKeyRef.current = key;

    const invalid = validate(value);
    if (invalid) {
      setState({ key, status: 'invalid', message: invalid });
      return Promise.resolve('invalid');
    }

    const current = stateRef.current;
    if (current.key === key && (current.status === 'available' || current.status === 'unavailable')) {
      return Promise.resolve(current.status);
    }
    const running = inflightRef.current.get(key);
    if (running) {
      if (current.key !== key || current.status !== 'checking') setState({ key, status: 'checking', message: null });
      return running.promise;
    }

    const id = ++requestSeqRef.current;
    setState({ key, status: 'checking', message: null });
    const promise = check(value.trim())
      .then((result): AvailabilityStatus => (result.available ? 'available' : 'unavailable'))
      .catch((): AvailabilityStatus => 'error')
      .then((status) => {
        const isLatest = inflightRef.current.get(key)?.id === id;
        if (isLatest) inflightRef.current.delete(key);
        if (isLatest && currentKeyRef.current === key) {
          setState({
            key,
            status,
            message:
              status === 'available'
                ? availableMessage
                : status === 'unavailable'
                  ? unavailableMessage
                  : AVAILABILITY_ERROR_MESSAGE,
          });
        }
        return status;
      });
    inflightRef.current.set(key, { id, promise });
    return promise;
  }, [setState]);

  /** 형식만 바로 검사해 오류를 칸 아래에 보인다. 형식이 맞으면 true. */
  const validateNow = useCallback((value: string): boolean => {
    const { normalize, validate } = optionsRef.current;
    const invalid = validate(value);
    if (!invalid) return true;
    const key = normalize(value);
    currentKeyRef.current = key;
    setState({ key, status: 'invalid', message: invalid });
    return false;
  }, [setState]);

  const isAvailableFor = useCallback(
    (value: string) => state.status === 'available' && state.key === optionsRef.current.normalize(value),
    [state],
  );

  /** 지금 값이 이미 '사용할 수 없음'으로 확인됐는지(제출 시 오류 순서 판단용). */
  const isUnavailableFor = useCallback(
    (value: string) => state.status === 'unavailable' && state.key === optionsRef.current.normalize(value),
    [state],
  );

  /** 서버가 가입 때 중복(409)을 알려 온 경우 등, 결과를 직접 정한다. */
  const markUnavailable = useCallback((value: string, message: string) => {
    const key = optionsRef.current.normalize(value);
    setState({ key, status: 'unavailable', message });
  }, [setState]);

  return { state, change, ensure, validateNow, isAvailableFor, isUnavailableFor, markUnavailable, normalize: options.normalize };
}
