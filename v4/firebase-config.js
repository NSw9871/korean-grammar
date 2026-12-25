/* Firebase 웹 설정(공개용 값: 앱 코드에 그대로 들어감, 보안은 Firestore 규칙으로 지킴)
   프로젝트: korean-grammar-f96d8 (Spark 무료, Firestore 서울 asia-northeast3) */
window.KG_FIREBASE_CONFIG = {
  apiKey: "AIzaSyCeUFV_4_5AkfFCpPNgkJaA9iRpxfb05tg",
  authDomain: "korean-grammar-f96d8.firebaseapp.com",
  projectId: "korean-grammar-f96d8",
  storageBucket: "korean-grammar-f96d8.firebasestorage.app",
  messagingSenderId: "438515793250",
  appId: "1:438515793250:web:6ea3308e75e6797542003b"
};

/* 선생님(관리자) 계정 uid: 게시판·순위표 글 지우기, 글쓰기 막기, 닉네임 비우기. firestore.rules의 목록과 같게 */
window.KG_ADMINS = ['1RiEFxOxBhSYeJtDaKQ92BzFBsX2']; // 관리자 계정(닉네임 '관리자', Nam 12-25)
window.KG_NS = '_v4';  /* 4차 베타: 순위표·게시판·기록을 배포판·3차 베타와 따로 씀 (계정은 같이) */
