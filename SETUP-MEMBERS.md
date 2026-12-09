# 회원 게시판 켜기 (Supabase 연결)

홈페이지는 GitHub Pages에서 그대로 돌아가고, 회원 정보·게시글·첨부 파일만 **Supabase**(무료 백엔드 서비스)에 저장됩니다.
아래 순서대로 한 번만 설정하면 됩니다. 30분 정도 걸립니다.

설정하기 전까지는 게시판에 "회원 게시판은 준비 중입니다"라고 나오고, 나머지 홈페이지는 그대로 작동합니다.

## 어떻게 동작하나요

- 누구나 회원가입할 수 있고, 가입하면 **승인 대기** 상태가 됩니다.
- 관리자가 **회원 관리** 페이지에서 승인해야 게시판에 글을 쓸 수 있습니다.
- 승인된 회원은 글을 쓰고 사진·파일을 합쳐 5개까지, 하나에 20MB까지 올릴 수 있습니다.
  - 사진(JPG, PNG, GIF, WEBP)은 글 본문에 바로 보입니다.
  - 문서(PDF, 워드·엑셀·파워포인트, 한글, ZIP, TXT)는 '첨부 파일'에 내려받기로 붙습니다.
- 글과 첨부 파일은 **누구나 읽을 수 있습니다.** 쓰기·삭제만 회원 권한으로 막혀 있습니다.
- 본인 글은 본인이, 모든 글은 관리자가 삭제할 수 있습니다.
- 위 권한은 홈페이지 화면이 아니라 데이터베이스에서 막기 때문에, 화면을 조작해도 뚫리지 않습니다.

## 1. Supabase 프로젝트 만들기

1. https://supabase.com 에서 **Start your project** → GitHub 계정으로 가입합니다.
   (교회 공용 계정으로 만드는 것을 권합니다. 담당자가 바뀌어도 넘겨주기 쉽습니다.)
2. **New project** 를 누릅니다.
   - Name: `thehappier-church`
   - Database Password: **Generate a password** 후 안전한 곳에 보관 (홈페이지에는 쓰이지 않습니다)
   - Region: `East US (North Virginia)` 등 가까운 곳
   - Plan: **Free**
3. 프로젝트가 만들어질 때까지 1~2분 기다립니다.

## 2. 데이터베이스 설정 (SQL 한 번 실행)

1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. 이 폴더의 `supabase/setup.sql` 파일 내용을 **전부** 복사해 붙여 넣고 **Run** 을 누릅니다.
3. 아래쪽에 `Success. No rows returned` 가 나오면 됩니다.

여러 번 실행해도 괜찮습니다. 나중에 파일 크기 제한 등을 바꿨을 때 다시 실행하면 됩니다.

## 3. 로그인 설정

왼쪽 메뉴 **Authentication** 에서:

1. **Sign In / Providers → Email** 에서 **Confirm email** 을 **끕니다**(OFF) → Save
   - Supabase 기본 메일 서버는 프로젝트 팀원에게만 메일을 보내고 시간당 발송량도 매우 적어서, 켜 두면 일반 교인은 가입 확인 메일을 받지 못합니다.
   - 어차피 관리자가 한 명씩 승인하므로 메일 확인 없이도 안전합니다.
2. **URL Configuration** 에서
   - **Site URL**: 홈페이지 주소 (예: `https://아이디.github.io/thehappier-church/`)
   - **Redirect URLs** 에 `https://아이디.github.io/thehappier-church/login.html` 추가

## 4. 홈페이지에 연결

1. 왼쪽 아래 **Project Settings**(톱니바퀴)로 갑니다.
2. **Data API** 에서 **Project URL** 을 복사합니다. (`https://xxxx.supabase.co`)
3. **API Keys** 에서 **Publishable key** 를 복사합니다. (`sb_publishable_...`)
   - 없으면 **Create new API keys** 를 누르세요. 오래된 프로젝트라면 Legacy 탭의 `anon` 키를 써도 됩니다.
4. GitHub 저장소에서 `js/config.js` 를 열어 두 값을 붙여 넣고 Commit 합니다.

```js
window.SUPABASE_CONFIG = {
  url: "https://xxxx.supabase.co",
  key: "sb_publishable_xxxxxxxx"
};
```

> **publishable key는 공개되어도 괜찮습니다.** 권한은 2번에서 만든 데이터베이스 규칙이 막습니다.
> 반대로 **secret key(`sb_secret_...`)나 `service_role` 키는 절대로 홈페이지에 넣지 마세요.** 모든 권한을 우회하는 키입니다.

## 5. 첫 관리자 지정

1. 1~2분 뒤 홈페이지의 **로그인 → 회원가입** 에서 관리자 본인 계정으로 가입합니다.
2. Supabase **SQL Editor** 에서 아래 한 줄을 이메일만 바꿔서 실행합니다.

```sql
update public.profiles set status = 'approved', is_admin = true where email = '관리자이메일@gmail.com';
```

3. 홈페이지에서 로그아웃 후 다시 로그인하면 상단에 **회원 관리** 가 보입니다.

이후 다른 관리자는 **회원 관리 → 승인됨 → 관리자로 지정** 버튼으로 추가할 수 있습니다.

## 매일 쓰는 법

- **가입 승인**: 상단 **회원 관리** → **승인 대기** 에서 승인 또는 거절
- **승인 취소**: **승인됨** 에서 승인 취소 (다시 승인 대기로 돌아감)
- **글 삭제**: 글을 열고 **글 삭제** (관리자는 모든 글을 삭제할 수 있음)
- **회원 완전 삭제**: Supabase **Authentication → Users** 에서 해당 사용자 삭제 (그 사람의 글도 함께 삭제됨)

## 알아 두실 점

**무료 요금제 한도**
- 파일 저장 공간은 1GB, 데이터베이스는 500MB입니다. 문서·사진 위주의 교회 게시판이라면 한동안 충분합니다.
- **일주일 동안 데이터베이스 활동이 거의 없으면 프로젝트가 일시 정지됩니다.** 게시판을 열어 보는 사람이 있으면 활동으로 잡히므로 평소엔 문제없지만, 방학처럼 오래 비는 기간 뒤에 게시판이 안 나오면 Supabase 대시보드에서 **Resume** 을 누르면 됩니다. (데이터는 지워지지 않습니다)

**비밀번호 찾기**
- 기본 메일 서버로는 일반 교인에게 재설정 메일이 가지 않습니다.
- 비밀번호를 잊은 분은 관리자가 Supabase **Authentication → Users** 에서 계정을 삭제하고 다시 가입하게 하면 됩니다.
- 메일 발송까지 쓰려면 **Authentication → Emails → SMTP Settings** 에서 Gmail 등 외부 메일 서버를 연결하세요. 연결하면 3번의 Confirm email 을 다시 켜도 됩니다.

**회원만 글을 읽게 하려면**
- `supabase/setup.sql` 2번 안내에 따라 정책을 바꾸고, 첨부 파일 저장소도 비공개로 바꿔야 합니다. 이 경우 내려받기 방식도 바뀌어야 하므로 필요하면 따로 요청해 주세요.

**파일 크기·개수 바꾸기**
- `js/members.js` 맨 위의 `MAX_FILES`, `MAX_SIZE_MB` 와 `supabase/setup.sql` 의 `file_size_limit`(바이트 단위)를 함께 바꾸고 SQL을 다시 실행합니다. 무료 요금제의 파일 하나 최대 크기는 50MB입니다.
