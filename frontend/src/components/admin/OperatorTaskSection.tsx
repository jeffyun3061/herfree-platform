'use client';

import Link from 'next/link';
import { useApiQuery } from '@/hooks/useApiQuery';
import { fetchOperatorTasks } from '@/lib/api/admin/operations';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';

const boardLabel = (type: string) => type === 'INQUIRY' ? '운영 문의(이전)' : '상담문의';
function waiting(at: string | null, now: string) {
  if (!at) return '대기 없음';
  const hours = Math.max(0, Math.floor((Date.parse(now) - Date.parse(at)) / 3600000));
  return hours >= 24 ? `${Math.floor(hours / 24)}일 ${hours % 24}시간 대기` : `${hours}시간 대기`;
}

export function OperatorTaskSection() {
  const { data, isLoading, error, refetch } = useApiQuery(fetchOperatorTasks, []);
  return <section className="rounded-[20px] border border-[#E7DFD2] bg-[#FFFCF7] p-4 lg:col-span-2">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-lg font-extrabold">먼저 처리할 일</h2>
      <button type="button" onClick={() => void refetch()} disabled={isLoading} className="min-h-11 rounded-xl px-3 text-sm font-bold text-[#0B3B36] disabled:opacity-50">새로고침</button>
    </div>
    {isLoading ? <LoadingSpinner label="대기 업무 확인 중…" /> : error ? <ErrorMessage message={error} /> : data && <>
      <p className="mb-3 text-xs text-[#687269]">24시간이 지난 접수부터 확인해 주세요. 운영자 답글이 없는 활성 글을 집계합니다.</p>
      <div className="grid gap-2">
        <Link href="/admin?tab=reports" className="rounded-xl bg-[#F7F1E7] p-3 text-sm">
          <span className="font-bold">24시간 지난 신고</span><span className="float-right font-bold text-[#9D3D22]">{data.overdueReports}건 ›</span>
        </Link>
        {(() => {
          // 운영 문의는 상담문의로 합쳤다 — 두 게시판의 미답변을 한 카드로 더해 보여준다
          const queues = data.queues.filter((q) => q.boardType === 'INQUIRY' || q.boardType === 'PRIVATE_CONSULT');
          const pending = queues.reduce((sum, q) => sum + q.pending, 0);
          const overdue = queues.reduce((sum, q) => sum + q.overdue, 0);
          const oldest = queues.map((q) => q.oldest).filter((at): at is string => Boolean(at))
            .sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? null;
          return <Link href="/consult?status=pending" className="rounded-xl border border-[#E7DFD2] p-3">
            <div className="flex justify-between gap-2 text-sm"><span className="font-bold">상담문의</span><span>{pending}건 미답변 ›</span></div>
            <p className="mt-1 text-xs text-[#687269]">24시간 초과 {overdue}건 · 가장 오래된 글 {waiting(oldest, data.generatedAt)} · 예전 운영 문의 포함</p>
          </Link>;
        })()}
      </div>
      {data.oldestTasks.length > 0 && <div className="mt-4">
        <h3 className="text-sm font-bold">오래 기다린 문의·상담</h3>
        <ul className="mt-2 divide-y divide-[#E7DFD2]">
          {data.oldestTasks.map((task) => <li key={task.id}><Link className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm" href={`/community/posts/${task.id}`}>
            <span>{boardLabel(task.boardType)} #{task.id}</span><span className="text-xs text-[#687269]">{waiting(task.createdAt, data.generatedAt)} ›</span>
          </Link></li>)}
        </ul>
      </div>}
      <p className="mt-3 text-xs text-[#687269]">확인 시각 {new Date(data.generatedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>
    </>}
    <div className="mt-4 grid grid-cols-2 gap-2 text-center text-sm font-bold">
      {[['회원 관리', 'users'], ['운영 이력', 'audit'], ['공지 작성', 'notices'], ['콘텐츠 관리', 'contents']].map(([label, tab]) =>
        <Link key={tab} className="rounded-xl bg-[#EEF4EF] px-3 py-3 text-[#0B3B36]" href={`/admin?tab=${tab}`}>{label}</Link>)}
    </div>
  </section>;
}
