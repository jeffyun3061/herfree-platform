import { describe, expect, it } from 'vitest';
import {
  SIGNUP_CONSENT_INITIAL,
  firstMissingRequiredConsent,
  isAllSignupConsentChecked,
  isRequiredSignupAgreed,
  setAllSignupConsent,
  toSignupAgreementPayload,
} from '@/domain/auth/signupConsent';
import { passwordChecks, validatePassword, validateSignupNickname } from '@/domain/auth/validate';

describe('signup consent', () => {
  it('requires terms, privacy and age only', () => {
    expect(isRequiredSignupAgreed(SIGNUP_CONSENT_INITIAL)).toBe(false);
    expect(isRequiredSignupAgreed({ agreeTerms: true, agreePrivacy: true, agreeAge: true, agreeMarketing: false })).toBe(true);
  });

  it('finds the first missing required consent in screen order', () => {
    expect(firstMissingRequiredConsent(SIGNUP_CONSENT_INITIAL)).toBe('agreeTerms');
    expect(firstMissingRequiredConsent({ agreeTerms: true, agreePrivacy: false, agreeAge: false, agreeMarketing: true })).toBe('agreePrivacy');
    expect(firstMissingRequiredConsent({ agreeTerms: true, agreePrivacy: true, agreeAge: false, agreeMarketing: false })).toBe('agreeAge');
    expect(firstMissingRequiredConsent(setAllSignupConsent(true))).toBeNull();
  });

  it('toggles the four visible items together', () => {
    expect(isAllSignupConsentChecked(setAllSignupConsent(true))).toBe(true);
    expect(setAllSignupConsent(false)).toEqual(SIGNUP_CONSENT_INITIAL);
  });

  it('always sends health consents as false', () => {
    expect(toSignupAgreementPayload(setAllSignupConsent(true))).toEqual({
      agreeTerms: true,
      agreePrivacy: true,
      agreeAge: true,
      agreeMarketing: true,
      agreeSensitive: false,
      agreeHealthStatistics: false,
    });
  });
});

describe('password checks', () => {
  it('matches validatePassword', () => {
    for (const value of ['', 'short!', 'abcdefghij', 'abcdefghi!', 'a'.repeat(23) + '!', 'a'.repeat(24) + '!', '한글비밀번호입니다아아#']) {
      const checks = passwordChecks(value);
      expect(checks.length && checks.special, value).toBe(validatePassword(value) === null);
    }
  });
});

describe('validateSignupNickname', () => {
  it('uses trimmed 2~20 characters like the server check', () => {
    expect(validateSignupNickname('  ')).toBe('닉네임을 입력해 주세요.');
    expect(validateSignupNickname(' 가 ')).toContain('2자 이상');
    expect(validateSignupNickname(' 담담 ')).toBeNull();
    expect(validateSignupNickname('가'.repeat(21))).toContain('최대 20자');
  });
});
