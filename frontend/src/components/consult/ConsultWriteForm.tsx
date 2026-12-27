'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ConsultHeader, ConsultIcon, useConsultBack } from '@/components/consult/ConsultParts';
import { ChipButton } from '@/components/journal/RecordFields';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { usePostMutation } from '@/hooks/usePosts';
import {
  INQUIRY_CATEGORIES,
  INQUIRY_TITLE_MAX,
  charLength,
  composeInquiryTitle,
  followUpFooter,
  followUpTitle,
  inquiryContentLimit,
  parseInquiryTitle,
  validateInquiryInput,
  type InquiryCategory,
} from '@/domain/consult/inquiry';
import { cn } from '@/lib/cn';

type ConsultWriteFormProps =
  | { mode: 'create'; boardId: number; followUp?: { id: number; title: string } }
  | { mode: 'edit'; boardId: number; post: { id: number; title: string; content: string } };

export function ConsultWriteForm(props: ConsultWriteFormProps) {
  const router = useRouter();
  const formId = useId();
  const followUp = props.mode === 'create' ? props.followUp : undefined;
  const editing = props.mode === 'edit' ? props.post : undefined;
  const initial = editing
    ? parseInquiryTitle(editing.title)
    : followUp
      ? { category: parseInquiryTitle(followUp.title).category, title: followUpTitle(parseInquiryTitle(followUp.title).title) }
      : { category: null, title: '' };

  const [category, setCategory] = useState<InquiryCategory | null>(initial.category);
  const [title, setTitle] = useState(initial.title);
  const [content, setContent] = useState(editing?.content ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const { createPost, updatePost, isSubmitting, error } = usePostMutation();

  const back = useConsultBack(editing ? `/consult/${editing.id}` : followUp ? `/consult/${followUp.id}` : '/consult');
  const followUpId = followUp?.id ?? null;
  const contentLimit = inquiryContentLimit(followUpId);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    const validation = validateInquiryInput({ mode: props.mode, category, title, content, followUpId });
    if (validation) {
      setValidationError(validation);
      return;
    }
    setValidationError(null);
    const composedTitle = composeInquiryTitle(category, title);

    if (editing) {
      const result = await updatePost(editing.id, {
        title: composedTitle,
        content,
        richContent: null,
        isAnonymous: false,
        imageUrl: null,
      });
      if (result) router.replace(`/consult/${result.id}`);
      return;
    }

    const result = await createPost({
      boardId: props.boardId,
      title: composedTitle,
      content: followUpId ? `${content.trimEnd()}${followUpFooter(followUpId)}` : content,
      richContent: null,
      isAnonymous: false,
      imageUrl: null,
    });
    if (result) router.replace(`/consult/${result.id}`);
  };

  const titleId = `${formId}-title`;
  const contentId = `${formId}-content`;
  const counterId = `${formId}-counter`;

  return (
    <main className="mx-auto max-w-app pb-10 lg:max-w-[760px]">
      <ConsultHeader
        title={editing ? '문의 수정' : '문의 남기기'}
        onBack={back}
        backLabel="닫기"
        icon="close"
      />
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="hf-page-x space-y-8 pt-6">
        {followUp ? (
          <p className="break-keep rounded-hf-m bg-[#E6F1EC] px-4 py-3 text-[14px] leading-[1.6] text-[#0B3B36]">
            이전 문의 #{followUp.id}에 이어서 남기는 문의예요. 새 문의로 등록되며, 이전 문의 번호가 함께 남아요.
          </p>
        ) : null}

        <fieldset>
          <legend className="mb-3 text-[16px] font-bold text-[#1E2621]">
            어떤 문의인가요?
            {editing ? <span className="ml-1 text-[12px] font-medium text-[#6B7268]">(선택)</span> : null}
          </legend>
          <div className="flex flex-wrap gap-2">
            {INQUIRY_CATEGORIES.map((item) => {
              const active = category === item;
              return (
                <ChipButton key={item} selected={active} onClick={() => setCategory(active && editing ? null : item)}>
                  {item}
                </ChipButton>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor={titleId} className="mb-2.5 block text-[16px] font-bold text-[#1E2621]">
            제목
          </label>
          <input
            id={titleId}
            value={title}
            maxLength={editing ? undefined : INQUIRY_TITLE_MAX}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="어떤 점이 궁금한지 한 줄로 적어 주세요"
            className="h-[52px] w-full rounded-hf-m border border-[#CCC3B2] bg-hf-card px-4 text-[16px] text-[#1E2621] outline-none placeholder:text-[#8B9088] focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor={contentId} className="mb-2.5 block text-[16px] font-bold text-[#1E2621]">
            내용
          </label>
          <textarea
            id={contentId}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            aria-describedby={counterId}
            rows={8}
            placeholder="언제, 어떤 화면에서, 어떤 일이 있었는지 적어 주시면 더 빨리 도와드릴 수 있어요."
            className="block min-h-[200px] w-full resize-y py-3.5 leading-[1.7] rounded-hf-m border border-[#CCC3B2] bg-hf-card px-4 text-[16px] text-[#1E2621] outline-none placeholder:text-[#8B9088] focus:border-primary"
          />
          <p
            id={counterId}
            className={cn(
              'mt-1.5 text-right text-[12px]',
              charLength(content) > contentLimit ? 'font-bold text-[#B3261E]' : 'text-[#666D64]',
            )}
          >
            {charLength(content)} / {contentLimit}
          </p>
        </div>

        <div className="space-y-4">
          <p className="flex items-start gap-1.5 break-keep text-[14px] leading-[1.6] text-[#5C645A]">
            <ConsultIcon name="lock" className="mt-[3px] h-4 w-4 shrink-0" />
            이 글은 커뮤니티에 올라가지 않아요. 나와 운영자만 볼 수 있어요. 민감한 건강정보는 꼭 필요한 만큼만 적어 주세요.
          </p>
          {validationError ? <ErrorMessage message={validationError} className="!rounded-hf-m" /> : null}
          {error ? <ErrorMessage message={error} className="!rounded-hf-m" /> : null}
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex min-h-[52px] w-full items-center justify-center rounded-hf-m bg-[#0B3B36] text-[16px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {isSubmitting ? '저장 중…' : editing ? '수정하기' : '문의 등록하기'}
          </button>
        </div>
      </form>
    </main>
  );
}
