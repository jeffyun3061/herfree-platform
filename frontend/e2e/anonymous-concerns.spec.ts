import { expect, test, type Page } from '@playwright/test';

const boards=[{id:1,name:'공지',boardType:'NOTICE'},{id:2,name:'자유게시판',boardType:'FREE'},{id:23,name:'익명 고민',boardType:'ANONYMOUS_QUESTION'}];
const detail={id:11,boardId:23,boardName:'익명 고민',title:'같은 고민을 나눠요',content:'혼자 고민했던 이야기를 나눕니다.\n경험을 듣고 싶어요.',authorNickname:'익명',viewCount:1,visibility:'PUBLIC',isAnonymous:true,isMyPost:false,readable:true,imageUrl:null,staffReplied:true,createdAt:'2026-10-14T01:00:00Z',updatedAt:'2026-10-14T01:00:00Z'};
const post={...detail,boardType:'ANONYMOUS_QUESTION',contentPreview:'혼자 고민했던 이야기를 나눕니다.',commentCount:2,reactionCount:0};
const paged=(content:unknown[])=>({content,totalElements:content.length,totalPages:content.length?1:0,number:0,size:20,first:true,last:true});

async function fixtures(page:Page,role?:'USER'|'ADMIN') {
  let submitted:Record<string,unknown>|null=null;
  let currentDetail={...detail};
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(text:string)=>{(window as unknown as {sharedText:string}).sharedText=text;}}});
  });
  await page.route('**/api/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/api/users/me'&&!role){await route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({success:false,message:'인증이 필요합니다.'})});return;}
    if(!role&&(path==='/api/posts/11'||path==='/api/posts/11/comments')){await route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({success:false,message:'글을 찾을 수 없습니다.'})});return;}
    let data:unknown={};
    if(path==='/api/users/me')data={id:1,nickname:'실제 닉네임',email:'fixture@example.invalid',role,status:'ACTIVE'};
    else if(path==='/api/auth/admin-mfa/status')data={enrolled:true,verified:true,expiresIn:900};
    else if(path==='/api/boards')data=boards;
    else if(path==='/api/posts'&&route.request().method()==='POST'){
      submitted=route.request().postDataJSON();
      currentDetail={...detail,title:String(submitted?.title),content:String(submitted?.content),isMyPost:true};
      data=currentDetail;
    }
    else if(path==='/api/posts')data=paged([{...post,contentPreview:role?post.contentPreview:''}]);
    else if(path==='/api/posts/11')data=currentDetail;
    else if(path==='/api/posts/11/comments')data=paged([{id:1,postId:11,authorNickname:'익명',content:'저도 비슷한 고민을 했어요.',isAnonymous:true,isMyComment:false,parentId:null,operatorReply:false,createdAt:detail.createdAt},{id:2,postId:11,authorNickname:'운영팀',content:'함께 경험을 나눠 주세요.',isAnonymous:true,isMyComment:false,parentId:null,operatorReply:true,createdAt:detail.createdAt}]);
    else if(path==='/api/admin/concerns')data=paged([post]);
    else if(path==='/api/admin/stats/overview')data={topEvents7d:[],pendingReports:0,journalRecords7d:0};
    else if(path==='/api/journal/public/home-stats')data={activeMemberCount:0,postsToday:1};
    else if(path==='/api/reactions/summary')data={totalCount:0,reactions:[]};
    await route.fulfill({status:path==='/api/posts'&&route.request().method()==='POST'?201:200,contentType:'application/json',body:JSON.stringify({success:true,data})});
  });
  return ()=>submitted;
}

