package com.herfree.domain.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.herfree.global.security.JwtTokenProvider;
import java.sql.Timestamp;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "community.guest-home-preview=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AnonymousConcernIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;
    @Autowired JwtTokenProvider jwt;

    @BeforeEach void fixtures() {
        var now = Timestamp.from(Instant.now());
        for (int i = 1; i <= 4; i++) {
            db.update("INSERT INTO users (id,email,password,role,status,credential_version,created_at,updated_at) VALUES (?,?,?,?,'ACTIVE',0,?,?)",
                    93000+i, "concern-"+i+"@example.invalid", "test-encoded", i==1||i==4?"USER":i==2?"ADMIN":"DOCTOR", now,now);
            db.update("INSERT INTO user_profiles (user_id,nickname,is_public,created_at,updated_at) VALUES (?, ?, true, ?, ?)",
                    93000+i, "private-real-nickname-"+i, now,now);
        }
        String[] types={"ANONYMOUS_QUESTION","FREE","INQUIRY","PRIVATE_CONSULT","SECRET_STORY"};
        for(int i=0;i<types.length;i++) db.update("INSERT INTO boards(id,name,description,board_type,sort_order,is_active,created_at,updated_at) VALUES (?,?,'',?,0,true,?,?)", 94001+i,types[i],types[i],now,now);
        for(int i=1;i<=7;i++) db.update("INSERT INTO posts(id,board_id,user_id,title,content,view_count,comment_count,status,visibility,is_anonymous,sort_order,is_pinned,created_at,updated_at) VALUES (?,?,93001,?,?,0,0,?,?,false,0,false,?,?)",
                95000+i, i==1?94001:i>=3&&i<=5?94000+i:94002, "title-"+i,"body-"+i, i==7?"HIDDEN":"ACTIVE", i==6?"MEMBERS_ONLY":"PUBLIC",now,now);
    }

    String token(int id,String role) { return "Bearer "+jwt.createAccessToken(String.valueOf(id),role,0); }

    @Test void previewRequiresTheAuthorAndStopsOnWithdrawal() throws Exception {
        String home = "/api/posts?boardId=94001&homePreview=true";
        String choice = "{\"title\":\"test\",\"content\":\"abcdefgh\",\"guestPreviewVersion\":\"home-preview-v1\"}";
        mvc.perform(get(home)).andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].contentPreview").value(""));
        mvc.perform(patch("/api/posts/95001").header("Authorization",token(93004,"USER"))
                .contentType(MediaType.APPLICATION_JSON).content(choice)).andExpect(status().isForbidden());
        mvc.perform(patch("/api/posts/95001").header("Authorization",token(93001,"USER"))
                .contentType(MediaType.APPLICATION_JSON).content(choice))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.guestPreviewConsented").value(true));
        mvc.perform(get(home)).andExpect(jsonPath("$.data.content[0].contentPreview").value("abcd…"));
        mvc.perform(get("/api/posts?boardId=94001")).andExpect(jsonPath("$.data.content[0].contentPreview").value(""));
        mvc.perform(patch("/api/posts/95001").header("Authorization",token(93001,"USER"))
                .contentType(MediaType.APPLICATION_JSON).content(choice.replace("home-preview-v1","")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.guestPreviewConsented").value(false));
        mvc.perform(get(home)).andExpect(jsonPath("$.data.content[0].contentPreview").value(""));
    }

    @Test void publicPreviewHasNoIdentityAndDoesNotIncreaseViews() throws Exception {
        mvc.perform(get("/api/posts/95002/share-preview"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store"))
                .andExpect(jsonPath("$.data.title").value("title-2"))
                .andExpect(jsonPath("$.data.description").value("로그인 후 게시글을 확인해 주세요."))
                .andExpect(jsonPath("$.data.authorNickname").doesNotExist())
                .andExpect(jsonPath("$.data.authorIpMasked").doesNotExist());
        assertThat(db.queryForObject("SELECT view_count FROM posts WHERE id=95002",Integer.class)).isZero();
    }

    @Test void legacyPostIpIsAbsentFromListAndDetailResponses() throws Exception {
        db.update("UPDATE posts SET author_ip_masked='172.20.*' WHERE id=95002");
        mvc.perform(get("/api/posts").param("boardId", "94002").param("period", "all"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].authorIpMasked").doesNotExist());
        mvc.perform(get("/api/posts/95002").header("Authorization",token(93004,"USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.authorIpMasked").doesNotExist());
    }

    @Test void communityPreviewsExposeOnlyTitlesAndGuestBodyAccessIsBlocked() throws Exception {
        for (long id : new long[] {95001, 95002, 95006}) {
            mvc.perform(get("/api/posts/" + id + "/share-preview"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.title").value("title-" + (id - 95000)))
                    .andExpect(jsonPath("$.data.description").value("로그인 후 게시글을 확인해 주세요."));
            mvc.perform(get("/api/posts/" + id)).andExpect(status().isNotFound());
            mvc.perform(get("/api/posts/" + id + "/comments")).andExpect(status().isNotFound());
            mvc.perform(get("/api/posts/" + id).header("Authorization", token(93004, "USER")))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.content").value("body-" + (id - 95000)));
        }
        mvc.perform(get("/api/posts").param("boardId", "94002").param("period", "all"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].contentPreview").value(""));
    }

    @Test void privateHiddenAndDeletedPreviewsStayUnavailableToEveryone() throws Exception {
        for(long id : new long[] {95003,95004,95005,95007}) {
            mvc.perform(get("/api/posts/"+id+"/share-preview")).andExpect(status().isNotFound());
            mvc.perform(get("/api/posts/"+id+"/share-preview").header("Authorization",token(93002,"ADMIN"))).andExpect(status().isNotFound());
        }
        mvc.perform(get("/api/posts/999999/share-preview")).andExpect(status().isNotFound());
    }

    @Test void concernCreationRequiresPublicAcknowledgementAndCannotExposeNickname() throws Exception {
        String request="{\"boardId\":94001,\"title\":\"new concern\",\"content\":\"shared experience\",\"isAnonymous\":false,\"visibility\":\"PUBLIC\",\"publicDisclosureAccepted\":%s}";
        mvc.perform(post("/api/posts").header("Authorization",token(93001,"USER")).contentType(MediaType.APPLICATION_JSON).content(request.formatted(false))).andExpect(status().isBadRequest());
        mvc.perform(post("/api/posts").header("Authorization",token(93001,"USER")).contentType(MediaType.APPLICATION_JSON).content(request.formatted(true)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.isAnonymous").value(true))
                .andExpect(jsonPath("$.data.authorNickname").value("익명(나)"))
                .andExpect(jsonPath("$.data.authorIpMasked").doesNotExist());
        assertThat(db.queryForObject("SELECT guest_preview_version FROM posts WHERE title='new concern'",String.class)).isNull();
        mvc.perform(post("/api/posts").header("Authorization",token(93001,"USER")).contentType(MediaType.APPLICATION_JSON)
                .content(request.formatted(true).replace("new concern","new consent").replace("}",",\"guestPreviewVersion\":\"home-preview-v1\"}")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.guestPreviewConsented").value(true));
        assertThat(db.queryForObject("SELECT is_anonymous FROM posts WHERE title='new concern'",Boolean.class)).isTrue();
    }

    @Test void questionAnonymitySurvivesGuestReadEditWhileAnAnswerCanShowItsNickname() throws Exception {
        mvc.perform(get("/api/posts/95001").header("Authorization",token(93004,"USER"))).andExpect(status().isOk()).andExpect(jsonPath("$.data.authorNickname").value("익명"));
        mvc.perform(patch("/api/posts/95001").header("Authorization",token(93001,"USER")).contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"edited\",\"content\":\"edited content\",\"isAnonymous\":false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.isAnonymous").value(true));
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93004,"USER")).contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"experience\",\"isAnonymous\":false}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.isAnonymous").value(false))
                .andExpect(jsonPath("$.data.authorNickname").value("private-real-nickname-4"))
                .andExpect(jsonPath("$.data.operatorReply").value(false));
        mvc.perform(get("/api/posts/95001/comments").header("Authorization",token(93004,"USER"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].authorNickname").value("private-real-nickname-4"));
    }

    @Test void aMemberCanAnswerAnonymouslyWithoutExposingTheirNicknameToGuests() throws Exception {
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93004,"USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"anonymous answer\",\"isAnonymous\":true}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.isAnonymous").value(true))
                .andExpect(jsonPath("$.data.authorNickname").value("익명(나)"));
        mvc.perform(get("/api/posts/95001/comments").header("Authorization",token(93001,"USER"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].authorNickname").value("익명"));
    }

    @Test void questionAuthorStaysAnonymousInNestedRepliesWhileOtherMembersChooseTheirIdentity() throws Exception {
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93004,"USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"named answer\",\"isAnonymous\":false}"))
                .andExpect(status().isCreated());
        Long parentId = db.queryForObject("SELECT id FROM comments WHERE content='named answer'", Long.class);
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93001,"USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"author follow-up\",\"isAnonymous\":false,\"parentId\":"+parentId+"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.isAnonymous").value(true))
                .andExpect(jsonPath("$.data.authorNickname").value("익명(나)"));
        Long followUpId = db.queryForObject("SELECT id FROM comments WHERE content='author follow-up'", Long.class);
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93004,"USER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"named follow-up\",\"isAnonymous\":false,\"parentId\":"+followUpId+"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.isAnonymous").value(false))
                .andExpect(jsonPath("$.data.authorNickname").value("private-real-nickname-4"));
        mvc.perform(get("/api/posts/95001/comments").header("Authorization",token(93004,"USER"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].authorNickname").value("private-real-nickname-4"))
                .andExpect(jsonPath("$.data.content[1].authorNickname").value("익명"))
                .andExpect(jsonPath("$.data.content[1].parentId").value(parentId))
                .andExpect(jsonPath("$.data.content[2].authorNickname").value("private-real-nickname-4"))
                .andExpect(jsonPath("$.data.content[2].parentId").value(followUpId));
    }

    @Test void onlyVerifiedOtherOperatorsResolveTheQueueAndPublicBadge() throws Exception {
        String body="{\"content\":\"reply\",\"isAnonymous\":false}";
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93003,"DOCTOR")).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.operatorReply").value(false));
        mvc.perform(get("/api/admin/concerns").header("Authorization",token(93002,"ADMIN"))).andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1));
        mvc.perform(get("/api/admin/concerns").header("Authorization",token(93001,"USER"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93002,"ADMIN")).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.operatorReply").value(true))
                .andExpect(jsonPath("$.data.authorNickname").value("private-real-nickname-2"));
        mvc.perform(get("/api/admin/concerns").header("Authorization",token(93002,"ADMIN"))).andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(0));
        mvc.perform(get("/api/posts/95001").header("Authorization",token(93004,"USER"))).andExpect(status().isOk()).andExpect(jsonPath("$.data.staffReplied").value(true));
        db.update("UPDATE comments SET status='HIDDEN' WHERE post_id=95001 AND user_id=93002");
        mvc.perform(get("/api/admin/concerns").header("Authorization",token(93002,"ADMIN"))).andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1));
    }

    @Test void anOperatorCanKeepTheirNicknameHiddenWhileAnswering() throws Exception {
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93002,"ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"private operator reply\",\"isAnonymous\":true}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.isAnonymous").value(true))
                .andExpect(jsonPath("$.data.authorNickname").value("익명(나)"))
                .andExpect(jsonPath("$.data.operatorReply").value(true));
        mvc.perform(get("/api/posts/95001/comments").header("Authorization",token(93004,"USER"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].authorNickname").value("익명"))
                .andExpect(jsonPath("$.data.content[0].operatorReply").value(true));
    }

    @Test void anOperatorsOwnReplyAndAnInactiveOperatorDoNotResolveTheQueue() throws Exception {
        db.update("UPDATE posts SET user_id=93002 WHERE id=95001");
        mvc.perform(post("/api/posts/95001/comments").header("Authorization",token(93002,"ADMIN"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"content\":\"own reply\",\"isAnonymous\":false}"))
                .andExpect(status().isCreated());
        mvc.perform(get("/api/admin/concerns").header("Authorization",token(93002,"ADMIN")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(1));
        db.update("UPDATE posts SET user_id=93001 WHERE id=95001");
        db.update("UPDATE users SET status='SUSPENDED' WHERE id=93002");
        mvc.perform(get("/api/posts/95001").header("Authorization",token(93004,"USER")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.staffReplied").value(false));
        mvc.perform(get("/api/posts/95001/comments").header("Authorization",token(93004,"USER")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.content[0].operatorReply").value(false))
                .andExpect(jsonPath("$.data.content[0].authorNickname").value("익명"));
    }

    @Test void inquiryAndConsultationMutationResponsesRemainReadableOnlyToTheirOwner() throws Exception {
        for (long boardId : java.util.List.of(94003L, 94004L)) {
            var created = mvc.perform(post("/api/posts").header("Authorization", token(93001, "USER"))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"boardId\":" + boardId + ",\"title\":\"private request\",\"content\":\"private body\"}"))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.data.title").value("private request"))
                    .andExpect(jsonPath("$.data.content").value("private body"))
                    .andExpect(jsonPath("$.data.readable").value(true))
                    .andExpect(jsonPath("$.data.shareable").value(false))
                    .andReturn();
            long id = ((Number) com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.data.id")).longValue();
            mvc.perform(patch("/api/posts/" + id).header("Authorization", token(93001, "USER"))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"title\":\"updated private request\",\"content\":\"updated private body\",\"isAnonymous\":false}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.title").value("updated private request"))
                    .andExpect(jsonPath("$.data.content").value("updated private body"))
                    .andExpect(jsonPath("$.data.readable").value(true))
                    .andExpect(jsonPath("$.data.shareable").value(false));
            mvc.perform(get("/api/posts/" + id)).andExpect(status().isNotFound());
            mvc.perform(get("/api/posts/" + id).header("Authorization", token(93004, "USER")))
                    .andExpect(status().isNotFound());
            mvc.perform(get("/api/posts/" + id + "/share-preview")).andExpect(status().isNotFound());
        }
    }

    @Test void legacyConcernAuthorCommentsStayAnonymousEvenWithoutTheStoredFlag() throws Exception {
        var now = Timestamp.from(Instant.now());
        db.update("INSERT INTO comments(id,post_id,user_id,content,status,is_anonymous,created_at,updated_at) VALUES (96001,95001,93001,'legacy author reply','ACTIVE',false,?,?)", now, now);
        mvc.perform(get("/api/posts/95001/comments").header("Authorization",token(93004,"USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].isAnonymous").value(true))
                .andExpect(jsonPath("$.data.content[0].authorNickname").value("익명"));
        mvc.perform(get("/api/posts/95001/comments").header("Authorization", token(93001, "USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].isMyComment").value(true))
                .andExpect(jsonPath("$.data.content[0].authorNickname").value("익명(나)"));
    }

    @Test void concernReportsDoNotReconnectAnonymousContentToMemberIdentity() throws Exception {
        var now = Timestamp.from(Instant.now());
        db.update("INSERT INTO comments(id,post_id,user_id,content,status,is_anonymous,created_at,updated_at) VALUES (96001,95001,93001,'reported author reply','ACTIVE',false,?,?)", now, now);
        for (String target : java.util.List.of("\"targetType\":\"POST\",\"targetId\":95001", "\"targetType\":\"COMMENT\",\"targetId\":96001")) {
            mvc.perform(post("/api/reports").header("Authorization", token(93004, "USER"))
                            .contentType(MediaType.APPLICATION_JSON).content("{" + target + ",\"reason\":\"SPAM\"}"))
                    .andExpect(status().isCreated());
        }
        String body = mvc.perform(get("/api/admin/reports/targets").header("Authorization", token(93002, "ADMIN")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(2))
                .andReturn().getResponse().getContentAsString();
        for (var target : new com.fasterxml.jackson.databind.ObjectMapper().readTree(body).path("data")) {
            assertThat(target.path("authorNickname").asText()).isEqualTo("익명");
            assertThat(target.path("authorId").isNull()).isTrue();
            assertThat(target.path("targetId").asLong()).isIn(95001L, 96001L);
        }
        assertThat(body).doesNotContain("private-real-nickname-1");
        // Content moderation uses the target ID and must still work without exposing the member ID.
        mvc.perform(patch("/api/admin/reports/targets/POST/95001/decision")
                        .header("Authorization", token(93002, "ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACCEPTED\",\"processNote\":\"spam confirmed\",\"moderationAction\":\"HIDE\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].status").value("ACCEPTED"));
        mvc.perform(get("/api/posts/95001")).andExpect(status().isNotFound());
    }

    @Test void secretStoryMasksRichContentForOtherMembers() throws Exception {
        db.update("UPDATE posts SET rich_content=? WHERE id=95005",
                "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"private-rich-body\"}]}]}");
        mvc.perform(get("/api/posts/95005").header("Authorization",token(93004,"USER"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.readable").value(false))
                .andExpect(jsonPath("$.data.shareable").value(false))
                .andExpect(jsonPath("$.data.richContent").isEmpty())
                .andExpect(jsonPath("$.data.imageUrl").isEmpty())
                .andExpect(jsonPath("$.data.title").value("******"));
        mvc.perform(get("/api/posts/95005/comments").header("Authorization",token(93004,"USER"))).andExpect(status().isForbidden());
    }
}
