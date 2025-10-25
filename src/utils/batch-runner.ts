// 여러 비동기 작업을 배치로 실행하는 유틸리티
/**
 * (기존) 비동기 함수 배열을 지정한 개수(batchSize)만큼 병렬로 실행하며,
 * 각 함수 실행 전 delayMs만큼 딜레이를 두고 순차적으로 모든 작업을 처리합니다.
 * @param scraperFns 실행할 비동기 함수 배열 (각 함수는 Promise<void>를 반환해야 함)
 * @param batchSize 동시에 실행할 함수 개수
 * @param delayMs 각 함수 실행 전 대기할 시간(밀리초)
 * @returns 모든 작업이 끝나면 resolve되는 Promise
 */
// export default async function runScrapersInBatches(
//   scraperFns: (() => Promise<void>)[],
//   batchSize: number,
//   delayMs: number
// ): Promise<void> {
//   let idx = 0;
//   while (idx < scraperFns.length) {
//     const batch = scraperFns.slice(idx, idx + batchSize);
//     await Promise.all(
//       batch.map(async (fn, i) => {
//         if (i > 0) await delay(delayMs); // 첫 번째는 바로 실행, 나머지는 딜레이
//         return fn();
//       })
//     );
//     idx += batchSize;
//   }
// }
/**
 * 지정한 ms(밀리초)만큼 비동기적으로 대기하는 함수
 * @param ms 대기할 시간(밀리초)
 * @returns 지정한 시간 후 resolve되는 Promise
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

import { logErrorAndNotify } from '../utils/log-error-and-notify';

function logErrorAndContinue(err: any) {
  logErrorAndNotify('[batch-runner] 작업 에러', err);
}

/**
 * (신규) semaphore 방식으로 최대 batchSize개만 동시 실행하며,
 * 각 작업이 끝난 후 delayMs만큼 대기 후 다음 작업을 시작합니다.
 * @param scraperFns 실행할 비동기 함수 배열 (각 함수는 Promise<void>를 반환해야 함)
 * @param batchSize 동시에 실행할 함수 개수(예: 3)
 * @param delayMs 각 작업 종료 후 대기할 시간(밀리초, 예: 5000)
 * @returns 모든 작업이 끝나면 resolve되는 Promise
 * @example
 *   await runScrapersWithSemaphore(scraperFns, 3, 5000);
 */
export default async function runScrapersWithSemaphore(
  scraperFns: (() => Promise<void>)[],
  batchSize: number,
  delayMs: number
): Promise<void> {
  let idx = 0;
  let running = 0;
  return new Promise<void>((resolve) => {
    let finished = 0;
    const total = scraperFns.length;

    function next() {
      if (finished === total) return resolve();
      while (running < batchSize && idx < total) {
        running++;
        const fn = scraperFns[idx++];
        fn()
          .catch(logErrorAndContinue) // 에러 무시하고 로그만 남김
          .finally(async () => {
            running--;
            finished++;
            await delay(delayMs);
            next();
          });
      }
    }
    next();
  });
}
