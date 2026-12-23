/** 공개 영상 목록에 노출할 최대 개수 (최신순) */
export const VIDEO_PUBLIC_LIST_SIZE = 6;

// 영상 응답 (VideoResponse)
export type Video = {
  id: number;
  title: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  thumbnailUrl: string | null;
  description: string | null;
  relatedBoardId: number | null;
  isVisible: boolean;
  sortOrder: number;
  isFeatured: boolean;
  createdAt: string;
  /** 서버에 아직 없는 칸(개발자 요청 중). 생기면 주제 버튼·라벨이 켜진다. 값은 normalizeVideoTopic으로만 읽는다. */
  topic?: unknown;
  /** 서버에 아직 없는 칸(개발자 요청 중). "처음이라면 이 영상" 고정. */
  isPinned?: unknown;
};

// 썸네일이 비어 있으면 유튜브 기본 썸네일 URL을 만들어 빈 이미지를 방지한다
export function getVideoThumbnail(video: Video): string {
  if (video.thumbnailUrl) return video.thumbnailUrl;
  return `https://img.youtube.com/vi/${video.youtubeVideoId}/hqdefault.jpg`;
}

export const VIDEO_THUMB_GRADIENTS = [
  'bg-[#04342C]',
  'bg-[#0B3B36]',
  'bg-[#1D9E75]',
  'bg-[#3C443E]',
  'bg-[#0F6E56]',
  'bg-[#093430]',
] as const;

export function getVideoThumbGradient(videoId: number): string {
  return VIDEO_THUMB_GRADIENTS[videoId % VIDEO_THUMB_GRADIENTS.length];
}
