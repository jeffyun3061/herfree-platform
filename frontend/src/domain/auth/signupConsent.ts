/**
 * 회원가입 화면의 동의 4개(필수 3 + 선택 1).
 * 민감정보 처리·건강정보 통계 활용 동의는 개인일지를 처음 쓸 때 따로 받으므로 가입 요청에는 항상 false로 보낸다.
 */
export type SignupConsentState = {
  agreeTerms: boolean;
  agreePrivacy: boolean;
  agreeAge: boolean;
  agreeMarketing: boolean;
};

export type SignupAgreementPayload = SignupConsentState & {
  agreeSensitive: boolean;
  agreeHealthStatistics: boolean;
};

export const SIGNUP_CONSENT_INITIAL: SignupConsentState = {
  agreeTerms: false,
  agreePrivacy: false,
  agreeAge: false,
  agreeMarketing: false,
};

export const REQUIRED_SIGNUP_CONSENTS = ['agreeTerms', 'agreePrivacy', 'agreeAge'] as const;
export type RequiredSignupConsent = (typeof REQUIRED_SIGNUP_CONSENTS)[number];

export function isRequiredSignupAgreed(value: SignupConsentState): boolean {
  return REQUIRED_SIGNUP_CONSENTS.every((key) => value[key]);
}

/** 빠진 필수 동의 중 첫 번째(화면 순서). 모두 했으면 null. */
export function firstMissingRequiredConsent(value: SignupConsentState): RequiredSignupConsent | null {
  return REQUIRED_SIGNUP_CONSENTS.find((key) => !value[key]) ?? null;
}

export function isAllSignupConsentChecked(value: SignupConsentState): boolean {
  return value.agreeTerms && value.agreePrivacy && value.agreeAge && value.agreeMarketing;
}

export function setAllSignupConsent(checked: boolean): SignupConsentState {
  return { agreeTerms: checked, agreePrivacy: checked, agreeAge: checked, agreeMarketing: checked };
}

export function toSignupAgreementPayload(value: SignupConsentState): SignupAgreementPayload {
  return {
    agreeTerms: value.agreeTerms,
    agreePrivacy: value.agreePrivacy,
    agreeAge: value.agreeAge,
    agreeMarketing: value.agreeMarketing,
    agreeSensitive: false,
    agreeHealthStatistics: false,
  };
}
