import { ScraperCore } from '../core/scraper-core';
import 'dotenv/config';
import {
  NationalGwacheonScienceCenter,
  NationalGwacheonScienceCenterDayList,
} from '../types/11-national-gwacheon-science-museum.types';
import { PlaceScrapRequest } from '../types/place-scrape-request.types';
import { CommonReturnType } from '../types/common-return.types';
import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_11 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

export default async function getNationalGwacheonScienceCenterReservationData(): Promise<ScrapResultType> {
  //[2025] VR극장 [키 140cm 이상]

  return await measureExecutionTime(async () => {
    const results: PlaceScrapRequest = {
      placeNo: 11,
      data: [],
    };

    logger.info(`${LOG_PREFIX_11} 유아체험관1 시작`);
    const result1_1 = await getReservationSection(
      'CS110062250730000013',
      'SM110062243450000024'
    );

    //유아체험관2
    logger.info(`${LOG_PREFIX_11} 유아체험관2 시작`);
    const result1_2 = await getReservationSection(
      'CS110062250730000012',
      'SM110062243450000024'
    );

    results.data.push({
      seq: 1,
      reservations: [...result1_1, ...result1_2],
    });

    //로보-큐(지진체험)
    logger.info(`${LOG_PREFIX_11} 로보-큐(지진체험) 시작`);
    const result2 = await getReservationSection(
      'CS110062243550000070',
      'SM110062243550000026'
    );
    results.data.push({
      seq: 2,
      reservations: result2,
    });

    //우주여행극장
    logger.info(`${LOG_PREFIX_11} 우주여행극장 시작`);
    const result3 = await getReservationSection(
      'CS110062243550000075',
      'SM110062243550000026'
    );
    results.data.push({
      seq: 3,
      reservations: result3,
    });

    //어린이 수호대
    logger.info(`${LOG_PREFIX_11} 어린이 수호대 시작`);
    const result4 = await getReservationSection(
      'CS110062251180000019',
      'SM110062250240000005'
    );
    results.data.push({
      seq: 4,
      reservations: result4,
    });

    //vr극장
    logger.info(`${LOG_PREFIX_11} vr극장 시작`);
    const result5 = await getReservationSection(
      'CS110062243550000073',
      'SM110062243550000026'
    );
    results.data.push({
      seq: 5,
      reservations: result5,
    });

    return { result: results, logPrefix: LOG_PREFIX_11 };
  }, LOG_PREFIX_11);
}

async function getReservationSection(
  courseCd: string,
  semesterCd: string
): Promise<CommonReturnType[]> {
  const scraper = new NationalGwacheonScienceCenterScraper(
    courseCd,
    semesterCd
  );
  const reservations = await scraper.scrape();
  return reservations;
}

//예매 사이트
//https://www.sciencecenter.go.kr/onestop/ticket/GD2202992

class NationalGwacheonScienceCenterScraper extends ScraperCore {
  private courseCd: string;
  private semesterCd: string;

  constructor(courseCd: string, semesterCd: string) {
    super();
    this.courseCd = courseCd;
    this.semesterCd = semesterCd;
  }

