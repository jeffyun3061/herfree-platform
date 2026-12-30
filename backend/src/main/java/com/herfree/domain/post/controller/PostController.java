package com.herfree.domain.post.controller;

import com.herfree.domain.post.dto.request.PostCreateRequest;
import com.herfree.domain.post.dto.request.PostImageUploadUrlRequest;
import com.herfree.domain.post.dto.request.PostUpdateRequest;
import com.herfree.domain.post.dto.response.PostDetailResponse;
import com.herfree.domain.post.dto.response.PostImageUploadResponse;
import com.herfree.domain.post.dto.response.PostImageUploadUrlResponse;
import com.herfree.domain.post.dto.response.PostResponse;
import com.herfree.domain.post.dto.response.PostSharePreviewResponse;
import com.herfree.domain.post.service.PostSharePreviewService;
import com.herfree.domain.post.dto.response.PostBookmarkStatusResponse;
import com.herfree.domain.post.service.PostBookmarkService;
import com.herfree.domain.post.service.PostImageServingService;
import com.herfree.domain.post.service.PostService;
import com.herfree.global.exception.BusinessException;
import com.herfree.global.exception.ErrorCode;
import com.herfree.global.response.ApiResponse;
import com.herfree.global.storage.PostImageStorageService;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.util.StringUtils;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;
    private final PostSharePreviewService postSharePreviewService;
    private final PostBookmarkService postBookmarkService;
    private final PostImageStorageService postImageStorageService;
    private final PostImageServingService postImageServingService;

    // boardId를 쿼리 파라미터로 받는 이유:
    // 특정 게시판 필터링은 리소스 계층 구조가 아닌 조회 조건이므로 쿼리스트링이 적합하다
    @GetMapping
    public ResponseEntity<ApiResponse<Page<PostResponse>>> getPosts(
            @RequestParam(required = false) Long boardId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false, defaultValue = "week") String period,
            @RequestParam(defaultValue = "false") boolean homePreview,
            @AuthenticationPrincipal Long userId,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        if (homePreview && userId == null) {
            return ResponseEntity.ok().header("X-Robots-Tag", "noindex, nofollow, nosnippet")
                    .cacheControl(org.springframework.http.CacheControl.noStore())
                    .body(ApiResponse.success(postService.getGuestHomePosts(boardId, keyword, pageable, period)));
        }
        return ResponseEntity.ok(ApiResponse.success(
                postService.getPosts(boardId, keyword, pageable, userId, period)));
    }

    @GetMapping("/guest-preview-policy")
    public ResponseEntity<ApiResponse<String>> guestPreviewPolicy() {
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore())
                .body(ApiResponse.success(postService.guestPreviewPolicy()));
    }

    @GetMapping("/bookmarks")
    public ResponseEntity<ApiResponse<Page<PostResponse>>> getBookmarks(
            @AuthenticationPrincipal Long userId,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                postBookmarkService.getBookmarkedPosts(userId, pageable)));
    }

    @GetMapping("/{postId}/bookmark")
    public ResponseEntity<ApiResponse<PostBookmarkStatusResponse>> getBookmarkStatus(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long postId
    ) {
        return ResponseEntity.ok(ApiResponse.success(postBookmarkService.getStatus(userId, postId)));
    }

    @PutMapping("/{postId}/bookmark")
    public ResponseEntity<ApiResponse<PostBookmarkStatusResponse>> bookmark(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long postId
    ) {
        return ResponseEntity.ok(ApiResponse.success(postBookmarkService.bookmark(userId, postId)));
    }

    @DeleteMapping("/{postId}/bookmark")
    public ResponseEntity<ApiResponse<PostBookmarkStatusResponse>> removeBookmark(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long postId
    ) {
        return ResponseEntity.ok(ApiResponse.success(postBookmarkService.remove(userId, postId)));
    }

    @PostMapping(value = "/images/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<PostImageUploadResponse>> uploadImage(
            @AuthenticationPrincipal Long userId,
            @RequestParam("file") MultipartFile file
    ) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        String contentType = postImageStorageService.resolveContentType(
                file.getContentType(), file.getOriginalFilename());
        String imageUrl = postImageStorageService.uploadImage(userId, file.getBytes(), contentType);
        return ResponseEntity.ok(ApiResponse.success(new PostImageUploadResponse(imageUrl)));
    }

    @GetMapping("/images/object/**")
    public ResponseEntity<byte[]> serveImage(
            @AuthenticationPrincipal Long userId,
            HttpServletRequest request
    ) {
        PostImageServingService.ServedPostImage image = postImageServingService.serve(request.getRequestURI(), userId);
        CacheControl cacheControl = image.privateScope()
                ? CacheControl.noStore().cachePrivate()
                : CacheControl.maxAge(Duration.ofDays(1)).cachePublic();
        return ResponseEntity.ok()
                .cacheControl(cacheControl)
                .header("Content-Type", image.contentType())
                .body(image.bytes());
    }

    @PostMapping("/images/upload-url")
    public ResponseEntity<ApiResponse<PostImageUploadUrlResponse>> createImageUploadUrl(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody PostImageUploadUrlRequest request
    ) {
        PostImageUploadUrlResponse response = postImageStorageService.createUploadUrl(
                userId, request.contentType(), request.contentLength());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PostDetailResponse>> createPost(
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody PostCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        PostDetailResponse response = postService.createPost(userId, request, httpRequest);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(response));
    }

    // 비로그인 사용자의 본문 접근 여부는 게시판 종류에 따라 서비스에서 확인한다.
    @GetMapping("/{postId}")
    public ResponseEntity<ApiResponse<PostDetailResponse>> getPost(
            @PathVariable Long postId,
            @AuthenticationPrincipal Long userId
    ) {
        return ResponseEntity.ok(ApiResponse.success(postService.getPost(postId, userId)));
    }

    @GetMapping("/{postId}/share-preview")
    public ResponseEntity<ApiResponse<PostSharePreviewResponse>> getSharePreview(@PathVariable Long postId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(ApiResponse.success(postSharePreviewService.getPreview(postId)));
    }

    @PatchMapping("/{postId}")
    public ResponseEntity<ApiResponse<PostDetailResponse>> updatePost(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long postId,
            @Valid @RequestBody PostUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(postService.updatePost(userId, postId, request)));
    }

    // 204 No Content — soft delete이므로 응답 바디가 없다
    @DeleteMapping("/{postId}")
    public ResponseEntity<Void> deletePost(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long postId
    ) {
        postService.deletePost(userId, postId);
        return ResponseEntity.noContent().build();
    }
}
