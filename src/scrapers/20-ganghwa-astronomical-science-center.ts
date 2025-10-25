import { NaverReservationTarget } from '../types/naver-reservation-target.types';
import scrapeNaverReservationTargets from '../core/naver-reservation-common';
import { LOG_PREFIX_20 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//강화천문과학관
//placeNo 20
export default async function getGanghwaObservatoryReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const url =
      'https://map.naver.com/p/search/%EA%B0%95%ED%99%94%20%EC%B2%9C%EB%AC%B8%EB%8C%80/place/1137946167?placePath=?entry=pll&from=nx&fromNxList=true&searchType=place&c=15.00,0,0,0,dh';
    const defaultGanghwaTargets: NaverReservationTarget[] = [
      {
        url,
        buttonName: '냥박사의 신비한 오로라(5월 특별 상영)',
        seq: 1,
      },
      {
        url,
        buttonName: '냥박사의 알쏭달쏭 별자리(5월 특별 상영)',
        seq: 2,
      },
      {
        url,
        buttonName: '길냥이 키츠 우주정거장의 비밀(5월 특별 상영)',
        seq: 3,
      },
      {
        url,
        buttonName: '길냥이 키츠 슈퍼문 대모험(5월 특별 상영)',
        seq: 4,
      },
      {
        url,
        buttonName: '코코몽의 우주 탐험 (유아용)',
        seq: 5,
      },
      {
        url,
        buttonName: '딥스카이 원더스 (일반 해설)',
        seq: 6,
      },
    ];
    return {
      result: await scrapeNaverReservationTargets(
        20,
        defaultGanghwaTargets,
        '예약',
        LOG_PREFIX_20
      ),
      logPrefix: LOG_PREFIX_20,
    };
  }, LOG_PREFIX_20);
}
