import { ScraperCore } from '../core/scraper-core';
import { PlaceScrapRequest } from '../types/place-scrape-request.types';
import { NowonCosmosScienceCenterItem } from '../types/18-nowon-cosmos-science-center.types';
import formatDate from '../utils/format-date';
import 'dotenv/config';
import { CommonReturnType } from '../types/common-return.types';
// import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_18 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//노원천문우주과학관
//placeNo 18

//placeNo 18
export default async function getNowonSpaceCenterReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const results: PlaceScrapRequest = {
      placeNo: 18,
      data: [],
    };

    // 상설전시
    const result1 = await scrapeSection(46, 1740761798940, 1);
    results.data.push(result1);

    // 야간관측
    const result2 = await scrapeSection(47, 1746678939222, 3);
    results.data.push(result2);

    return { result: results, logPrefix: LOG_PREFIX_18 };
  }, LOG_PREFIX_18);
}

async function scrapeSection(
  fCinNo: number,
  underBarNo: number,
  seq: number
): Promise<{ seq: number; reservations: CommonReturnType[] }> {
  const scraper = new NowonSpaceCenterScraper(fCinNo, underBarNo);
  const reservations = await scraper.scrape();
  return { seq, reservations };
}

//노원천문우주과학관
class NowonSpaceCenterScraper extends ScraperCore {
  private fCinNo: number;
  private underBarNo: number;
  constructor(fCinNo: number, underBarNo: number) {
    super();
    this.fCinNo = fCinNo;
    this.underBarNo = underBarNo;
  }

  async scrape(): Promise<CommonReturnType[]> {
    try {
      await this.login();
      const results: CommonReturnType[] = [];
      const { startDate, endDate } = getDateRange();
      const url = `https://www.nowoncosmos.or.kr/calendar_school.php?f_cal_code=1&f_cal_type=0&f_cin_no=${this.fCinNo}&start=${startDate}&end=${endDate}&_=${this.underBarNo}`;
      // logger.info(`${LOG_PREFIX} url: ${url}`);
      const idData: NowonCosmosScienceCenterItem[] =
        await this.fetchCalendarData(url);

      for (const item of idData.filter((item) => item.closing === 0)) {
        try {
          const dayResults = await this.scrapeDay(item);
          results.push(...dayResults);
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_18} item 처리 중 에러:`, err);
          continue;
        }
      }
      return results;
    } finally {
      await this.close();
    }
  }

  private async login(): Promise<void> {
    const id = process.env.NOWON_ID!;
    const password = process.env.NOWON_PASSWORD!;
    await this.init(true);
    await this.page.goto('https://www.nowoncosmos.or.kr/bbs/login.php');
    await this.page.getByRole('textbox', { name: '아이디 필수' }).click();
    await this.page.getByRole('textbox', { name: '아이디 필수' }).fill(id);
    await this.page.getByRole('textbox', { name: '아이디 필수' }).press('Tab');
    await this.page
      .getByRole('textbox', { name: '비밀번호 필수' })
      .fill(password);
    await this.page.locator('input[type="submit"]').click();
  }

  private async fetchCalendarData(
    url: string
  ): Promise<NowonCosmosScienceCenterItem[]> {
    const response = await this.context.request.post(url, {});
    return await response.json();
  }

  private async scrapeDay(
    item: NowonCosmosScienceCenterItem
  ): Promise<CommonReturnType[]> {
    const results: CommonReturnType[] = [];
    const detailUrl = `https://nowoncosmos.or.kr/m_payment_step1.html?cal=${item.id}`;
    await this.page.goto(detailUrl);
    await this.page.waitForSelector('#time_table');
    const timeTable = await this.page.$('#time_table');
    const timeSlots = await timeTable?.$$('tr');
    const startTimes = await timeSlots?.[1].$$eval('th', (elements) =>
      elements.slice(1).map((el) => el.textContent?.trim())
    );
    const reservationStatus = await timeSlots?.[2].$$eval('td', (elements) =>
      elements.slice(2).map((el) => el.textContent?.trim())
    );
    // logger.info(`${LOG_PREFIX} 일자: ${item.start.split(' ')[0]}`);
    for (let i = 0; i < (startTimes?.length ?? 0); i++) {
      if (startTimes && reservationStatus) {
        const [current, total] = reservationStatus[i]!.split('/');
        const rest: number = parseInt(total) - parseInt(current);
        const pushData = {
          reservationDate: item.start.split(' ')[0].replaceAll('-', ''),
          operatingTime: startTimes[i] || '',
          maxCapacity: rest + '/' + total,
          canReservation: parseInt(current) < parseInt(total),
        };
        // logger.info(
        //   `${LOG_PREFIX} 시간: ${startTimes[i]}, 현재인원: ${current}/${total}, 예약가능여부: ${parseInt(current) < parseInt(total)}`
        // );
        // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(pushData)}`);
        results.push(pushData);
      }
    }
    return results;
  }
}

function getDateRange(): { startDate: string; endDate: string } {
  const d = new Date();
  const startDate = formatDate(d, '-');
  const endDate = formatDate(new Date(d.setMonth(d.getMonth() + 2)), '-');
  return { startDate, endDate };
}
