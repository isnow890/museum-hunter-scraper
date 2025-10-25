import axios from 'axios';
import { logger } from './logger';
import 'dotenv/config';

/**
 * 텔레그램 메시지 전송 유틸 함수
 * @param message 보낼 메시지
 */
export async function sendTelegramMessage(message: string): Promise<void> {
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const botApiToken = process.env.TELEGRAM_BOT_API_TOKEN;
  const url = `https://api.telegram.org/bot${botApiToken}/sendMessage`;
  const MAX_LENGTH = 4000;

  if (!chatId || !botApiToken) {
    logger.error('텔레그램 메시지 전송 실패: 환경 변수가 설정되지 않았습니다.');
    return;
  }

  // 4000자 단위로 메시지 분할
  for (let i = 0; i < message.length; i += MAX_LENGTH) {
    const chunk = message.slice(i, i + MAX_LENGTH);
    try {
      await axios.post(url, {
        chat_id: chatId,
        text: chunk,
      });
    } catch (err) {
      logger.error('텔레그램 메시지 전송 실패:', err);
    }
  }
}
