# 더행복한교회 홈페이지 (여러 페이지 버전)

더행복한교회(A&M Korean Student Church) 홈페이지입니다.
첫 화면에는 꼭 필요한 정보만 두고, 상단 탭을 누르면 각 페이지로 이동합니다.
별도의 서버 없이 **GitHub Pages**로 무료 운영할 수 있습니다.

## 페이지 구성

| 파일 | 페이지 | 내용 |
|---|---|---|
| `index.html` | 첫 화면 | 표어, 예배 시간·장소, 최근 설교(가장 최근 라이브 방송), 지난 방송 4개, 바로가기 |
| `about.html` | 교회 소개 | 담임목사 약력·인사말, 교회 비전 |
| `worship.html` | 예배 안내 | 예배 시간, 장소, 구글 지도 |
| `sermon.html` | 주일 설교 | 최근 설교 영상, 제목, 성경 본문 |
| `praise.html` | 찬양 | 오는 주일 찬양 목록과 유튜브 링크 |
| `news.html` | 교회 소식 | 모집·행사·안내 |
| `board.html` | 게시판 | 자료 파일 내려받기 |
| `giving.html` | 헌금/후원 | Zelle 계정, 후원 문의 |
| `instagram.html` | 인스타그램 | 피드, 팔로우 버튼 |
| `contact.html` | 연락처 | 담당자 연락처 |
| `login.html` | 로그인 | 로그인, 회원가입, 비밀번호 재설정 |
| `write.html` | 글쓰기 | 승인된 회원의 글쓰기와 파일 첨부 |
| `post.html` | 글 보기 | 회원 게시판 글 하나 |
| `admin.html` | 회원 관리 | 관리자의 가입 승인·거절 |

> **첫 화면의 지난 방송 목록은 유튜브 API 키를 넣어야 나옵니다.** [SETUP-YOUTUBE.md](SETUP-YOUTUBE.md) 를 따라 10분이면 됩니다. 키가 없어도 최근 라이브 방송 영상은 나옵니다.
>
> **회원 게시판(가입·승인·글쓰기·파일 첨부)은 따로 켜야 합니다.** [SETUP-MEMBERS.md](SETUP-MEMBERS.md) 를 따라 Supabase를 연결하세요. 연결 전에는 게시판에 "준비 중"이라고 나오고 나머지는 그대로 작동합니다.

## 폴더 구조

| 파일/폴더 | 내용 | 수정 빈도 |
|---|---|---|
| `data/content.js` | **홈페이지 내용 전부** (예배 시간, 주소, 헌금 계정, 설교, 찬양, 소식, 게시판, 연락처) | 매주 |
| `files/` | 게시판에 올리는 자료 파일 (PDF 등) | 가끔 |
| `images/` | 사진 (담임목사 사진 등) | 가끔 |
| `*.html` | 각 페이지 뼈대 | 거의 없음 |
| `css/style.css` | 디자인 (색, 글꼴, 배치) | 거의 없음 |
| `js/main.js` | 상단 메뉴·맨 아래 정보, 화면 동작 | 거의 없음 |
| `js/config.js` | 회원 게시판 연결 설정(Supabase), 유튜브 API 키 | 처음 한 번 |
| `js/youtube.js` | 첫 화면·주일 설교의 최근 방송 자동 표시 | 거의 없음 |
| `js/auth.js`, `js/members.js` | 로그인과 회원 게시판 동작 | 거의 없음 |
| `supabase/setup.sql` | 회원 게시판 데이터베이스 설정 | 처음 한 번 |

상단 메뉴와 맨 아래 정보는 `js/main.js`가 모든 페이지에 똑같이 채워 넣습니다.
그래서 메뉴를 바꿀 때 페이지마다 고칠 필요가 없습니다.

## 처음 올리기 (GitHub Pages)

1. GitHub에서 **New repository** 를 만듭니다. (예: `thehappier-church`, Public)
2. **Add file → Upload files** 에서 이 폴더 안의 모든 파일과 폴더를 끌어다 놓고 **Commit changes** 를 누릅니다.
   (`index.html` 이 저장소 맨 위에 보여야 합니다. `.nojekyll` 파일도 함께 올려 주세요.)
3. 저장소의 **Settings → Pages** 로 갑니다.
4. **Source** 를 `Deploy from a branch`, **Branch** 를 `main` / `/ (root)` 로 고르고 **Save**.
5. 1~2분 뒤 `https://<GitHub아이디>.github.io/<저장소이름>/` 에서 홈페이지가 열립니다.

터미널을 쓰신다면:

```bash
git init
git add .
git commit -m "더행복한교회 홈페이지 첫 버전"
git branch -M main
git remote add origin https://github.com/<GitHub아이디>/<저장소이름>.git
git push -u origin main
```

## 매주 하는 일

