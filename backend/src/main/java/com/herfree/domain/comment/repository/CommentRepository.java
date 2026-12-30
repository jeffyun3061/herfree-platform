package com.herfree.domain.comment.repository;

import com.herfree.domain.comment.entity.Comment;
import com.herfree.domain.comment.entity.CommentStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    // 상태 전이는 같은 댓글 행을 잠근 뒤 현재 상태를 다시 확인해야 카운터가 한 번만 바뀐다.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select c from Comment c
            join fetch c.post p
            join fetch p.board
            join fetch c.user
            where c.id = :id
            """)
    Optional<Comment> findByIdForUpdate(@Param("id") Long id);

    // 특정 게시글의 활성 댓글을 등록순(오름차순)으로 조회한다
    // 댓글은 게시글과 달리 등록 순서대로 읽는 것이 자연스럽다
    @EntityGraph(attributePaths = {"user", "post", "parent"})
    Page<Comment> findByPostIdAndStatusOrderByCreatedAtAsc(Long postId, CommentStatus status, Pageable pageable);

    // 탈퇴 처리 시 작성 댓글 익명화 대상 조회
    List<Comment> findByUserIdAndStatusNot(Long userId, CommentStatus status);

    long countByStatus(CommentStatus status);

    long countByStatusAndCreatedAtAfter(CommentStatus status, Instant since);

    @Query("""
            SELECT c FROM Comment c
            JOIN FETCH c.post p
            JOIN FETCH p.board b
            JOIN FETCH c.user u
            WHERE c.status IN :statuses
            AND (:keyword IS NULL OR :keyword = '' OR LOWER(c.content) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY c.createdAt DESC
            """)
    Page<Comment> searchForAdmin(
            @Param("statuses") java.util.Collection<CommentStatus> statuses,
            @Param("keyword") String keyword,
            Pageable pageable);

    java.util.Optional<Comment> findByIdAndStatusIn(Long id, java.util.Collection<CommentStatus> statuses);

    @EntityGraph(attributePaths = {"user", "post"})
    List<Comment> findByIdInAndStatusIn(
            java.util.Collection<Long> ids, java.util.Collection<CommentStatus> statuses);

    @Query("""
            SELECT DISTINCT c.post.id FROM Comment c
            JOIN c.user u
            WHERE c.post.id IN :postIds
            AND c.status = :status
            AND u.role IN ('MODERATOR', 'ADMIN', 'SUPER_ADMIN')
            AND (c.post.board.boardType <> 'ANONYMOUS_QUESTION'
                OR (c.user.id <> c.post.user.id AND u.status = 'ACTIVE'))
            """)
    java.util.Set<Long> findPostIdsWithStaffReplies(
            @Param("postIds") java.util.Collection<Long> postIds,
            @Param("status") CommentStatus status);

    @Query("""
            SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM Comment c
            JOIN c.user u
            WHERE c.post.id = :postId
            AND c.status = :status
            AND u.role IN ('MODERATOR', 'ADMIN', 'SUPER_ADMIN')
            AND (c.post.board.boardType <> 'ANONYMOUS_QUESTION'
                OR (c.user.id <> c.post.user.id AND u.status = 'ACTIVE'))
            """)
    boolean existsStaffReplyOnPost(@Param("postId") Long postId, @Param("status") CommentStatus status);

    interface FirstStaffReply {
        Long getPostId();
        String getContent();
    }

    @Query("""
            SELECT c.post.id AS postId, c.content AS content FROM Comment c
            WHERE c.id IN (
                SELECT MIN(r.id) FROM Comment r JOIN r.user u
                WHERE r.post.id IN :ids AND r.status = :status AND r.parent IS NULL
                AND r.staffPreviewApprovedAt IS NOT NULL
                AND u.status = 'ACTIVE' AND u.role IN ('MODERATOR', 'ADMIN', 'SUPER_ADMIN')
                AND u.id <> r.post.user.id
                AND (r.post.board.boardType = 'ANONYMOUS_QUESTION' OR
                     (r.isAnonymous = false AND EXISTS (
                        SELECT p FROM UserProfile p WHERE p.user.id = u.id AND p.nickname = '헤르프리')))
                GROUP BY r.post.id
            )
            """)
    java.util.List<FirstStaffReply> firstStaffReplies(@Param("ids") java.util.Set<Long> ids,
                                                      @Param("status") CommentStatus status);
}
