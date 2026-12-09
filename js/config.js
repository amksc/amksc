/* =====================================================================
   회원 게시판 연결 설정 (Supabase)
   ---------------------------------------------------------------------
   Supabase 대시보드에서 두 값을 복사해 붙여 넣으세요. (자세한 방법: SETUP-MEMBERS.md)
   - url : Project Settings → Data API → Project URL   (https://xxxx.supabase.co)
   - key : Project Settings → API Keys → Publishable key (sb_publishable_...)

   publishable key 는 홈페이지에 공개되어도 괜찮은 키입니다.
   절대로 secret key(sb_secret_...)나 service_role key 를 여기에 넣지 마세요.

   두 값이 비어 있으면 회원 기능은 꺼지고, 나머지 홈페이지는 그대로 작동합니다.
   ===================================================================== */
window.SUPABASE_CONFIG = {
  url: "https://duywimpbqaaiszujdgbs.supabase.co",
  key: "sb_publishable_PzSrHiSAjqqNpWQq67fWiw_yiX-UVzO"
};

/* =====================================================================
   유튜브 최근 방송 목록 (YouTube Data API 키)
   ---------------------------------------------------------------------
   키를 넣으면 첫 화면에 가장 최근 라이브 방송과 지난 방송 4개가 자동으로 나옵니다.
   만드는 방법: SETUP-YOUTUBE.md
   이 키는 홈페이지에 공개되므로, 만들 때 꼭 '웹사이트 제한'과 'YouTube Data API v3 제한'을 걸어 주세요.
   비워 두면 최근 라이브 방송 영상만 나오고, 지난 방송 목록 대신 채널 바로가기가 나옵니다.
   ===================================================================== */
window.YOUTUBE_CONFIG = {
  apiKey: "AIzaSyDFYSTZRL7FqRbaJkn-SDRG7wme70bm2k8"
};
