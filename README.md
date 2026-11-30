# 톡오더 · 말로 하는 매장 주문

카카오톡 챗봇에 "아아 두 잔이랑 크루아상"처럼 말로 주문하면, 매장 메뉴와 수량으로 바꿔 주문을 저장하는 서비스입니다.

- 상명대학교 2025 창업경진대회 대상
- 2025.11 ~ 2025.12 · 4인 팀 OUR FLOW
- 기술: Node.js · Express · Supabase(Postgres) · Gemini · 카카오 i 오픈빌더 · EJS

## 맡은 부분 (DB · 백엔드)

- 매장 · 메뉴 · 주문 테이블 설계와 Supabase 연동 (`src/db.js`)
- 카카오 챗봇 스킬 엔드포인트 (`api/routes/api.js`)
- Gemini 호출과 대화 기록 관리 (`src/ai.js`)

## 해결한 문제

**AI가 없는 메뉴를 주문하지 않게 2단계로 나눔**
1. AI는 줄임말을 풀어 검색어만 넓힙니다. (아아 → 아이스 아메리카노, 초코케이크 → 초코, 케이크)
2. 그 검색어로 DB에서 해당 매장 메뉴만 찾고, AI는 찾은 메뉴 안에서만 주문 JSON을 만듭니다.

**카카오 챗봇의 5초 응답 제한**
AI를 두 번 호출하면 5초를 넘깁니다. 그래서 먼저 `useCallback: true`로 응답하고, 주문 처리가 끝나면 콜백 URL로 결과를 보내게 했습니다.

## 구조

```
index.js              Express 서버 (포트 3000)
api/routes/api.js     카카오 챗봇 스킬: 메뉴 조회 · 주문 처리 · 콜백 응답
src/ai.js             Gemini 키워드 추출 · 주문 해석
src/db.js             Supabase 조회 · 저장
web/                  매장용 화면 (회원가입 · 로그인 · 메뉴 관리 · 주문 화면)
```

## 실행

```bash
npm install
cp src/config.example.json src/config.json   # Gemini 키, Supabase URL · 키, 프롬프트 입력
node index.js                                # http://localhost:3000
```

카카오 i 오픈빌더 스킬 URL에는 `/api` 엔드포인트를 등록합니다.