test('guest sees a title and login guidance without the concern body',async({page})=>{
  await fixtures(page);
  await page.goto('/community/23');
  await expect(page.getByRole('button',{name:'익명 고민',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.community-feed-row__title')).toHaveText('같은 고민을 나눠요');
  await expect(page.getByText('혼자 고민했던 이야기를 나눕니다.',{exact:false})).toHaveCount(0);
  await expect(page.locator('.community-feed-list a').first()).toHaveAttribute('href','/login?from=%2Fcommunity%2Fposts%2F11');
  await page.goto('/community/posts/11');
  await expect(page.getByRole('link',{name:'로그인하고 보기'})).toBeVisible();
  await expect(page.getByText('혼자 고민했던 이야기를 나눕니다.',{exact:false})).toHaveCount(0);
});

test('signed-in members see operator replies and share only the link',async({page})=>{
  await fixtures(page,'USER');
  await page.goto('/community/posts/11');
  await expect(page.getByText('혼자 고민했던 이야기를 나눕니다.',{exact:false})).toBeVisible();
  await expect(page.getByText('운영자 답변',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'게시글 공유'}).click();
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {sharedText:string}).sharedText)).toBe(`${new URL(page.url()).origin}/community/posts/11`);
});

test('writing preview keeps exact line breaks and wrapping on the published post',async({page})=>{
  await fixtures(page,'USER');
  await page.goto('/community/write?boardId=23');
  const content='긴 고민을 아이폰에서 읽을 때도 입력한 줄과 문단이 그대로 보이길 바랍니다. '.repeat(3)+'\n\n\n마지막 문단도 그대로 보여야 합니다.';
  await page.locator('#title').fill('모바일 글 보기');
  await page.locator('#content').fill(content);
  const metrics=async(selector:string)=>page.locator(selector).evaluate(element=>{
    const style=getComputedStyle(element);
    const width=element.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    return {width,fontFamily:style.fontFamily,fontSize:style.fontSize,lineHeight:style.lineHeight,letterSpacing:style.letterSpacing};
  });
  const editorMetrics=await metrics('#content');
  expect(editorMetrics.fontSize).toBe('17px');
  await page.getByRole('button',{name:'미리보기'}).click();
  const preview=page.locator('section[aria-label="게시글 본문 미리보기"] .hf-community-body');
  await expect(preview).toHaveText(content);
  expect(await metrics('section[aria-label="게시글 본문 미리보기"] .hf-community-body')).toEqual(editorMetrics);
  await page.getByLabel('제목 공개와 미리보기 변경 안내를 확인했습니다.').check();
  await page.locator('button[type=submit]').last().click();
  await page.getByRole('button',{name:'글 등록',exact:true}).click();
  await expect(page).toHaveURL(/\/community\/posts\/11$/);
  const published=page.locator('.hf-readable-content--community');
  await expect(published).toHaveText(content);
  expect(await metrics('.hf-readable-content--community')).toEqual(editorMetrics);
  await expect(page.getByRole('button',{name:'게시글 공유'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('narrow phones can read the thread without horizontal scrolling',async({page})=>{
  await fixtures(page);
  await page.setViewportSize({width:320,height:568});
  await page.goto('/community/23');
  await expect(page.getByRole('button',{name:'익명 고민',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/같은 고민을 나눠요/})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.goto('/community/posts/11');
  await expect(page.getByRole('link',{name:'로그인하고 보기'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

for (const width of [320, 390, 768, 1280]) {
  test(`community tabs and rows stay compact at ${width}px`,async({page})=>{
    await fixtures(page);
    await page.setViewportSize({width,height:800});
    await page.goto('/community/23');
    const tab=page.getByRole('button',{name:'익명 고민',exact:true});
    await expect(tab).toBeVisible();
    expect(await tab.evaluate(element=>element.scrollHeight<=element.clientHeight)).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    const row=page.locator('.community-feed-row').first();
    const title=row.locator('.community-feed-row__title');
    await expect(title).toBeVisible();
    // 한 게시판만 볼 때는 줄마다 같은 게시판 이름을 되풀이하지 않는다.
    await expect(row.locator('.community-feed-tag')).toHaveCount(0);
    if(process.env.UI_CAPTURE) await page.screenshot({path:`test-results/community-${width}.png`,fullPage:true});
    await expect(tab).toHaveAttribute('aria-pressed','true');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  });
}

test('mixed-board mobile feed remains readable with several posts',async({page})=>{
  await fixtures(page,'USER');
  const titles=['개인일지 이용 안내','커뮤니티 이용수칙 함께 지켜주세요','헤르프리 홈페이지를 시작합니다','국내 라이신 영양제 3종 비교표','고지 성공했습니다','고지 두려움','가입인사','첫글은 제가 올려볼게요'];
  await page.route('**/api/posts?**',async route=>{
    const content=titles.map((title,index)=>({...post,id:index+20,title,boardType:index<3?'NOTICE':index===3?'EXPERIENCE':'FREE',boardName:index<3?'공지':index===3?'정보공유':'자유게시판',authorNickname:index<4?'헤르프리':'익명'}));
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:paged(content)})});
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('/community');
  // 공지 3개는 위쪽 공지 줄로 올라가고 목록에는 나머지만 남는다.
  await expect(page.locator('.community-feed-row__title')).toHaveCount(titles.length-3);
  // 여러 게시판이 섞인 전체 목록에서는 게시판 이름이 제목 바로 위에 같은 시작선으로 놓인다.
  const firstRow=page.locator('.community-feed-row').first();
  const tagBox=await firstRow.locator('.community-feed-tag').boundingBox();
  const titleBox=await firstRow.locator('.community-feed-row__title').boundingBox();
  expect(tagBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(Math.abs(tagBox!.x-titleBox!.x)).toBeLessThan(1);
  expect(titleBox!.y-(tagBox!.y+tagBox!.height)).toBeGreaterThanOrEqual(0);
  expect(titleBox!.y-(tagBox!.y+tagBox!.height)).toBeLessThan(12);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  const lastRow=await page.locator('.community-feed-row').last().boundingBox();
  const bottomMenu=await page.getByRole('navigation',{name:'하단 메뉴'}).boundingBox();
  expect(lastRow).not.toBeNull();
  expect(bottomMenu).not.toBeNull();
  expect(lastRow!.y+lastRow!.height).toBeLessThanOrEqual(bottomMenu!.y);
  if(process.env.UI_CAPTURE) await page.screenshot({path:'test-results/community-feed-390.png',fullPage:true});
});

test('empty anonymous concerns keep the next step close to the guidance',async({page})=>{
  await fixtures(page);
  await page.route('**/api/posts?**',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:paged([])})}));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/community/23');
  const emptyTitle=page.getByText('아직 등록된 고민이 없어요');
  await expect(emptyTitle).toBeVisible();
  const write=page.getByRole('link',{name:'고민 남기기'});
  await expect(write).toHaveCount(1);
  const writeBox=await write.boundingBox();
  const titleBox=await emptyTitle.boundingBox();
  expect(writeBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(titleBox!.y-writeBox!.y).toBeLessThan(200);
});

test('later board tabs scroll into view when selected on a phone',async({page})=>{
  await fixtures(page,'USER');
  await page.route('**/api/boards',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:[
    ...boards,
    {id:24,name:'정보공유',boardType:'EXPERIENCE'},
    {id:25,name:'연애고지',boardType:'RELATIONSHIP'},
    {id:26,name:'검사대기',boardType:'PHOBIA'},
  ]})}));
  await page.setViewportSize({width:320,height:700});
  await page.goto('/community/23');
  const lastTab=page.getByRole('button',{name:'검사대기',exact:true});
  await page.getByRole('button',{name:'다음 게시판 보기'}).click();
  await lastTab.click();
  await expect(lastTab).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>lastTab.evaluate(element=>{
    const bounds=element.getBoundingClientRect();
    const viewport=element.parentElement!.getBoundingClientRect();
    return bounds.left>=viewport.left && bounds.right<=viewport.right;
  })).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('concern writing acknowledges public content and forces hidden nicknames',async({page})=>{
  const submitted=await fixtures(page,'USER');
  await page.goto('/community/write?boardId=23');
  await page.locator('#title').fill('나누고 싶은 고민');
  await page.locator('#content').fill('경험을 나누고 싶습니다.');
  await page.locator('button[type=submit]').last().click();
  await expect(page.getByText('제목 공개와 미리보기 변경 안내를 확인해 주세요.')).toBeVisible();
  expect(submitted()).toBeNull();
  await expect(page.getByText('닉네임 비공개로 작성됩니다.')).toBeVisible();
  await expect(page.getByText(/익명 고민은 회원 공개를 선택할 수 없어요/).first()).toBeVisible();
  await page.getByLabel('제목 공개와 미리보기 변경 안내를 확인했습니다.').check();
  await page.locator('button[type=submit]').last().click();
  expect(submitted()).toBeNull();
  await page.getByRole('button',{name:'글 등록',exact:true}).click();
  await expect.poll(submitted).toMatchObject({isAnonymous:true,visibility:'PUBLIC',publicDisclosureAccepted:true});
});

test('any signed-in member can choose anonymous or named answers',async({page})=>{
  await fixtures(page,'USER');
  const answers:Record<string,unknown>[]=[];
  await page.route('**/api/posts/11/comments',async route=>{
    if(route.request().method()!=='POST') return route.fallback();
    const answer=route.request().postDataJSON() as Record<string,unknown>;
    answers.push(answer);
    await route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({success:true,data:{id:answers.length+2,postId:11,authorNickname:answer.isAnonymous?'익명(나)':'실제 닉네임',content:answer.content,isAnonymous:answer.isAnonymous,parentId:null,isMyComment:true,operatorReply:false,createdAt:detail.createdAt}})});
  });
  await page.goto('/community/posts/11');
  await expect(page.getByRole('radio',{name:'익명'})).toBeChecked();
  await page.getByPlaceholder('답변을 남겨 주세요.').fill('익명 답변');
  await page.getByRole('button',{name:'답변 등록'}).click();
  await expect.poll(()=>answers.length).toBe(1);
  expect(answers[0]).toMatchObject({content:'익명 답변',isAnonymous:true});
  await page.getByText('닉네임 공개',{exact:true}).click();
  await expect(page.getByRole('radio',{name:'닉네임 공개'})).toBeChecked();
  await page.getByPlaceholder('답변을 남겨 주세요.').fill('공개 답변');
  await page.getByRole('button',{name:'답변 등록'}).click();
  await expect.poll(()=>answers.length).toBe(2);
  expect(answers[1]).toMatchObject({content:'공개 답변',isAnonymous:false});
  await page.getByRole('button',{name:'답글',exact:true}).first().click();
  await expect(page.getByRole('radio',{name:'익명'})).toBeChecked();
  await page.getByText('닉네임 공개',{exact:true}).click();
  await page.getByPlaceholder(/답글을 남겨 주세요/).fill('공개 대댓글');
  await page.getByRole('button',{name:'답글 등록'}).click();
  await expect.poll(()=>answers.length).toBe(3);
  expect(answers[2]).toMatchObject({content:'공개 대댓글',isAnonymous:false,parentId:1});
});

test('question author cannot reveal their nickname in comments or nested replies',async({page})=>{
  await fixtures(page,'USER');
  await page.route('**/api/posts/11',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,data:{...detail,isMyPost:true}})}));
  await page.goto('/community/posts/11');
  await expect(page.getByText('글쓴이의 답변과 대댓글은 닉네임 비공개로 표시됩니다.',{exact:false})).toBeVisible();
  await expect(page.getByRole('radio',{name:'닉네임 공개'})).toHaveCount(0);
  await page.getByRole('button',{name:'답글',exact:true}).first().click();
  await expect(page.getByRole('radio',{name:'닉네임 공개'})).toHaveCount(0);
});

