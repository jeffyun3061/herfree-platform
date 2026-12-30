package com.herfree.domain.post.dto.response;

import com.herfree.domain.post.entity.Post;
import com.herfree.domain.user.entity.UserRole;
import com.herfree.global.util.AnonymousNicknamePolicy;
import com.herfree.global.util.PrivateBoardPolicy;
import com.herfree.global.util.AnonymousConcernPolicy;
import java.time.Instant;

// 게시글 목록 응답 DTO — 목록에서는 content를 제외해 페이로드 크기를 줄인다
public record PostResponse(
        Long id,
        Long boardId,
        String boardName,
        String boardType,
        String title,
        String contentPreview,
        String authorNickname,
        int viewCount,
        int commentCount,
        int reactionCount,
        Instant createdAt,
        boolean isMyPost,
        boolean readable,
        boolean staffReplied,
        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_EMPTY)
        String staffReplyPreview
) {
    public static PostResponse of(Post post, String authorNickname, Long currentUserId, UserRole viewerRole) {
        return of(post, authorNickname, currentUserId, viewerRole, false);
    }

    public static PostResponse of(
            Post post,
            String authorNickname,
            Long currentUserId,
            UserRole viewerRole,
            boolean staffReplied
    ) {
        return of(post, authorNickname, currentUserId, viewerRole, staffReplied, 0);
    }

    public static PostResponse of(
            Post post,
            String authorNickname,
            Long currentUserId,
            UserRole viewerRole,
            boolean staffReplied,
            int reactionCount
    ) {
        return of(post, authorNickname, currentUserId, viewerRole, staffReplied, reactionCount, false, null);
    }

    private static final java.util.Set<String> HOME_BOARDS = java.util.Set.of(
            "FREE", "EXPERIENCE", "RELATIONSHIP", "PHOBIA", "ANONYMOUS_QUESTION");

    public static boolean eligibleForGuestPreview(Post post) {
        return post.hasGuestPreviewConsent() && supportsGuestPreview(post);
    }

    public static boolean supportsGuestPreview(Post post) {
        var board = post.getBoard();
        return board.isActive() && board.getBoardType() != null && HOME_BOARDS.contains(board.getBoardType())
                && !PrivateBoardPolicy.isAdminMaskedBoard(board.getBoardType())
                && post.getStatus() == com.herfree.domain.post.entity.PostStatus.ACTIVE
                && post.getVisibility() == com.herfree.domain.post.entity.PostVisibility.PUBLIC;
    }

    private static String excerpt(String content) {
        if (content == null) return "";
        // Only a 61st code point is needed to decide whether to shorten a short post.
        StringBuilder plain = new StringBuilder(64);
        int length = 0;
        boolean gap = false;
        for (int i = 0; i < content.length();) {
            int cp = content.codePointAt(i);
            i += Character.charCount(cp);
            if (Character.isWhitespace(cp) || Character.isSpaceChar(cp)) {
                gap = length > 0;
                continue;
            }
            if (gap) {
                plain.append(' ');
                length++;
                gap = false;
            }
            plain.appendCodePoint(cp);
            if (++length > 60) break;
        }
        if (length < 2) return "";
        int limit = length > 60 ? 60 : length / 2;
        return plain.substring(0, plain.offsetByCodePoints(0, limit)).stripTrailing() + "…";
    }

    public static PostResponse of(Post post, String authorNickname, Long currentUserId, UserRole viewerRole,
                                  boolean staffReplied, int reactionCount, boolean homePreview, String reply) {
        boolean isMyPost = currentUserId != null && post.getUser().getId().equals(currentUserId);
        boolean readable = PrivateBoardPolicy.canViewerReadPost(post, currentUserId, viewerRole);
        boolean mask = PrivateBoardPolicy.shouldMaskInList(post, currentUserId, viewerRole);

        String displayNickname = mask
                ? "비공개"
                : AnonymousNicknamePolicy.displayNickname(post.isAnonymous()
                        || AnonymousConcernPolicy.isConcernBoard(post.getBoard().getBoardType()), isMyPost, authorNickname);
        String title = mask ? PrivateBoardPolicy.MASKED_TITLE : post.getTitle();
        String preview = mask || currentUserId == null ? "" : toPreview(post.getContent());

        boolean show = homePreview && currentUserId == null && !mask && eligibleForGuestPreview(post);
        if (show) preview = excerpt(post.getContent());
        return new PostResponse(
                post.getId(),
                post.getBoard().getId(),
                post.getBoard().getName(),
                post.getBoard().getBoardType(),
                title,
                preview,
                displayNickname,
                post.getViewCount(),
                post.getCommentCount(),
                reactionCount,
                post.getCreatedAt(),
                isMyPost,
                readable,
                staffReplied,
                show ? excerpt(reply) : null
        );
    }

    private static String toPreview(String content) {
        if (content == null || content.isBlank()) {
            return "";
        }
        String plain = content.replaceAll("\\s+", " ").trim();
        return plain.length() > 80 ? plain.substring(0, 80) + "…" : plain;
    }
}
