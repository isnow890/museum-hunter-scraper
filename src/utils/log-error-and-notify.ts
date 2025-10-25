import { logger } from './logger';
import { sendTelegramMessage } from './send-telegram-message';
import axios from 'axios';

/**
 * 에러 로그 기록과 텔레그램 알림을 동시에 수행하는 함수
 * @param message 에러 메시지
 * @param error 에러 객체(선택)
 */
export function logErrorAndNotify(message: string, error?: unknown): void {
  // Axios 에러 처리
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const statusText = error.response?.statusText;
    const url = error.config?.url;
    const data = error.response?.data;
    logger.error(`[AxiosError] ${message} | ${status} ${statusText} - ${url}`);
    if (typeof data === 'string') {
      logger.error(`[AxiosError] response.data: ${data}`);
    }
    const telegramMsg = `[AxiosError] ${message}\nstatus: ${status} ${statusText}\nurl: ${url}\n${typeof data === 'string' ? data.slice(0, 300) : ''}`;
    sendTelegramMessage(telegramMsg);
    return;
  }
  // 일반 에러 처리
  logger.error(message, error);
  let errorText = '';
  if (error instanceof Error) {
    errorText = error.stack || error.message;
  } else if (typeof error === 'string') {
    errorText = error;
  } else if (error) {
    errorText = JSON.stringify(error);
  }
  const telegramMsg = `[ERROR] ${message}${errorText ? `\n${errorText}` : ''}`;
  sendTelegramMessage(telegramMsg);
}
