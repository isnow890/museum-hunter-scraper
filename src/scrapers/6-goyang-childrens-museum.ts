import { LOG_PREFIX_6 } from '../core/const-log-prefix.js';
import { ScraperCore } from '../core/scraper-core.js';
import { CommonReturnType } from '../types/common-return.types.js';
import ScrapResultType from '../types/scrap-result.types.js';
// import { logger } from '../utils/logger.js';
import { logErrorAndNotify } from '../utils/log-error-and-notify.js';
import { measureExecutionTime } from '../utils/measure-execution-time.js';

//고양 어린이 박물관
//placeNo 6
//seq 1

export default async function getGoyangChildrenMuseumReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
  const scraper = new GoyangChildrenMuseumScraper();
  const reservations = await scraper.scrape();
  return {
    result: {
      placeNo: 6,
      data: [
        {
          seq: 1,
        reservations,
      },
    ],
    },
      logPrefix: LOG_PREFIX_6,
    };
  }, LOG_PREFIX_6);
}

//고양 어린이 박물관
class GoyangChildrenMuseumScraper extends ScraperCore {
  async scrape(): Promise<CommonReturnType[]> {
    await this.init();
    const results: CommonReturnType[] = [];
    try {
      // 로그인
      const id = process.env.GOYANG_ID!;
      const password = process.env.GOYANG_PASSWORD!;
      await this.login(id, password);
      // 오늘 날짜(td.ca_today a)가 있으면 클릭
      // const todayAnchor = await this.page.$('td.ca_today a');
      // if (todayAnchor) {
      //   await todayAnchor.click();
      //   await this.page.waitForTimeout(500); // 클릭 후 잠깐 대기
      // }
      // 2개월치 데이터 수집
      for (let month = 0; month < 2; month++) {
        // 현재 달의 예약 가능한 날짜들 찾기
        await this.page.waitForSelector('td.ca_ing a');
        const availableDates = await this.page.$$('td.ca_ing a');

        for (const date of availableDates) {
          try {
            // 날짜 클릭
            await date.click();
            // await this.page.waitForTimeout(500); // 시간표 로딩 대기

            // 해당 날짜의 두 시간대(10시, 14시) 정보 수집
            await this.page.waitForSelector('#step01_ulTime li a');
            const timeSlots = await this.page.$$('#step01_ulTime li a');

            for (const timeSlot of timeSlots) {
              try {
                // 시간대 클릭
                await timeSlot.click();
                // await this.page.waitForTimeout(500);

                // 날짜와 시간 정보
                // const dateText = await timeSlot.$eval(
                //   'span.date',
                //   (el: Element) => el.textContent?.trim() ?? ''
                // );

                // 잔여석 정보
                await this.page.waitForSelector('#step01_ulSeatSpace li em');
                const remainingSeats = await this.page.$eval(
                  '#step01_ulSeatSpace li em',
                  (el: Element) => el.textContent?.trim() ?? ''
                );
                const remainingSeatsNum = Number(
                  remainingSeats.replace(' 명', '')
                );

                const strong = await this.page.$('strong#strongDateTimeTxt');

                const infoText = (await strong?.textContent())?.trim() ?? '';

                // infoText 예시: "2025.05.08 (목) 1회차 10:00 ~ 13:30"
                // 날짜 추출 (yyyyMMdd)
                let reservationDate = '';
                let timeRange = '';
                if (infoText) {
                  const parts = infoText.split(' ');
                  // parts[0]: "2025.05.08"
                  if (parts.length > 0) {
                    reservationDate = parts[0].replace(/\./g, '');
                  }
                  // 시간대 추출 (10:00 ~ 13:30)
                  // infoText 전체에서 정규식으로 추출
                  const match = infoText.match(
                    /(\d{2}:\d{2}\s*~\s*\d{2}:\d{2})/
                  );
                  if (match) {
                    timeRange = match[1];
                  }
                }

                // logger.info(
                //   `${LOG_PREFIX} 날짜: ${infoText}, 잔여석: ${remainingSeats}`
                // );

                const pushData = {
                  operatingTime: timeRange,
                  maxCapacity: '잔여 ' + remainingSeats,
                  canReservation: remainingSeatsNum > 0,
                  reservationDate: reservationDate,
                };
                // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(pushData)}`);
                results.push(pushData);
              } catch (ex) {
                logErrorAndNotify(
                  `${LOG_PREFIX_6} timeSlot 처리 중 오류 발생:`,
                  ex
                );
                continue;
              }
            }
          } catch (ex) {
            logErrorAndNotify(`${LOG_PREFIX_6} 날짜 처리 중 오류 발생:`, ex);
            continue;
          }
        }

        if (month < 1) {
          try {
            // 다음 달 버튼 클릭
            await this.page.waitForSelector('.date_next.month_next', {
              timeout: 10000,
            });
            const nextMonthButton = await this.page.$('.date_next.month_next');
            if (nextMonthButton) {
              await nextMonthButton.click();
              await this.page.waitForTimeout(5000); // 달력 로딩 대기
            }
          } catch {
            // logErrorAndNotify(`${LOG_PREFIX} 다음 달 이동 중 오류 발생:`, ex);
            break;
          }
        }
      }
      return results;
    } finally {
      await this.close();
    }
  }
  // 로그인 과정을 별도 메서드로 분리
  private async login(id: string, password: string): Promise<void> {
    await this.page.goto('https://www.goyangcm.or.kr/product/ticketguide');
    await this.page.getByRole('link', { name: '개인예매(20인 미만)' }).click();
    await this.page.getByRole('textbox', { name: '아이디' }).click();
    await this.page.getByRole('textbox', { name: '아이디' }).fill(id);
    await this.page.getByRole('textbox', { name: '아이디' }).press('Tab');
    await this.page.getByRole('textbox', { name: '비밀번호' }).fill(password);
    await this.page.getByRole('textbox', { name: '비밀번호' }).press('Enter');

    // await this.page
    //   .getByRole('button', { name: '로그인', exact: true })
    //   .click();
    await this.page.waitForTimeout(3000);
    await this.page.getByRole('link', { name: '확인' }).click();
  }
  /**
   * dateText에서 '10:00 ~ 13:30'과 같은 시간대만 추출
   */
  private extractOperatingTime(dateText: string): string {
    const lines = dateText.split('\n').map((line) => line.trim());
    return lines.find((line) => line.includes('~')) ?? '';
  }
}
