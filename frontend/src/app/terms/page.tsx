import Link from 'next/link';
import { SubpageTitleRow } from '@/components/mypage/MyPageSubpage';
import { OPERATOR_CONTACT_EMAIL, operatorContactMailtoHref } from '@/domain/site/contact';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-[16px] font-bold leading-[1.5] text-[#1E2621]">{title}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
      <div className="hf-page-top hf-page-x">
        <SubpageTitleRow title="이용약관" backHref="/mypage" />
        <p className="pt-4 text-[12px] text-[#666D64]">현행 시행일: 2026년 8월 4일 · 최종 개정일: 2026년 8월 4일</p>

        <div className="prose-policy mt-8 space-y-9 break-keep text-[14px] leading-[1.75] text-[#2C342E] [overflow-wrap:break-word]">
          <Section title="제1조 (목적)">
            <p>이 약관은 Herpfree(헤르프리, 이하 “회사”)가 제공하는 익명 건강 커뮤니티, 개인일지 및 서비스 이용문의 기능의 이용 조건과 권리·의무를 정합니다.</p>
          </Section>

          <Section title="제2조 (서비스의 성격과 의료행위의 부인)">
            <p>서비스는 경험 공유, 정보 탐색 및 개인 기록을 위한 온라인 서비스입니다. 회사와 회원 게시물은 진단·처방·치료·의료행위를 제공하지 않으며, 게시물과 콘텐츠는 참고 정보일 뿐 개인의 의료적 판단을 대신하지 않습니다.</p>
            <p>응급 상황이나 증상 악화 시 의료기관 또는 119 등 적절한 기관에 연락해야 합니다. 상담문의는 서비스 이용·운영·신고 문의만 처리하며 의료 상담을 제공하지 않습니다.</p>
          </Section>

          <Section title="제3조 (회원가입과 이용자격)">
            <p>회원이 약관·개인정보처리방침을 확인하고 필수 동의를 완료해 가입 절차를 마치면 이용계약이 성립합니다. 개인일지를 이용하려는 회원은 별도의 민감정보 처리 동의를 추가로 완료해야 합니다. 이메일 또는 카카오·Google·네이버 등 소셜 로그인을 이용할 수 있으며, 소셜 제공자의 약관과 개인정보처리방침도 적용될 수 있습니다.</p>
            <p>서비스는 만 14세 이상만 이용할 수 있습니다. 가입 화면은 생년월일을 저장하지 않고 만 14세 이상 확인을 받습니다.</p>
          </Section>

          <Section title="제4조 (민감정보와 개인일지)">
            <p>개인일지의 증상·투약·수면·스트레스·기분·유발요인·메모 등 건강 관련 값은 민감정보로 취급하며 일반 개인정보와 구분해 별도 동의를 받습니다. 가입 시 동의하지 않아도 커뮤니티 가입은 가능하지만 개인일지 첫 저장 전에 별도 동의가 필요합니다. 동의를 철회하면 개인일지 기록을 삭제하고 개인일지 이용을 중단합니다.</p>
            <p>개인일지는 로그인한 본인 계정에서만 조회·수정·삭제할 수 있습니다. 자유입력 메모에는 AES-GCM을 적용하고, 구조화된 값은 DB 저장 암호화·TLS·접근권한·접근기록으로 보호합니다. 회사는 운영에 필요한 최소 범위 외에 원문을 공개 커뮤니티, 광고, 외부 연구 또는 AI 학습에 사용하지 않습니다.</p>
            <p>건강정보 통계 활용은 별도의 선택 동의입니다. 동의한 경우에도 최소 표본·셀 억제·반올림 정책을 적용하며, 이는 완전한 익명화를 보증하는 표현이 아닙니다.</p>
          </Section>

          <Section title="제5조 (게시물의 공개와 개인정보)">
            <p>커뮤니티에서 ‘전체 공개’를 선택하면 비회원도 글 제목을 볼 수 있습니다. 글 전체와 댓글 목록을 보려면 로그인해야 합니다. ‘회원 공개’ 글은 비회원 홈의 본문·답글 미리보기에서 제외됩니다. 다만 글 링크를 공유하면 비회원에게도 제목이 표시될 수 있습니다.</p>
            <p><strong>변경 예정(시행일 미정)</strong> 자유게시판·정보공유·연애고지·검사대기에서 ‘전체 공개’로 작성한 글과 익명 고민 글은 비회원 홈에 본문과 헤르프리 운영자 답글의 앞부분이 각각 최대 60자까지 표시될 수 있습니다. 일반 회원의 댓글, 첨부 이미지, 비밀사연, 운영 문의, 상담문의, 개인일지는 이 미리보기에서 제외합니다.</p>
            <p>회사는 적용 대상과 시행일을 최소 30일 전에 안내합니다. 공지에 응답하지 않아도 공개에 동의한 것으로 보지 않습니다. 미리보기는 로그인 없이 홈과 공개 목록 API에서 볼 수 있습니다. 운영자 답글은 글쓴이가 동의한 글에서 운영자가 작성할 때 직접 공개를 선택한 답글 중 첫 번째 한 건만 대상입니다. 나중에 달리는 답글에도 같은 기준을 적용합니다. 기존 답글은 자동 공개되지 않습니다. 시행 전후에 관계없이 작성자가 글마다 별도로 동의한 경우에만 미리보기를 제공합니다. 새 글을 쓸 때 동의하지 않아도 등록할 수 있습니다. 기존 글은 수정 화면에서 직접 동의하기 전까지 제외됩니다. 수정할 때 다시 체크하지 않고 저장하면 미리보기 동의가 철회됩니다.</p>
            <p>본문 미리보기를 원하지 않으면 선택 동의란을 비워 두십시오. 익명 고민은 ‘회원 공개’를 선택할 수 없습니다. 이미 올린 글은 마이페이지의 ‘내가 쓴 글’에서 내용을 수정하거나 삭제할 수 있습니다. 공개 범위 변경이나 노출 중단이 필요하면 운영자에게 문의하십시오.</p>
            <p>익명 작성은 화면에 보이는 닉네임을 가리는 기능일 뿐, 신고·분쟁·권리행사를 위한 내부 계정 연결까지 삭제하지는 않습니다. 실명·연락처·병력·진단명·사진 등 식별 가능 정보나 타인의 개인정보를 공개 게시물에 입력하지 마십시오.</p>
            <p>운영 문의·상담문의·비밀사연의 전체 내용은 작성자와 권한이 있는 운영자에게만 표시됩니다.</p>
          </Section>

          <Section title="제6조 (금지행위)">
            <BulletList items={[
              '타인의 개인정보 또는 비공개 정보를 게시·수집·유포하는 행위',
              '허위 사실, 혐오·괴롭힘, 협박, 불법 콘텐츠 또는 타인의 권리를 침해하는 콘텐츠를 게시하는 행위',
              '의료인이 아닌 사람이 진단·처방·치료를 단정하거나 특정 병원·제품을 대가성으로 홍보하는 행위',
              '광고·스팸·도배·자동화 요청·보안 우회 또는 계정 양도·대여 행위',
              '회사 또는 제3자의 저작권·상표권·초상권·명예를 침해하는 행위',
            ]} />
          </Section>

          <Section title="제7조 (게시물 관리와 이용제한)">
            <p>회사는 법령, 신고 처리, 권리 침해 방지 또는 서비스 운영을 위해 게시물을 숨김·삭제하거나 운영자 화면에서 수정할 수 있습니다. 약관 위반이 반복되거나 긴급한 권리 침해·보안 위험이 있으면 이용을 정지하거나 계약을 해지할 수 있습니다.</p>
            <p>회원이 작성한 게시물의 권리는 회원에게 있습니다. 회사는 서비스 제공·노출·백업·신고 처리에 필요한 범위에서 게시물을 이용할 수 있으며, 탈퇴 시 게시물·댓글은 커뮤니티 맥락 보존을 위해 익명 처리될 수 있습니다.</p>
          </Section>

          <Section title="제8조 (탈퇴와 파기)">
            <p>회원은 언제든 탈퇴를 요청할 수 있습니다. 탈퇴 처리 시 계정 식별정보·인증연결·개인일지는 삭제하고, 게시물·댓글은 작성자 연결을 끊어 익명 처리할 수 있습니다. 신고·감사·법령상 보존이 필요한 최소 정보는 해당 기간 동안 분리 보관할 수 있습니다.</p>
          </Section>

          <Section title="제9조 (서비스 중단과 책임)">
            <p>점검, 장애, 보안 대응, 천재지변 등 사유가 있는 경우 서비스의 전부 또는 일부를 일시 중단할 수 있습니다. 회사는 고의 또는 과실이 있는 경우 관련 법령에 따른 책임을 부담하며, 회원 게시물의 정확성·의료적 유효성을 보증하지 않습니다.</p>
          </Section>

          <Section title="제10조 (수사기관·준거법·문의)">
            <p>회사는 법률상 근거와 적법한 절차가 있는 경우에만 필요한 최소 범위에서 정보를 제공합니다. 웹 인증은 HttpOnly·SameSite 쿠키로 운반되는 만료 access JWT와 CSRF·Origin 검증을 사용하며, 회원의 기기·브라우저 보안까지 보증하지 않습니다. 이 약관은 대한민국 법률에 따르며 관할은 민사소송법 등 강행규정에 따릅니다.</p>
            <p>약관·서비스 이용 문의: <a href={operatorContactMailtoHref()} className="text-primary underline underline-offset-2">{OPERATOR_CONTACT_EMAIL}</a></p>
          </Section>
        </div>

        <p className="mt-8 flex items-center gap-2 border-t border-[#E2DACB] pt-2 text-[14px] text-[#666D64]">
          <Link href="/privacy" className="flex min-h-11 items-center font-medium text-[#15695E] underline-offset-4 hover:underline">개인정보처리방침</Link>
          <span aria-hidden>·</span>
          <Link href="/" className="flex min-h-11 items-center font-medium text-[#15695E] underline-offset-4 hover:underline">홈으로</Link>
        </p>
      </div>
    </div>
  );
}
