import { ScraperCore } from '../core/scraper-core';
import axios from 'axios';
import { CommonReturnType } from '../types/common-return.types';
// import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_7 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//서울상상나라
//placeNo 7
//seq 1

export default async function getSeoulChildrensMuseumData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const scraper = new SeoulChildrensMuseumScraper();
    const result = await scraper.scrape();
  return {
    result: {
      placeNo: 7,
      data: [
        {
          seq: 1,
          reservations: result,
        },
      ],
    },
      logPrefix: LOG_PREFIX_7,
    };
  }, LOG_PREFIX_7);
}

class SeoulChildrensMuseumScraper extends ScraperCore {
  async scrape(): Promise<CommonReturnType[]> {
    try {
      await this.init();
      const results: CommonReturnType[] = [];
      const startDate = new Date();
      const endDate = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate() + 30
      );

      for (
        let date = new Date(startDate);
        date <= endDate;
        date.setDate(date.getDate() + 1)
      ) {
        const dateStr =
          date.getFullYear().toString() +
          String(date.getMonth() + 1).padStart(2, '0') +
          String(date.getDate()).padStart(2, '0');

        try {
          const html = await fetchReservationHtml(
            date.toISOString().slice(0, 10)
          );
          if (!html) {
            // logger.info(`${LOG_PREFIX} ${dateStr}: 데이터 없음 - 스킵`);
            continue;
          }

          const wrappedHtml = `<html><body><table>${html}</table></body></html>`;
          await this.page.setContent(wrappedHtml.replace(/\t|\n/g, ''));
          const dayResults = await this.parseReservationTable(dateStr);
          if (dayResults.length === 0) {
            // logger.info(`${LOG_PREFIX} ${dateStr}: 예약 가능한 데이터 없음`);
            // results.push({
            //   reservationDate: `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}`,
            //   operatingTime: '-',
            //   maxCapacity: '마감',
            //   canReservation: false,
            // });
          }
          results.push(...dayResults);
          await this.page.waitForTimeout(500); // 부하 방지
        } catch (e) {
          logErrorAndNotify(`${LOG_PREFIX_7} ${dateStr} 스크래핑 중 오류:`, e);
          continue;
        }
      }
      return results;
    } finally {
      await this.close();
    }
  }

  // 테이블 파싱 및 예약 데이터 추출
  private async parseReservationTable(
    dateStr: string
  ): Promise<CommonReturnType[]> {
    const results: CommonReturnType[] = [];
    const trs = await this.page.$$('tr');
    for (const tr of trs) {
      try {
        const tds = await tr.$$('td');
        if (tds.length < 3) continue;
        // const sequence = await tds[0].innerText();
        const time = (await tds[1].innerText()).replace(/\s/g, '');
        const peopleText = await getPeopleText(tds[2]);
        const { peopleCount, canReservation } = parsePeopleText(peopleText);
        const result: CommonReturnType = {
          reservationDate: dateStr,
          //reservationDate: `${dateStr.slice(0, 4)}${dateStr.slice(4, 6)}${dateStr.slice(6, 8)}`,
          operatingTime: time,
          maxCapacity: '잔여 ' + peopleCount,
          canReservation,
        };
        // logger.info(`${LOG_PREFIX} ${sequence}회차 ${time} ${peopleText}`);
        // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(result)}`);
        results.push(result);
      } catch (err) {
        logErrorAndNotify(`${LOG_PREFIX_7} tr 처리 중 에러:`, err);
        continue;
      }
    }
    return results;
  }
}

// 날짜별 예약 HTML 요청
async function fetchReservationHtml(dateStr: string): Promise<string | null> {
  try {
    // logger.info(`${LOG_PREFIX} ${dateStr}`);
    const response = await axios.post(
      'https://www.seoulchildrensmuseum.org/reservation/timeList.do',
      new URLSearchParams({ inDate: dateStr }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    const html = response.data;
    if (!html || typeof html !== 'string' || html.trim() === '') {
      return null;
    }
    return html;
  } catch (e) {
    logErrorAndNotify(`${LOG_PREFIX_7} ${dateStr} HTML 요청 중 오류:`, e);
    return null;
  }
}

// td에서 인원 텍스트 추출
async function getPeopleText(td: any): Promise<string> {
  try {
    return await td.$eval('p', (el: Element) => el.textContent?.trim() || '');
  } catch {
    return '';
  }
}

// 인원 텍스트 파싱
function parsePeopleText(peopleText: string): {
  peopleCount: string;
  canReservation: boolean;
} {
  let peopleCount = '0';
  let canReservation = false;
  if (peopleText.includes('명')) {
    peopleCount = peopleText.replace('명', '').replace(/[^0-9]/g, '');
    canReservation = peopleCount !== '0';
  } else if (peopleText.includes('마감')) {
    peopleCount = '0';
    canReservation = false;
  }
  return { peopleCount, canReservation };
}
