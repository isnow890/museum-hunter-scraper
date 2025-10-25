import { ScraperCore } from '../core/scraper-core';
import { PlaceScrapRequest } from '../types/place-scrape-request.types';
import { SeoulCraftChildrensMuseumTarget } from '../types/5-seoul-craft-childrens-museum-target.types';
import { CommonReturnType } from '../types/common-return.types';
// import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_5 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//서울공예박물관 어린이박물관
//placeNo 5
//seq 1

export default async function scrapeCraftReserveTargets(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const baseUrl: string =
      'https://craftmuseum.seoul.go.kr/reserve/chimsm/exhibition';
    const results: PlaceScrapRequest = {
      placeNo: 5,
      data: [],
    };
    const targets: SeoulCraftChildrensMuseumTarget[] = [
      {
        url: `${baseUrl}/MNGM_C_000000000033`,
        exhibitionName: '2층',
        seq: 1,
      },

      {
        url: `${baseUrl}/MNGM_C_000000000034`,
        exhibitionName: '3층',
        seq: 2,
      },
    ];

    for (const target of targets) {
      try {
        const scraper = new CraftMuseumScraper(
          target.url,
          target.exhibitionName
        );
        const result = await scraper.scrape();
        results.data.push({
          seq: target.seq,
          reservations: result,
        });
      } catch (err) {
        logErrorAndNotify(`${LOG_PREFIX_5} target 처리 중 에러:`, err);
        continue;
      }
    }

    return { result: results, logPrefix: LOG_PREFIX_5 };
  }, LOG_PREFIX_5);
}

//서울공예박물관

class CraftMuseumScraper extends ScraperCore {
  private url: string;
  private exhibitionName: string;

  constructor(url: string, exhibitionName: string) {
    super();
    this.url = url;
    this.exhibitionName = exhibitionName;
  }

  async scrape(): Promise<CommonReturnType[]> {
    const results: CommonReturnType[] = [];

    try {
      await this.init();
      // 로그인 처리
      await this.login();

      // logger.info(`${LOG_PREFIX} 전시명 : ${this.exhibitionName}`);

      await this.page.goto(
        this.url
        //   'https://craftmuseum.seoul.go.kr/reserve/chimsm/exhibition/MNGM_C_000000000033'
      );

      await this.page.waitForSelector('table.calendar-table');

      const tds = await this.page.$$('table.calendar-table td');
      const nonEmptyTds = await Promise.all(
        tds.map(async (td) => {
          const text = await td.textContent();
          return text?.trim() ? td : null;
        })
      );
      const filteredTds = nonEmptyTds.filter(
        (td): td is NonNullable<typeof td> => td !== null
      );

      for (const td of filteredTds) {
        try {
          const button = await td.$('button');

          //일자
          const date = await button?.getAttribute('data-date');

          const div = await td.$('div');
          const divText = (await div?.textContent())?.split(' ') ?? [];

          if (!divText[1]) {
            continue;
          }
          // logger.info(`${LOG_PREFIX} Date: ${date}, Content: ${divText[1]}`);

          //마감이 아니면 예약 가능하다는 것이므로
          if (divText[1] !== '마감') {
            await button?.click();

            await this.page.waitForSelector('div.section.time-select-wrap');

            const timeSelectItems = await this.page.$$(
              'div.section.time-select-wrap div.time-select-item'
            );

            for (const item of timeSelectItems) {
              try {
                const radioItem = await item.$('.radio-item');
                if (radioItem) {
                  const label = await radioItem.$('label');
                  const labelText = await label?.textContent();
                  // logger.info(
                  //   `${LOG_PREFIX} Available time: ${labelText?.trim()}`
                  // );

                  await radioItem.click();
                  //하단 예약인원 나오는 부분
                  await this.page.waitForSelector('div.section.person-wrap');

                  const personWrap = await this.page.$(
                    'div.section.person-wrap'
                  );

                  let remainCount: string = '-';
                  let totalCount: string = '-';
                  if (personWrap) {
                    // 정원
                    const limitElem = await personWrap.$('.lmttNmpr');
                    const limitText =
                      (await limitElem?.textContent())?.trim() ?? '';
                    // 신청완료
                    const reservedElem = await personWrap.$('.rsvtedNmpr');
                    const reservedText =
                      (await reservedElem?.textContent())?.trim() ?? '';

                    // logger.info(
                    //   `정원: ${limitText}, 신청완료: ${reservedText}`
                    // );

                    // number로 변환 후 계산, 다시 string으로 변환
                    const limitNum = Number(limitText);
                    const reservedNum = Number(reservedText);
                    remainCount = (limitNum - reservedNum).toString();
                    totalCount = limitText;
                  }
                  const canReservation =
                    labelText?.trim().includes('가능') ?? false;

                  const pushData = {
                    operatingTime: labelText?.trim() ?? '',
                    maxCapacity: canReservation
                      ? remainCount + '/' + totalCount
                      : '-/-',
                    canReservation: canReservation,
                    reservationDate: date ? date.split('-').join('') : '',
                  };
                  // logger.info(
                  //   `${LOG_PREFIX} push: ${JSON.stringify(pushData)}`
                  // );
                  results.push(pushData);
                }
              } catch (err) {
                logErrorAndNotify(
                  `${LOG_PREFIX_5} timeSelectItem 처리 중 에러:`,
                  err
                );
              }
            }
          } else {
            const pushData = {
              operatingTime: '마감',
              maxCapacity: '-/-',
              canReservation: false,
              reservationDate: date ? date.split('-').join('') : '',
            };
            results.push(pushData);

            // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(pushData)}`);
          }
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_5} td 처리 중 에러:`, err);
          continue;
        }
      }
      return results;
    } finally {
      await this.close();
    }
  }

  /**
   * 서울공예박물관 로그인 처리 메소드
   */
  private async login(): Promise<void> {
    const id = process.env.CRAFT_ID!;
    const password = process.env.CRAFT_PASSWORD!;
    await this.page.goto('https://craftmuseum.seoul.go.kr/util/login');
    await this.page.getByRole('textbox', { name: '아이디(이메일)' }).click();
    await this.page.getByRole('textbox', { name: '아이디(이메일)' }).fill(id);
    await this.page
      .getByRole('textbox', { name: '아이디(이메일)' })
      .press('Tab');
    await this.page.getByRole('textbox', { name: '비밀번호' }).fill(password);
    await this.page.getByRole('textbox', { name: '비밀번호' }).press('Enter');
    await this.page.locator('#login_submit').click();
    await this.page.getByRole('button', { name: '확인' }).click();
  }
}