test('deep replies keep their width and link to the exact parent on mobile', async ({ page }) => {
  await fixtures(page, 'ADMIN');
  await page.setViewportSize({ width: 320, height: 720 });
  const longReply = '가나다라마바사'.repeat(30);
  const thread = [
    { id: 20, parentId: null, content: '처음 남긴 답변' },
    { id: 21, parentId: 20, content: '첫 번째 답글' },
    { id: 22, parentId: 21, content: '두 번째 답글' },
    { id: 23, parentId: 22, content: longReply },
    { id: 24, parentId: 20, content: '같은 댓글에 남긴 별도 답글' },
    { id: 25, parentId: 99, content: '원댓글이 현재 페이지에 없는 답글' },
    { id: 26, parentId: null, content: '내가 작성한 댓글', isMyComment: true },
  ].map((comment) => ({
    postId: 11,
    authorNickname: '익명',
    isAnonymous: true,
    isMyComment: false,
    createdAt: detail.createdAt,
    ...comment,
  }));
  let submittedReply: { parentId: number } | undefined;
  await page.route('**/api/posts/11/comments**', async (route) => {
    if (route.request().method() === 'POST') {
      const reply = route.request().postDataJSON();
      submittedReply = reply;
      return route.fulfill({ status: 201, json: { success: true, data: { ...thread[0], ...reply, id: 27 } } });
    }
    return route.fulfill({ json: { success: true, data: paged(thread) } });
  });
  await page.goto('/community/posts/11');
  const firstReply = page.locator('#comment-21');
  const deepReply = page.locator('#comment-23');
  const siblingReply = page.locator('#comment-24');
  await expect(deepReply.getByText(longReply, { exact: true })).toBeVisible();
  const firstBody = await firstReply.getByText('첫 번째 답글', { exact: true }).boundingBox();
  const deepBody = await deepReply.getByText(longReply, { exact: true }).boundingBox();
  expect(deepBody).toMatchObject({ x: firstBody?.x, width: firstBody?.width });
  expect(deepBody?.width ?? 0).toBeGreaterThan(210);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await siblingReply.getByRole('button', { name: '익명님에게 답글' }).click();
  await expect(page.locator('#comment-20')).toBeFocused();
  await deepReply.getByRole('button', { name: '익명님에게 답글' }).click();
  await expect(page.locator('#comment-22')).toBeFocused();
  await expect(page).toHaveURL(/\/community\/posts\/11$/);
  await expect(page.locator('#comment-25')).toContainText('원댓글은 이 페이지에서 볼 수 없어요');
  for (const [comment, action, dialogTitle] of [
    ['#comment-26', '삭제', '댓글 삭제'],
    ['#comment-23', '신고', '신고하기'],
    ['#comment-23', '숨김', '댓글 숨김 처리'],
  ]) {
    await page.locator(comment).getByRole('button', { name: action, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: dialogTitle });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: '닫기', exact: true }).click();
  }
  await deepReply.getByRole('button', { name: '답글', exact: true }).click();
  await page.getByPlaceholder(/답글을 남겨 주세요/).fill('이전 답글에 이어서 남깁니다.');
  await page.getByRole('button', { name: '답글 등록' }).click();
  await expect.poll(() => submittedReply?.parentId).toBe(23);
});

test('operators have a concern queue and can open the public reply thread',async({page})=>{
  await fixtures(page,'ADMIN');
  await page.goto('/admin?tab=concerns');
  await expect(page.getByRole('button',{name:'운영자 답변 완료',exact:true})).toBeVisible();
  await page.getByRole('link',{name:/글 열고 답변하기/}).click();
  await expect(page.getByRole('radio',{name:'익명'})).toBeChecked();
  await expect(page.getByRole('radio',{name:'닉네임 공개'})).toBeVisible();
});