  async scrape(): Promise<CommonReturnType[]> {
    try {
      await this.login();
      const results: CommonReturnType[] = [];

      const reservableDates = await this.fetchReservableDates();

      for (const date of reservableDates) {
        try {
          const dayResults = await this.fetchReservationData(date);
          // logger.info(
          //   `${LOG_PREFIX} dayResults: ${JSON.stringify(dayResults)}`
          // );
          results.push(...dayResults);
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_11} ${date} 처리 중 에러:`, err);
          continue;
        }
      }
      return results;
    } finally {
      await this.close();
    }
  }
  private async fetchReservableDates(): Promise<string[]> {
    const today = new Date();

    const d = new Date(today);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const searchDate = `${yyyy}${mm}${dd}`;
    const listUrl = `https://www.sciencecenter.go.kr/scipia/schedules/dayList?SEMESTER_CD=${this.semesterCd}&COURSE_CD=${this.courseCd}&DAY=${searchDate}`;
    const listResponse = await this.context.request.get(listUrl);
    const listData: NationalGwacheonScienceCenterDayList =
      await listResponse.json();

    if (listData.LectureList === null || listData.LectureList === undefined) {
      return [];
    }

    //다른 날짜를 조회해도 중복으로 날짜가 조회되는 현상이 있어서 set으로 중복 제거함.
    return [
      ...new Set(
        listData.LectureList.filter((element) => element.ABLE_FLAG === 'Y').map(
          (element) => element.COURSE_DATE
        )
      ),
    ];
  }

  private async login(): Promise<void> {
    const id = process.env.NATIONAL_GWACHEON_ID!;
    const password = process.env.NATIONAL_GWACHEON_PASSWORD!;
    await this.init();
    await this.page.goto('https://www.sciencecenter.go.kr/scipia/users/login');
    await this.page.getByRole('textbox', { name: ' 아이디' }).click();
    await this.page.getByRole('textbox', { name: ' 아이디' }).fill(id);
    await this.page.getByRole('textbox', { name: ' 아이디' }).press('Tab');
    await this.page.getByRole('textbox', { name: ' 비밀번호' }).fill(password);
    await this.page.getByRole('textbox', { name: ' 비밀번호' }).press('Enter');
    // 필요시 로그인 성공 후 특정 요소 대기 추가
  }
  private async fetchReservationData(
    searchDate: string
  ): Promise<CommonReturnType[]> {
    const url = `https://www.sciencecenter.go.kr/scipia/schedules/priceList?SEMESTER_CD=${this.semesterCd}&COURSE_CD=${this.courseCd}&DAY=${searchDate}`;
    const response = await this.context.request.get(url);
    const data: NationalGwacheonScienceCenter = await response.json();
    if (!data.LectureList || data.LectureList.length === 0) return [];

    return data.LectureList.map((item) => {
      return {
        reservationDate: searchDate,
        operatingTime: `${item.COURSE_START_TIME.substring(0, 2)}:${item.COURSE_START_TIME.substring(2)} ~ ${item.COURSE_END_TIME.substring(0, 2)}:${item.COURSE_END_TIME.substring(2)}`,
        maxCapacity:
          `${item.VACANCY_CNT}/${item.COURSE_CAPACITY.toString()}` === '1/100'
            ? '0/100'
            : `${item.VACANCY_CNT}/${item.COURSE_CAPACITY.toString()}`,
        canReservation: item.VACANCY_CNT > 1,
      };
    });
  }
  // SEMESTER_CD: SM110062243450000024
  // COURSE_CD: CS110062250730000013
  // DAY: 20250503

  // https://www.sciencecenter.go.kr/scipia/schedules/priceList?SEMESTER_CD=SM110062243450000024&COURSE_CD=CS110062250730000013&DAY=20250506

  ///https://www.sciencecenter.go.kr/scipia/schedules/Show?ACADEMY_CD=ACD006&COURSE_CD=CS110062250730000013&endNum=100&SEMESTER_CD=SM110062243450000024&TYPE=RESER&FLAG=Y&CLASS_CD=CL6006&OWNER_LIMIT_FLAG=Y

  //https://www.sciencecenter.go.kr/scipia/schedules/Show?ACADEMY_CD=ACD006&COURSE_CD=CS110062243550000075&endNum=100&SEMESTER_CD=SM110062243550000026&TYPE=RESER&FLAG=Y&CLASS_CD=CL6004&OWNER_LIMIT_FLAG=Y
  // https://www.sciencecenter.go.kr/scipia/schedules/priceList?SEMESTER_CD=SM110062243550000026&COURSE_CD=CS110062243550000075&DAY=20250506
}
//로그인 사이트
//https://www.sciencecenter.go.kr/scipia/users/login

//유아체험관
//https://www.sciencecenter.go.kr/scipia/schedules/Show?ACADEMY_CD=ACD006&COURSE_CD=CS110062250730000013&endNum=100&SEMESTER_CD=SM110062243450000024&TYPE=RESER&FLAG=Y&CLASS_CD=CL6006&OWNER_LIMIT_FLAG=Y
