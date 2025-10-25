import { ElementHandle } from 'playwright';
import { CommonReturnType } from '../types/common-return.types';
// import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { formatOperatingTime } from '../utils/format-date';
import { LOG_PREFIX_1 } from '../core/const-log-prefix';
import { ScraperCore } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//국회어린이박물관
//placeNo 1
//seq 1

export default async function getNationalAssemblyChildrenData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const scraper = new NationalAssemblyChildrenScraper();
    const result = await scraper.scrape();

    return {
      result: {
        placeNo: 1,
        data: [
          {
            seq: 1,
            reservations: result,
          },
        ],
      },
      logPrefix: LOG_PREFIX_1,
    };
  }, LOG_PREFIX_1);
}

class NationalAssemblyChildrenScraper extends ScraperCore {
  async scrape(): Promise<CommonReturnType[]> {
    const results: CommonReturnType[] = [];

    try {
      await this.init(true); // 모바일 환경 적용
      await this.page.goto(
        'https://reservation.assembly.go.kr/reserve/contents/booking/contentsView.do?sn=K20222348999404&menuNo=2200023'
      );
      await this.page.waitForSelector('#calendar');

      const rows = await this.page.$$('#calendar tbody tr');
      for (const row of rows) {
        const cells = await row.$$('td');
        for (const cell of cells) {
          const dateId = await cell.getAttribute('id');
          if (dateId && dateId.startsWith('cal_')) {
            const date = dateId.replace('cal_', '');
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const day = String(today.getDate()).padStart(2, '0');
            const todayStr = `${year}${month}${day}`;

            if (date < todayStr) continue;

            try {
              const button = await cell.$('button');
              if (!button) continue;
              await cell.click();
              const title = (await button.getAttribute('title')) || '';
              // const canReservation = title.includes('예약가능') ? true : false;

              if (!title.includes('예약가능') && !title.includes('예약마감')) {
                continue;
              }

              // 날짜 셀 클릭하여 회차 정보 테이블 노출
              await cell.hover();
              await this.page.waitForTimeout(1000);

              // 회차 정보 테이블 탐색 (id 우선, 없으면 caption fallback)
              let table = await this.page.$('#mobileTable');
              if (!table) {
                table = await this.page.$(
                  'table:has(caption:has-text("행사 시간(회차) 정보"))'
                );
              }
              let trs: ElementHandle<Element>[] = [];
              if (table) {
                trs = await table.$$('tbody tr');
              }

              for (const tr of trs) {
                const tds = await tr.$$('td');
                if (tds.length >= 5) {
                  let maxCapacity: string = '';
                  // const session = await tds[0].innerText();
                  let operatingTime = await tds[1].innerText();
                  // "15:00~16:20" -> "15:00 ~ 16:20"로 변환
                  if (operatingTime.includes('~')) {
                    operatingTime = formatOperatingTime(operatingTime);
                  }
                  const remaining = await tds[2].innerText();
                  const capacity = await tds[3].innerText();
                  const reservationStatus = await tds[4].innerText();
                  let canReservationOne = reservationStatus !== '예약마감';

                  if (title.includes('예약마감')) {
                    canReservationOne = false;
                  }

                  maxCapacity = canReservationOne
                    ? remaining + '/' + capacity
                    : '예약마감';
                  // 날짜별 대표 정보 콘솔 출력
                  // logger.info(
                  //   `${LOG_PREFIX} 날짜별 대표 정보: ${JSON.stringify({
                  //     date,
                  //     operatingTime,
                  //     maxCapacity,
                  //     canReservationOne,
                  //   })}`
                  // );

                  results.push({
                    operatingTime,
                    maxCapacity,
                    canReservation: canReservationOne,
                    reservationDate: date,
                  });
                  // 회차별 정보 콘솔 출력
                  // logger.info(
                  //   `${LOG_PREFIX} 회차 정보: ${JSON.stringify({
                  //     session,
                  //     time,
                  //     remaining,
                  //     capacity,
                  //     reservationStatus,
                  //   })}`
                  // );
                }
              }
            } catch (err) {
              logErrorAndNotify(`${LOG_PREFIX_1} 셀 처리 중 에러:`, err);
              continue;
            }
          }
        }
      }
      await this.close();
    } catch (err) {
      logErrorAndNotify(`${LOG_PREFIX_1} 스크래핑 전체 에러:`, err);
    } finally {
      await this.close();
    }
    return results;
  }
}
