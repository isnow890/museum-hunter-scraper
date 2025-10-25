# Playwright 공식 베이스 이미지 사용
FROM mcr.microsoft.com/playwright:v1.52.0-jammy

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
COPY .env ./

ENV NODE_ENV=production

RUN npm run build

CMD ["npm", "run", "start"] 