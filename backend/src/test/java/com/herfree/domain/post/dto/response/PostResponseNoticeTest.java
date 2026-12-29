package com.herfree.domain.post.dto.response;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.herfree.domain.board.entity.Board;
import com.herfree.domain.post.entity.Post;
import com.herfree.domain.post.entity.PostStatus;
import com.herfree.domain.post.entity.PostVisibility;
import com.herfree.domain.user.entity.UserRole;
import org.junit.jupiter.api.Test;

class PostResponseNoticeTest {
    @Test
    void guestExcerptsRequireOptInAndActivePublicCommunityPost() {
        Post post = mock(Post.class);
        Board board = mock(Board.class);
        when(post.getBoard()).thenReturn(board);
        when(board.isActive()).thenReturn(true);
        when(board.getBoardType()).thenReturn("FREE");
        when(post.getStatus()).thenReturn(PostStatus.ACTIVE);
        when(post.getVisibility()).thenReturn(PostVisibility.PUBLIC);
        when(post.getContent()).thenReturn("🌙".repeat(61));
        assertThat(PostResponse.of(post, "author", null, null).contentPreview()).isEmpty();
        var result = PostResponse.of(post, "author", null, null, true, 0, true, "abcdef");
        assertThat(result.contentPreview()).isEqualTo("🌙".repeat(60) + "…");
        assertThat(result.staffReplyPreview()).isEqualTo("abc…");
        when(post.getVisibility()).thenReturn(PostVisibility.MEMBERS_ONLY);
        assertHidden(post);
        when(post.getVisibility()).thenReturn(PostVisibility.PUBLIC);
        when(board.isActive()).thenReturn(false);
        assertHidden(post);
        when(board.isActive()).thenReturn(true);
        for (String type : java.util.List.of("SECRET_STORY", "PRIVATE_CONSULT", "INQUIRY", "NOTICE", "UNKNOWN")) {
            when(board.getBoardType()).thenReturn(type);
            assertHidden(post);
        }
    }

    private static void assertHidden(Post post) {
        var result = PostResponse.of(post, "author", null, null, true, 0, true, "staff reply");
        assertThat(result.contentPreview()).isEmpty();
        assertThat(result.staffReplyPreview()).isNull();
    }

    @Test
    void noticeListOmitsBodyForGuestAndKeepsItForMember() {
        Post post = mock(Post.class);
        Board board = mock(Board.class);
        when(post.getBoard()).thenReturn(board);
        when(board.getBoardType()).thenReturn("NOTICE");
        when(post.getTitle()).thenReturn("공지 제목");
        when(post.getContent()).thenReturn("공지 본문");
        assertThat(PostResponse.of(post, "운영자", null, null).contentPreview()).isEmpty();
        // A viewer ID makes PostResponse check ownership.
        var user = mock(com.herfree.domain.user.entity.User.class);
        when(post.getUser()).thenReturn(user);
        when(user.getId()).thenReturn(9L);
        assertThat(PostResponse.of(post, "운영자", 1L, UserRole.USER).contentPreview()).isEqualTo("공지 본문");
    }
}
