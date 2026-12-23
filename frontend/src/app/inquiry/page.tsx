import { redirect } from 'next/navigation';

// 운영 문의는 상담문의로 합쳤다. 예전 링크는 상담문의로 보낸다.
export default function InquiryPage() {
  redirect('/consult');
}
