import postToApi from './core/post-reservation-section';
import { allScrapers } from './scrapers';
import runScrapersWithSemaphore from './utils/batch-runner';
import { logger } from './utils/logger';

const LOG_PREFIX = '[index.ts]';

(async (): Promise<void> => {
  while (true) {
    try {
      await runScrapersWithSemaphore(
        allScrapers.map((scraper) => async () => {
          try {
            const result = await scraper();
            await postToApi(result);
          } catch (error) {
            logger.error(`${LOG_PREFIX} 스크래퍼 실행 중 에러:`, error);
          }
        }),
        3,
        3000
      );

      // 메모리 정리를 위한 대기
      await new Promise((res) => setTimeout(res, 3000));

      // 가비지 컬렉션 강제 실행
      if (global.gc) {
        global.gc();
      }
    } catch (error) {
      logger.error(`${LOG_PREFIX} 메인 루프 에러:`, error);
      // 에러 발생 시 잠시 대기 후 재시도
      await new Promise((res) => setTimeout(res, 5000));
    }
  }
})();
