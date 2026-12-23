import { redirect } from 'next/navigation';

// 운영 문의는 상담문의로 합쳤다. 예전 수정 링크(?postId=)는 번호만 넘겨 그대로 이어 준다.
export default async function InquiryWritePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { postId } = await searchParams;
  const id = typeof postId === 'string' && /^\d+$/.test(postId) ? postId : null;
  redirect(id ? `/consult/write?postId=${id}` : '/consult/write');
}
