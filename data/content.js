/* =====================================================================
   더행복한교회 홈페이지 내용 파일
   ---------------------------------------------------------------------
   홈페이지에 보이는 글·목록은 대부분 이 파일에서 고칩니다.
   - 따옴표(" ") 안의 글자만 바꾸세요.
   - 각 줄 끝의 쉼표(,)와 괄호 { } [ ] 는 지우지 마세요.
   - 저장(Commit)하면 1~2분 뒤 홈페이지에 반영됩니다.
   ===================================================================== */

window.SITE = {

  /* ---------- 교회 기본 정보 ----------
     예배 시간, 주소, 헌금 계정 등은 여기 한 곳만 고치면
     첫 화면·예배 안내·헌금/후원·맨 아래 정보에 모두 반영됩니다.            */
  church: {
    name: "더행복한교회",
    nameEn: "A&M Korean Student Church",
    worship: [
      { label: "주일예배", time: "주일 오후 2:00" },
      { label: "예배 후 친교", time: "주일 오후 3:30" }
    ],
    address: ["1100 Carter Creek Pkwy", "Bryan, TX 77802"],
    zelle: "amksc.cfn@gmail.com",
    zelleName: "A&M KOREAN STUDENT CHURCH INC",   // Zelle 받는 분 이름 (보낼 때 확인용)
    zelleQr: "images/zelle-qr.png",               // 헌금 QR 코드 그림 (비워 두면 표시 안 함)
    supportEmail: "amksc1981@gmail.com",
    youtube: "https://youtube.com/@amkscam3130",
    youtubeHandle: "amkscam3130",               // 유튜브 채널 주소의 @ 뒤 이름
    youtubeChannelId: "UCgziFuTu6lZrcTnus-ic4VQ",
    instagram: "amkscmedia"
  },

  /* ---------- 1) 교회 소개 ---------- */
  about: {
    pastor: {
      name: "차동신",
      title: "담임목사",
      photo: "images/pastor.jpg",   // 사진을 바꾸려면 images 폴더에 올리고 경로를 적기
      // 약력: 묶음(heading)마다 항목(items)을 적습니다. 묶음을 더하거나 빼도 됩니다.
      career: [
        { heading: "안수", items: [
          "목사안수 : 대한예수교장로회 합동 (사당 총신 / csu.ac.kr)"
        ] },
        { heading: "학력", items: [
          "아세아연합신학대학교 선교학 (B.A)",
          "아세아연합신학대학원 목회학석사 (M.Div)",
          "총신대학교 신학대학원 목회학석사 (M.Div)",
          "총신대학교 선교대학원 신학석사 (Th.M)",
          "Southwestern Baptist Theological Seminary (D.Min) 수료"
        ] },
        { heading: "목회 이력", timeline: true, items: [   // timeline: 위에서 아래로 이어지는 선으로 표시 ("현재"로 시작하는 줄은 강조)
          "샘물교회",
          "제일성도교회",
          "서울세계로교회",
          "동산교회",
          "달라스 베다니장로교회",
          "현재, A&M 한인 학생 교회 담임 목사"
        ] },
        { heading: "가족", items: [
          "사모 : 정선아, 자녀 : 3녀"
        ] }
      ]
    },
    // 인사말: 따옴표 하나가 한 문단입니다. 문단 안에서 줄을 바꾸려면 \n 을 넣습니다.
    greeting: [
      "우리 교회는\n가족과 같은 친밀한 사랑과 따뜻함이 있으며,\n세상과 타협하지 않는 순수한 복음을 지향하고,\n성령의 은혜가 넘치는 예배를 사모하며,",
      "성경 66권(구약 39권, 신약 27권)이 하나님의 성령의 영감으로\n쓰여진 정확무오한 하나님의 말씀으로 여기며,\n우리의 구원의 문제 뿐 아니라 말씀이\n우리의 삶의 기준과 가치관임을 확신합니다 (딤후 3:16-17),",
      "그리고\n우리 삶의 가장 귀한 것이 주님을 아는 것임을 고백하고\n함께 하나님을 알아가며, 학업과 삶 가운데, 그리스도의 사랑을 나누며,\n항상 복음의 증인으로 살 것을 꿈꾸는 공동체입니다.",
      "예수 그리스도를 사랑하는 신실한 여러분을 진심으로 환영합니다.\n또한 주님을 아직 만나지 못하고,\n교회에서 신앙생활을 하지 못하신 분들이 저희 교회에 오시는 것을 환영합니다.",
      "영원한 생명을 주시는 그리스도께로 여러분을 진심으로 초청합니다."
    ],
    // 인사말 끝에 붙는 말씀 (비워 두면 표시 안 함)
    greetingVerse: [
      "“내가 온 것은 양으로 생명을 얻게 하고 더 풍성히 얻게 하려는 것이라” (요 10:10)",
      "“I have come that they may have life, and have it to the full.” (John 10:10)"
    ],
    vision: [
      { title: "따뜻한 교회", text: "구든지 환영받고, 삶을 솔직하게 나눌 수 있는 가족 같은 공동체를 이룹니다." },
      { title: "자라는 교회", text: "말씀과 기도로 함께 배우며, 예수님을 닮아 가는 제자로 자랍니다." },
      { title: "나누는 교회", text: "받은 사랑을 캠퍼스와 지역 사회, 그리고 열방으로 흘려보냅니다." }
    ]
  },

  /* ---------- 3) 주일 설교 ----------
     영상은 유튜브 채널의 '가장 최근 라이브 방송'이 자동으로 나옵니다. (첫 화면, 주일 설교 페이지)
     설교 제목과 성경 구절은 유튜브에 없어서 매주 여기서 고쳐 주세요.
     제목을 비워 두면 유튜브 방송 제목이 대신 나옵니다.
     특정 영상을 고정하고 싶을 때만 videoId 에 유튜브 주소의 v= 또는 /live/ 뒤 글자를 적습니다.
     예) https://www.youtube.com/live/7TK0IoijVjM  →  videoId: "7TK0IoijVjM"   (평소에는 "" 로 비워 두기) */
  sermon: {
    date: "2026년 11월 8일 주일",
    title: "(예시) 서로 사랑하라",
    scripture: "요한복음 13:34–35",
    preacher: "차동신 목사",
    videoId: ""
  },

  /* ---------- 4) 찬양 ----------
     url 을 비워 두면 유튜브에서 곡 제목으로 검색한 화면으로 연결됩니다.
     정확한 영상을 연결하려면 url 에 유튜브 주소를 붙여 넣으세요.             */
  praise: {
    date: "2026년 12월 20일 주일",
    songs: [
      { title: "참 반가운 성도여", artist: "", url: "https://youtu.be/rjiBapssP2A?si=yspVSeqmJvX5YgAu" },
      { title: "천사 찬송하기를", artist: "", url: "https://youtu.be/rjiBapssP2A?si=yspVSeqmJvX5YgAu" },
      { title: "저 들 밖에 한밤중에", artist: "", url: "https://youtu.be/LRE4RiEQBkQ?si=G-74RJPyQQPOUIrk" },
      { title: "Born Again", artist: "", url: "https://youtu.be/roh3jsvkTZ0?si=cGaiAR0GxqYrimuD" }
    ]
  },

  /* ---------- 5) 교회 소식 ----------
     새 소식은 맨 위에 추가하세요. tag 는 "모집", "행사", "안내" 등 자유롭게.
     link 는 신청서(구글 폼 등) 주소가 있을 때만 적습니다.                    */
  news: [
    {
      date: "2026-11-12",
      tag: "모집",
      title: "(예시) 가을학기 성경공부 참가자 모집",
      body: "매주 수요일 저녁 7시, 6주 과정으로 진행합니다. 참여를 원하시는 분은 대표목자에게 알려 주세요.",
      link: ""
    },
    {
      date: "2026-11-08",
      tag: "행사",
      title: "(예시) 추수감사주일 연합 식사 봉사자 모집",
      body: "11월 22일 예배 후 함께 식사합니다. 음식 준비와 정리를 도와주실 분을 찾습니다.",
      link: ""
    },
    {
      date: "2026-11-01",
      tag: "안내",
      title: "(예시) 새가족 환영 모임",
      body: "이번 학기에 새로 오신 분들을 위한 환영 모임이 친교 시간에 있습니다.",
      link: ""
    }
  ],

  /* ---------- 6) 게시판 (자료실) ----------
     1. 파일을 files 폴더에 올립니다. (예: files/settlement-guide.pdf)
     2. 아래 file 에 그 경로를 적습니다. 파일 이름은 영문·숫자를 권장합니다.
     file 이 비어 있으면 '준비 중'으로 표시됩니다.                             */
  board: [
    {
      date: "2026-08-15",
      title: "신입생 정착 자료집",
      desc: "(예시) 집 구하기, 은행·휴대폰 개설, 운전면허, 장보기 등 처음 오신 분들을 위한 안내",
      file: ""
    },
    {
      date: "2026-08-15",
      title: "(예시) 브라이언·칼리지스테이션 생활 정보",
      desc: "병원, 한인 마트, 차량 정비 등 생활에 필요한 연락처 모음",
      file: ""
    }
  ],

  /* ---------- 7) 헌금/후원 감사 인사 ----------
     헌금/후원 페이지 아래에 나오는 감사 인사입니다. 따옴표 하나가 한 문단입니다.
     sign 은 맨 아래 서명입니다. 비워 두면 표시하지 않습니다.                  */
  givingThanks: {
    lines: [
      "더행복한교회를 위해 정성으로 드려 주시는 헌금과 후원에 늘 깊이 감사드립니다.",
      "보내 주신 귀한 마음은 예배와 말씀, 그리고 교회 공동체를 섬기는 일에 소중히 쓰입니다.",
      "함께해 주시는 모든 분의 삶 위에 하나님의 은혜와 평강이 늘 가득하기를 기도합니다."
    ],
    sign: "더행복한교회 드림"
  },

  /* ---------- 9) 연락처 ---------- */
  contacts: [
    { role: "담임목사", name: "차동신", phone: "979-557-2334", email: "amksc1981@gmail.com" },
    { role: "대표목자", name: "최연준", phone: "", email: "alex10416@gmail.com" },
    { role: "예배팀장", name: "한성민", phone: "", email: "simonsbed98@gmail.com" },
    { role: "봉사팀장", name: "한성준", phone: "", email: "jrb187fhl@gmail.com" }
  ],

  /* ---------- 8) 인스타그램 ----------
     기본으로 @amkscmedia 계정의 최근 게시물이 자동으로 보입니다.
     특정 게시물을 골라서 보여 주고 싶으면 posts 에 게시물 주소를 순서대로 적으세요.
     예) posts: ["https://www.instagram.com/p/XXXXXXXXX/", "https://www.instagram.com/p/YYYYYYYYY/"] */
  instagram: {
    posts: []
  }
};
