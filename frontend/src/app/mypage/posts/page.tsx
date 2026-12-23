import { MyPostCollectionPage } from '@/components/mypage/MyPostCollectionPage';

export default function MyWrittenPostsPage() {
  return (
    <MyPostCollectionPage
      collection="written"
      title="내가 쓴 글"
      subtitle="커뮤니티와 FAQ에 남긴 글을 한곳에서 확인해요"
      emptyTitle="작성한 글이 없습니다"
      emptyDescription="커뮤니티에서 첫 이야기를 남겨 보세요"
      pathname="/mypage/posts"
    />
  );
}
