import { logger } from './logger';

/**
 * 시작 시간부터 현재까지의 경과 시간을 초 단위로 계산
 * @param startTime 시작 시간
 * @returns 경과 시간(초)
 */
function getElapsedTime(startTime: Date): number {
  const elapsedMs = new Date().getTime() - startTime.getTime();
  return parseFloat((elapsedMs / 1000).toFixed(2));
}

/**
 * 함수 실행 시간을 측정하고 로깅하는 wrapper 함수
 * @param fn 실행할 원본 함수 (Promise 반환)
 * @param logPrefix 로그 접두사
 * @returns 원본 함수와 동일한 결과 반환
 */
export async function measureExecutionTime<T>(
  fn: () => Promise<T>,
  logPrefix: string
): Promise<T> {
  logger.info(`${logPrefix} 스크래핑 시작`);
  const startTime = new Date();

  try {
    const result = await fn();
    logger.info(
      `${logPrefix} 스크래핑 종료 (소요시간: ${getElapsedTime(startTime)}초)`
    );
    return result;
  } catch (error) {
    logger.error(
      `${logPrefix} 스크래핑 실행 중 오류 (소요시간: ${getElapsedTime(startTime)}초)`
    );
    throw error;
  }
}
