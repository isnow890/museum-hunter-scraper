// 네이버 예약 공통 스크래퍼 모듈
// 네이버 플레이스 예약 버튼을 클릭하고, 날짜별 예약 가능 시간 및 잔여석 정보를 수집하는 로직을 포함한다.

import { ScraperCore } from './scraper-core';
import { PlaceScrapRequest } from '../types/place-scrape-request.types';
import { NaverReservationTarget } from '../types/naver-reservation-target.types';
import { CommonReturnType } from '../types/common-return.types';
import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
const LOG_PREFIX = '[naver-reservation-common.ts]';

/**
 * 여러 예약 타겟(장소)에 대해 예약 정보를 수집하는 함수
 * @param targets ReserveTarget[] - 예약 대상 정보 배열
 * @returns ReservationSectionType[] - 각 장소별 예약 정보 배열
 */
export default async function scrapeNaverReservationTargets(
  placeNo: number,
  targets: NaverReservationTarget[],
  reservationButtonName: string,
  logPrefix: string
): Promise<PlaceScrapRequest> {
  const results: PlaceScrapRequest = {
    placeNo,
    data: [],
  };
  for (const { url, buttonName, seq } of targets) {
    // 각 타겟별로 스크래퍼 인스턴스 생성 및 예약 정보 수집
    const scraper = new NaverReserveCommonScraper(
      url,
      buttonName,
      reservationButtonName,
      logPrefix
    );
    const reservations = await scraper.scrape();
    results.data.push({
      seq,
      reservations,
    });
  }
  return results;
}
/**
 * 네이버 예약 공통 스크래퍼 클래스
 * - 네이버 플레이스 예약 버튼 클릭
 * - 달력에서 예약 가능한 날짜/시간/잔여석 정보 수집
 */
class NaverReserveCommonScraper extends ScraperCore {
  private url: string;
  private reserveButtonName: string;
  private reservationButtonName: string;
  private logPrefix: string;

  /**
   * @param url 예약 페이지 URL
   * @param reserveButtonName 예약 버튼 이름(텍스트)
   * @param placeNo 장소 고유번호
   * @param seq 시퀀스(순번)
   */
  constructor(
    url: string,
    reserveButtonName: string,
    reservationButtonName: string,
    logPrefix: string
  ) {
    super();
    this.url = url;
    this.reserveButtonName = reserveButtonName;
    this.reservationButtonName = reservationButtonName;
    this.logPrefix = logPrefix;
  }

