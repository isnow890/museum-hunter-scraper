# 박물관 헌터 스크래퍼 (Museum Hunter Scraper)

전국 주요 어린이 박물관 및 과학관의 예약 가능 여부를 자동으로 수집하는 스크래핑 시스템입니다.

## 프로젝트 개요

이 프로젝트는 Playwright를 기반으로 하여 다양한 박물관과 과학관의 예약 시스템에서 실시간으로 예약 가능 정보를 수집합니다. 수집된 데이터는 API를 통해 서버로 전송되며, Telegram 알림 기능도 포함되어 있습니다.

## 지원 시설

- 국회어린이박물관
- 국립중앙박물관 어린이박물관
- 전쟁기념관 어린이박물관
- 국립민속박물관 어린이박물관
- 서울공예박물관 어린이박물관
- 고양어린이박물관
- 서울상상나라
- 경기북부어린이박물관
- 경기도어린이박물관
- 국립과천과학관
- 강서별빛우주과학관
- 노원천문우주과학관
- 국립어린이과학관
- 강화천문과학관
- 국립항공박물관
- 인천해양박물관 어린이 박물관

## 설치 방법

```bash
npm install
```

## Playwright 브라우저 설치

```bash
npx playwright install
```

## 환경 설정

프로젝트 루트에 `.env` 파일을 생성하고 다음 환경변수들을 설정해야 합니다:

```bash
# 네이버 로그인 (전쟁기념관 어린이박물관에서 사용)
NAVER_ID=your_naver_id
NAVER_PW=your_naver_password

# 고양어린이박물관
GOYANG_ID=your_goyang_id
GOYANG_PASSWORD=your_goyang_password

# 서울공예어린이박물관
CRAFT_ID=your_craft_id
CRAFT_PASSWORD=your_craft_password

# 노원 과학관
NOWON_ID=your_nowon_id
NOWON_PASSWORD=your_nowon_password

# 과천어린이과학관
NATIONAL_GWACHEON_ID=your_gwacheon_id
NATIONAL_GWACHEON_PASSWORD=your_gwacheon_password

# API 설정
API_URL=https://your-api-url.com/museum/scrap

# Telegram 알림 설정
TELEGRAM_BOT_API_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_telegram_chat_id
```

## 실행 방법

### 개발 환경에서 실행

```bash
npm run start
```

또는 ts-node가 설치되어 있다면:

```bash
npx ts-node src/index.ts
```

### TypeScript으로 트랜스파일 후 실행

```bash
npx tsc
node dist/index.js
```

## 프로젝트 구조

```
src/
├── core/                    # 공통 스크래핑 로직
│   ├── scraper-core.ts      # 스크래퍼 기본 클래스
│   ├── naver-reservation-common.ts  # 네이버 예약 공통 로직
│   └── const-log-prefix.ts  # 로그 프리픽스 상수
├── scrapers/               # 각 박물관별 스크래퍼
│   ├── 1-national-assembly-childrens-museum.ts
│   ├── 2-national-museum-of-korea-childrens-museum.ts
│   └── ...
├── types/                  # TypeScript 타입 정의
├── utils/                  # 유틸리티 함수
└── index.ts               # 메인 실행 파일
```

## 주요 기능

- **자동 로그인**: 각 박물관 사이트에 자동으로 로그인
- **예약 정보 수집**: 실시간 예약 가능 여부 및 잔여석 정보 수집
- **에러 핸들링**: 안정적인 스크래핑을 위한 에러 처리 및 재시도 로직
- **데이터 전송**: 수집된 데이터를 API 서버로 전송
- **알림 기능**: Telegram을 통해 예약 가능 시 알림 전송

## Docker 실행

```bash
docker build -t museum-scraper .
docker run -e API_URL=your_api_url museum-scraper
```

## 주의사항

- 각 박물관의 사이트 구조 변경 시 스크래퍼 코드 수정이 필요할 수 있습니다
- 과도한 요청은 IP 차단의 원인이 될 수 있으니 적절한 간격을 유지해야 합니다
- 민감정보는 반드시 .env 파일에만 저장하고 .gitignore에 추가해야 합니다

## 기여 방법

1. 이 레포지토리를 포크합니다
2. 기능 브랜치를 생성합니다 (`git checkout -b feature/AmazingFeature`)
3. 변경사항을 커밋합니다 (`git commit -m 'Add some AmazingFeature'`)
4. 브랜치에 푸시합니다 (`git push origin feature/AmazingFeature`)
5. 풀 리퀘스트를 생성합니다

## 라이선스

이 프로젝트는 MIT 라이선스 하에 운영됩니다.

---

문의사항이 있으면 언제든 말씀해 주세요!
