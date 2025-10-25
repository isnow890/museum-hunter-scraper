import { LOG_PREFIX_4 } from '../core';
import { ScraperCore } from '../core/scraper-core';
import { CommonReturnType } from '../types/common-return.types';
import ScrapResultType from '../types/scrap-result.types';
import { formatOperatingTime } from '../utils/format-date';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { measureExecutionTime } from '../utils/measure-execution-time';
// import { logger } from '../utils/logger';

//국립민속박물관 어린이박물관
//placeNo 4

export default async function getNationalFolkMuseumReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const scraper = new NationalFolkMuseumScraper();
    const result = await scraper.scrape();
    return {
      result: {
        placeNo: 4,
        data: [{ seq: 1, reservations: result }],
      },
      logPrefix: LOG_PREFIX_4,
    };
  }, LOG_PREFIX_4);
}
//국립민속박물관 어린이 박물관
//placeNo 4
//seq 1
class NationalFolkMuseumScraper extends ScraperCore {
  async scrape(): Promise<CommonReturnType[]> {
    const results: CommonReturnType[] = [];
    await this.init();
    await this.page.goto(
      'https://www.nfm.go.kr/kids/nfmkid/exhibition/selectReserveView.do'
    );
    // table이 로드될 때까지 대기 (적절한 selector로 변경)
    await this.page.waitForSelector('div#resevationCalendar');

    const possibleDates = await this.page.$$('td');
    try {
      for (const td of possibleDates) {
        let isPossible = false;
        try {
          isPossible = await td.$eval('a', (el) =>
            el.classList.contains('possible')
          );
        } catch {
          // a 태그가 없는 경우
          isPossible = false;
        }

        if (!isPossible) continue;

        try {
          await td.click();
          const day = await td.$eval('a', (el) => el.textContent?.trim() ?? '');

          await this.page.waitForSelector('ul.info');

          const info = await this.page.$$('ul.info > li');

          const yearAndMonth = await this.page.$eval(
            '#resevationCalendar > div > div > strong',
            (el) => el.textContent?.trim() ?? ''
          );
          for (const item of info) {
            try {
              // const link = await item.$('li > a'); //1회
              // const turn = await item.$('li > a > span.turn');//회차
              const time = await item.$('a > span.time'); //시간
              const personnel = await item.$('a > span.personnel'); //인원
              const bookYn = await item.$('a > span.book'); //예약가능
              // const isEnd = await link?.evaluate((el) =>
              //   el.classList.contains('end')
              // );
              // const linkText = await link?.textContent();
              // const turnText =
              //   (await turn?.evaluate((el) => el.textContent?.trim() ?? '')) ??
              //   '';

              const timeText = ((await time?.textContent()) ?? '').trim();
              (await time?.evaluate((el) => el.textContent?.trim() ?? '')) ??
                '';
              const personnelText =
                (await personnel?.textContent())?.trim() ?? '';
              const canReservation = await bookYn
                ?.evaluate((el) => el.textContent?.trim() === '예약가능')
                .catch(() => false);

              const reservationData = {
                reservationDate:
                  NationalFolkMuseumScraper.formatReservationDate(
                    yearAndMonth,
                    day
                  ),
                operatingTime: formatOperatingTime(timeText),
                maxCapacity: personnelText,
                canReservation: canReservation ?? false,
              };
              // logger.info(
              //   `${LOG_PREFIX} 예약 데이터: ${JSON.stringify(reservationData)}`
              // );
              results.push(reservationData);
            } catch (err) {
              logErrorAndNotify(`${LOG_PREFIX_4} timeSlot 처리 중 에러:`, err);
            }
          }
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_4} 날짜 처리 중 에러:`, err);
          continue;
        }
      }
    } finally {
      await this.close();

    }

    return results;
  }

  private static formatReservationDate(
    yearAndMonth: string,
    day: string
  ): string {
    // "2025년 05월"에서 년, 월 추출 (정규식 없이)
    let year = '';
    let month = '';
    const yearIdx = yearAndMonth.indexOf('년');
    const monthIdx = yearAndMonth.indexOf('월');
    if (yearIdx !== -1 && monthIdx !== -1) {
      year = yearAndMonth.slice(0, yearIdx).trim();
      month = yearAndMonth.slice(yearIdx + 1, monthIdx).trim();
      if (month.length === 1) month = '0' + month;
    }
    const dayStr = day.padStart(2, '0');
    return `${year}${month}${dayStr}`;
  }
}
