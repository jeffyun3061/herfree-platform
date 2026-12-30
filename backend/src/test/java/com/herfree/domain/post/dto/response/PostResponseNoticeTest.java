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
    void oldAndNewPostsRequireAnExplicitCurrentChoice() {
        Post post = Post.builder().visibility(PostVisibility.PUBLIC).build();
        assertThat(post.hasGuestPreviewConsent()).isFalse();
        post.setGuestPreviewConsent("outdated");
        assertThat(post.hasGuestPreviewConsent()).isFalse();
        post.setGuestPreviewConsent(Post.PREVIEW_VERSION);
        assertThat(post.hasGuestPreviewConsent()).isTrue();
        post.setGuestPreviewConsent(null);
        assertThat(post.hasGuestPreviewConsent()).isFalse();
        post.setGuestPreviewConsent(Post.PREVIEW_VERSION);
        post.update("changed", "changed", false);
        assertThat(post.hasGuestPreviewConsent()).isFalse();
        post.setGuestPreviewConsent(Post.PREVIEW_VERSION);
        post.anonymize();
        assertThat(post.hasGuestPreviewConsent()).isFalse();
        post.setGuestPreviewConsent(Post.PREVIEW_VERSION);
        post.delete();
        assertThat(post.hasGuestPreviewConsent()).isFalse();
        Post restricted = Post.builder().visibility(PostVisibility.MEMBERS_ONLY).build();
        restricted.setGuestPreviewConsent(Post.PREVIEW_VERSION);
        assertThat(restricted.hasGuestPreviewConsent()).isFalse();
    }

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
        assertHidden(post);
        when(post.hasGuestPreviewConsent()).thenReturn(true);
        var result = PostResponse.of(post, "author", null, null, true, 0, true, "abcdef");
        assertThat(result.contentPreview()).isEqualTo("🌙".repeat(60) + "…");
        assertThat(result.staffReplyPreview()).isEqualTo("abc…");
        when(post.getContent()).thenReturn("  A\n\tB  " + "🌙".repeat(1000));
        var spaced = PostResponse.of(post, "author", null, null, true, 0, true, "a");
        assertThat(spaced.contentPreview()).isEqualTo("A B " + "🌙".repeat(56) + "…");
        assertThat(spaced.staffReplyPreview()).isEmpty();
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
