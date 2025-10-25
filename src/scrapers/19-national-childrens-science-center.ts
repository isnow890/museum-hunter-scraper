//국립어린이과학관
//placeNo 19

import { LOG_PREFIX_19 } from '../core/const-log-prefix.js';
import { ScraperCore } from '../core/scraper-core.js';
import { CommonReturnType } from '../types/common-return.types.js';
import { PlaceScrapRequest } from '../types/place-scrape-request.types.js';
import ScrapResultType from '../types/scrap-result.types.js';
import formatDate from '../utils/format-date.js';
import { logErrorAndNotify } from '../utils/log-error-and-notify.js';
import { measureExecutionTime } from '../utils/measure-execution-time.js';
// import { logger } from '../utils/logger.js';

//국립어린이과학관
//placeNo 19

//placeNo
export default async function getNationalSpaceCenterReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
  const results: PlaceScrapRequest = {
    placeNo: 19,
    data: [],
  };
  //seq 1
  const scraper = new NationalSpaceCenterScraper('개인|상설전시관|');
  const result1 = await scraper.scrape();
  results.data.push({
    seq: 1,
    reservations: result1,
  });

  //seq 2
  const scraper2 = new NationalSpaceCenterScraper('개인|천문우주|천체투영관');
  const result2 = await scraper2.scrape();

  results.data.push({
    seq: 2,
    reservations: result2,
  });
  //seq 3
  const scraper3 = new NationalSpaceCenterScraper('개인|4D영상관|');
  const result3 = await scraper3.scrape();
  results.data.push({
    seq: 3,
    reservations: result3,
  });

    return { result: results, logPrefix: LOG_PREFIX_19 };
  }, LOG_PREFIX_19);
}

class NationalSpaceCenterScraper extends ScraperCore {
  private subjectArea: string;

  constructor(subjectArea: string) {
    super();
    this.subjectArea = subjectArea;
  }

  async scrape(): Promise<CommonReturnType[]> {
    try {
      const results: CommonReturnType[] = [];
      const { startDate, endDate } = this.getDateRange();

      await this.init();

      for (
        let date = new Date(startDate);
        date <= endDate;
        date.setDate(date.getDate() + 1)
      ) {
        const formattedDate = formatDate(date, '-');
        const dayResults = await this.fetchAndParseDate(formattedDate);
        results.push(...dayResults);
      }
      return results;
    } finally {
      await this.close();
    }
  }

  // 날짜 범위 계산 메서드
  private getDateRange(): { startDate: Date; endDate: Date } {
    const currentDate = new Date();
    const startDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      currentDate.getDate()
    );
    const endDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      currentDate.getDate() + 30
    );
    return { startDate, endDate };
  }

  // 날짜별 데이터 요청 및 option 파싱
  private async fetchAndParseDate(
    formattedDate: string
  ): Promise<CommonReturnType[]> {
    const results: CommonReturnType[] = [];
    const url = `https://w2.applyto.kr/100_CSC/00_subscribe2_PE_exhibD_ajax.asp?f_action=ajax_group_time_list1&School_id=505355&inning=2019-01&subject_area=${this.subjectArea}&subject_date=${formattedDate}`;
    try {
      await this.page.goto('about:blank');
      const response = await this.page.request.post(url);
      const html = await response.text();
      if (!html || typeof html !== 'string' || html.trim() === '') {
        // logger.info(`${LOG_PREFIX} ${formattedDate}: 데이터 없음 - 스킵`);
        return [];
      }
      await this.page.setContent(html);
      // 모든 option 태그 선택
      const options = await this.page.$$('option');
      for (const option of options) {
        try {
          const pushData = await this.parseOption(option, formattedDate);
          if (pushData) {
            // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(pushData)}`);
            results.push(pushData);
          }
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_19} option 처리 중 에러:`, err);
          continue;
        }
      }
    } catch (err) {
      logErrorAndNotify(
        `${LOG_PREFIX_19} ${formattedDate} 데이터 조회 중 오류:`,
        err
      );
    }
    return results;
  }

  // option 태그 하나 파싱
  private async parseOption(
    option: any,
    formattedDate: string
  ): Promise<CommonReturnType | null> {
    const text = (await option.textContent()) || '';
    // 잔여석 정보 추출
    const remaining = text.split('[잔여: ')[1]?.split(']')[0];
    if (!remaining) return null;
    // 시간 정보 추출
    const time = text.split(' ')[0];
    if (!time) return null;
    return {
      reservationDate: formattedDate.replaceAll('-', ''),
      operatingTime: time,
      maxCapacity: '잔여 ' + remaining,
      canReservation: parseInt(remaining) > 0,
    };
  }
}
