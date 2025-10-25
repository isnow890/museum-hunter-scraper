import 'dotenv/config';
import { ScraperCore } from '../core/scraper-core.js';
import { WarmemoApiResponse } from '../types/3-war-memorial-of-korea-childrens-museum.types.js';
import { CommonReturnType } from '../types/common-return.types.js';
// import { logger } from '../utils/logger.js';
import { logErrorAndNotify } from '../utils/log-error-and-notify.js';
import { LOG_PREFIX_3 } from '../core/const-log-prefix.js';
import { measureExecutionTime } from '../utils/measure-execution-time.js';
import ScrapResultType from '../types/scrap-result.types.js';

//전쟁기념관 어린이박물관
//placeNo 3
//seq 1

export default async function getWarmemoReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const scraper = new WarmemoScraper();
    const result = await scraper.scrape();
    return {
      result: {
        placeNo: 3,
        data: [
          {
            seq: 1,
            reservations: result,
          },
        ],
      },
      logPrefix: LOG_PREFIX_3,
    };
  }, LOG_PREFIX_3);
}

class WarmemoScraper extends ScraperCore {
  async scrape(): Promise<CommonReturnType[]> {
    try {
      await this.init();
      const results: CommonReturnType[] = [];

      const naverId = process.env.NAVER_ID!;
      const naverPw = process.env.NAVER_PW!;
      await this.login(naverId, naverPw);
      await this.page.goto(
        'https://www.warmemo.or.kr:8443/Kids/K20000/K20200/bookingStep1?p_type=P5'
      );

      // 오늘부터 한 달 후까지 반복
      const today = new Date();
      for (let i = 0; i < 30; i++) {
        const d = new Date(today);
        d.setDate(today.getDate() + i);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const searchDate = `${yyyy}${mm}${dd}`;
        try {
          const response = await this.context.request.post(
            'https://www.warmemo.or.kr:8443/currentGoodsTurnList.do',
            {
              form: {
                goods_num: '9',
                search_date: searchDate,
              },
            }
          );
          const data: WarmemoApiResponse = await response.json();

          // logger.info(
          //   `${LOG_PREFIX} =========search_date is ${searchDate}========`
          // );
          data.RESULT_DATA.map((item) => {
            try {
              const reservationInfo = {
                reservationDate: `${searchDate.slice(0, 4)}${searchDate.slice(4, 6)}${searchDate.slice(6, 8)}`,
                operatingTime: item.START_TIME + ' ~ ' + item.END_TIME,
                maxCapacity: `${item.MAX_CNT - item.ORDER_CNT}/${item.MAX_CNT}`,
                canReservation: item.IS_CLOSE === 'N',
              };
              // logger.info(
              //   `${LOG_PREFIX} 예약 정보: ${JSON.stringify(reservationInfo)}`
              // );
              results.push(reservationInfo);
            } catch (err) {
              logErrorAndNotify(`${LOG_PREFIX_3} item 처리 중 에러:`, err);
            }
          });

          // logger.info(`${LOG_PREFIX} ${searchDate}, ${JSON.stringify(data)}`);
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_3} ${searchDate} 처리 중 에러:`, err);
          // 에러 발생 시 해당 날짜만 스킵하고 다음 날짜로 진행
        }
      }

      return results;
    } finally {
      await this.close();
    }
  }
  // 네이버 로그인 과정을 별도 메서드로 분리
  private async login(naverId: string, naverPw: string): Promise<void> {
    await this.page.goto('https://www.warmemo.or.kr:8443/Kids/index');
    await this.page.getByRole('link', { name: '로그인' }).click();
    const page1Promise = this.page.waitForEvent('popup');
    await this.page
      .getByRole('link', { name: '네이버 계정으로 로그인' })
      .click();
    const naverLoginPage = await page1Promise;
    await naverLoginPage
      .getByRole('textbox', { name: '아이디 또는 전화번호' })
      .fill(naverId);
    await naverLoginPage
      .getByRole('textbox', { name: '아이디 또는 전화번호' })
      .press('Tab');
    await naverLoginPage
      .getByRole('textbox', { name: '비밀번호' })
      .fill(naverPw);
    await new Promise((res) => setTimeout(res, 3000)); // 3초 대기
    await naverLoginPage
      .getByRole('button', { name: '로그인', exact: true })
      .click();
    await new Promise((res) => setTimeout(res, 3000)); // 3초 대기

    await naverLoginPage
      .getByRole('link', { name: '등록', exact: true })
      .click();
    await new Promise((res) => setTimeout(res, 3000)); // 3초 대기
    await naverLoginPage.close();
  }
}