GitHub 저장소에서 `data/content.js` 를 열고 연필 아이콘(Edit)을 눌러 고친 뒤 **Commit changes** 를 누르면 됩니다.
따옴표 안의 글자만 바꾸고, 쉼표와 괄호는 그대로 두세요.

### 교회 기본 정보 (예배 시간, 주소, 헌금 계정)
`church` 항목 한 곳만 고치면 첫 화면, 예배 안내, 헌금/후원, 맨 아래 정보에 모두 반영됩니다.

```js
church: {
  worship: [
    { label: "주일예배", time: "주일 오후 2:00" },
    { label: "예배 후 친교", time: "주일 오후 3:30" }
  ],
  address: ["1100 Carter Creek Pkwy", "Bryan, TX 77802"],
  zelle: "amksc.cfn@gmail.com",
  supportEmail: "amksc1981@gmail.com",
  ...
},
```

### 주일 설교
영상은 유튜브 채널의 **가장 최근 라이브 방송**이 첫 화면과 주일 설교 페이지에 자동으로 나옵니다.
설교 제목과 본문만 매주 고칩니다. 제목을 비워 두면 유튜브 방송 제목이 나옵니다.

```js
sermon: {
  date: "2026년 12월 13일 주일",
  title: "설교 제목",
  scripture: "요한복음 3:16",
  preacher: "차동신 목사",
  videoId: ""          // 비워 두면 최근 라이브 방송 자동 표시
},
```

특정 영상을 고정하려면 `videoId` 에 유튜브 주소의 `v=` 또는 `/live/` 뒤 글자를 적습니다.

### 찬양
순서대로 적습니다. `url` 을 비워 두면 곡 제목으로 유튜브를 검색한 화면이 열리고, 주소를 넣으면 그 영상으로 바로 갑니다.

```js
songs: [
  { title: "곡 제목", artist: "찬양팀/가수", url: "https://www.youtube.com/watch?v=..." },
  { title: "곡 제목", artist: "", url: "" }
]
```

### 교회 소식
새 소식을 `news` 목록 **맨 위**에 추가합니다.

```js
{
  date: "2026-11-15",
  tag: "모집",
  title: "성경공부 참가자 모집",
  body: "자세한 안내 문구",
  link: ""             // 신청 폼 주소가 있으면 적기
},
```

### 게시판에 파일 올리기
1. 저장소의 `files` 폴더에서 **Add file → Upload files** 로 파일을 올립니다. (파일 이름은 영문·숫자 권장)
2. `data/content.js` 의 `board` 에 한 줄을 추가합니다.

```js
{ date: "2026-11-15", title: "신입생 정착 자료집", desc: "간단한 설명", file: "files/settlement-guide.pdf" },
```

파일 하나의 크기는 25MB 이하(웹 업로드 기준)로 해 주세요. 더 큰 파일은 구글 드라이브에 올리고 `file` 에 공유 링크를 적으면 됩니다.

### 연락처
`contacts` 에서 이름, 전화번호, 이메일을 채웁니다. 비워 둔 칸은 "추후 안내"로 표시됩니다.

> 홈페이지는 누구나 볼 수 있습니다. 개인 전화번호와 이메일은 본인 동의를 받은 뒤 올려 주세요.

### 담임목사 사진
`images` 폴더에 사진을 올리고 `about.pastor.photo` 에 `"images/pastor.jpg"` 처럼 적습니다. (정사각형 사진 권장)

## 가끔 바꾸는 것

- **메뉴(탭) 추가·삭제·이름 변경**: `js/main.js` 맨 위의 `PAGES` 목록. 새 페이지를 만들 때는 기존 페이지 파일 하나를 복사해 이름과 내용을 바꾸고, `<body data-page="...">` 값을 `PAGES` 의 `id` 와 맞춥니다.
- **첫 화면 바로가기 문구**: `index.html` 의 "더 알아보기" 부분.
- **색상**: `css/style.css` 맨 위 `:root` 의 색 값.
- **인스타그램**: 기본은 @amkscmedia 계정의 최근 게시물이 자동으로 보입니다. 특정 게시물만 골라 보여 주려면 `data/content.js` 의 `instagram.posts` 에 게시물 주소를 순서대로 적습니다.

## 내 컴퓨터에서 미리 보기

`index.html` 을 더블클릭해서 열면 유튜브 영상이 "Error 153"으로 나옵니다. 유튜브가 영상이 어느 사이트에 붙어 있는지 확인하는데, 파일을 직접 열면 사이트 주소가 없기 때문입니다.
GitHub Pages에 올린 뒤에는 정상적으로 나옵니다. 올리기 전에 확인하려면 터미널에서 아래를 실행하고 브라우저에서 `http://localhost:8000` 을 여세요.

```bash
cd thehappier-church-multipage
python3 -m http.server 8000
```

## 교회 도메인 연결 (선택)

도메인이 있다면 **Settings → Pages → Custom domain** 에 입력하고, 도메인 업체에서 GitHub Pages 안내대로 DNS를 설정하면 됩니다.