  /**
   * 실제 예약 정보 스크래핑 메서드
   * - 예약 버튼 클릭
   * - 달력에서 예약 가능한 날짜/시간/잔여석 정보 수집
   * @returns ReservationSectionType (현재는 빈 배열 반환, 실제 구현 필요)
   */
  async scrape(): Promise<CommonReturnType[]> {
    const results: CommonReturnType[] = [];
    try {
      logger.info(
        `${LOG_PREFIX} ${this.logPrefix} reserveButtonName: ${this.reserveButtonName}`
      );
      await this.init(); // playwright 등 브라우저 초기화
      await this.page.goto(this.url);
      await new Promise((res) => setTimeout(res, 3000)); // 3초 대기

      // await this.page
      //   .locator('iframe[title="Naver Place Entry"]')
      //   .contentFrame()
      //   .getByRole('button', { name: '예매' })
      //   .click();
      // 예약 버튼이 나타날 때까지 대기 후 클릭 (예매/예약 등)
      const reservationBtn = await this.page
        .locator('iframe[title="Naver Place Entry"]')
        .contentFrame()
        .getByRole('button', { name: this.reservationButtonName })
        .first();
      await reservationBtn.waitFor({ state: 'visible', timeout: 10000 });
      await reservationBtn.click();
      // await new Promise((res) => setTimeout(res, 3000)); // 3초 대기

      // 예약 버튼이 나타날 때까지 대기
      // 이 코드는 네이버 예약 페이지의 iframe 안에서, 지정한 예약 버튼 이름(this.reserveButtonName)과 정확히 일치하는 버튼을 찾는 부분입니다.
      // 1. 'iframe[title="Naver Place Entry"]'를 찾아서 해당 iframe 내부로 접근합니다.
      // 2. contentFrame()을 통해 iframe의 실제 DOM에 접근합니다.
      // 3. getByRole('button', { name: this.reserveButtonName, exact: true })를 사용해
      //    - 역할이 'button'이고
      //    - 버튼의 이름(텍스트)이 this.reserveButtonName과 정확히 일치하는
      //    버튼을 찾습니다.
      // 이 버튼이 실제로 예약을 진행할 때 클릭해야 하는 버튼입니다.
      // reserveButton이 실제로 생성될 때까지 기다려야 하므로, locator가 나타날 때까지 waitFor를 추가합니다.
      const reserveButtonLocator = this.page
        .locator('iframe[title="Naver Place Entry"]')
        .first();
      await reserveButtonLocator.waitFor({ state: 'visible', timeout: 10000 });
      const reserveButtonFrame = await reserveButtonLocator.contentFrame();
      // 버튼이 iframe 내부에 생성될 때까지 기다림
      const reserveButton = await reserveButtonFrame.getByRole('button', {
        name: this.reserveButtonName,
        exact: true,
      });
      await reserveButton.waitFor({ state: 'visible', timeout: 10000 });
      await reserveButton.waitFor({ state: 'visible', timeout: 10000 });
      await reserveButton.click();
      await new Promise((res) => setTimeout(res, 3000)); // 3초 대기

      // 예약 달력 iframe 접근
      const iframeElement = await this.page.waitForSelector(
        'iframe[title="Naver Place Entry"]'
      );
      const frame = await iframeElement.contentFrame();
      await frame?.waitForLoadState('networkidle');

      if (frame) {
        // 2개월치 예약 정보 반복 수집
        for (let month = 0; month < 2; month++) {
          // 예약 가능한 날짜 버튼 수집
          const dateButtons = await frame.$$(
            'button.calendar_date[aria-disabled="false"]'
          );
          if (dateButtons.length === 0) {
            // 더 이상 예약 가능한 날짜가 없으면 루프 종료
            break;
          }

          // 현재 달(년.월) 정보 추출
          const yearAndMonthText = await frame.$eval(
            'div.calendar_title',
            (el) => el.textContent?.trim() ?? ''
          );
          const yearText = yearAndMonthText.split('.')[0];
          const monthText = yearAndMonthText.split('.')[1];

          // 날짜별로 반복
          for (let i = 0; i < dateButtons.length; i++) {
            try {
              // 매번 최신의 예약 가능 날짜 버튼 목록 재조회
              const dateButtonsAvailable = await frame.$$(
                'button.calendar_date[aria-disabled="false"]'
              );
              const dateButton = dateButtonsAvailable[i];
              await dateButton.click();
              await frame.waitForTimeout(500);

              // 일(day) 정보 추출
              const day = await dateButton.$eval(
                'span.num',
                (el) => el.textContent?.trim() ?? ''
              );

              // 시간대 리스트 영역
              const timeList = await frame.$('.time_list.column_three');

              if (timeList) {
                const timeButtons = await timeList.$$('.btn_time');
                for (const button of timeButtons) {
                  try {
                    const fullText = await button.textContent();
                    const stockText = await button.$eval(
                      'span.stock',
                      (el) => el.textContent?.trim() ?? ''
                    );
                    const timeText = fullText?.replace(stockText, '').trim();
                    // logger.info(
                    //   `${LOG_PREFIX} Year:${yearText} Month:${monthText} Day:${day} Time:${timeText}, Stock:${stockText}`
                    // );
                    const pushData = {
                      operatingTime: timeText!,
                      maxCapacity: '잔여 ' + stockText!,
                      canReservation: true,
                      reservationDate: `${yearText}${monthText}${day}`,
                    };
                    // logger.info(
                    //   `${LOG_PREFIX} push: ${JSON.stringify(pushData)}`
                    // );
                    results.push(pushData);
                  } catch (err) {
                    logErrorAndNotify(
                      `${LOG_PREFIX} ${this.logPrefix} timeButton 처리 중 에러:`,
                      err
                    );
                    continue;
                  }
                }
              } else {
                // logger.info(
                //   `${LOG_PREFIX} Year:${yearText} Month:${monthText} Day:${day} 예약 가능한 시간 없음`
                // );
                const pushData = {
                  operatingTime: '-',
                  maxCapacity: '-/-',
                  canReservation: false,
                  reservationDate: `${yearText}${monthText}${day}`,
                };
                // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(pushData)}`);
                results.push(pushData);
              }
            } catch (err) {
              logErrorAndNotify(
                `${LOG_PREFIX} ${this.logPrefix} dateButton 처리 중 에러:`,
                err
              );
              continue;
            }
          }
          // 다음 달 이동 버튼 클릭
          const nextMonthBtn = await frame.$('button.btn_next:not(.disabled)');
          if (nextMonthBtn) {
            await nextMonthBtn.click();
            await frame.waitForTimeout(1000);
          } else {
            break;
          }
        }
      }
    } finally {
      await this.close();
    }
    return results;
  }
}
