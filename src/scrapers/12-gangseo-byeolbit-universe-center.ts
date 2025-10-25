import { LOG_PREFIX_12 } from '../core';
import scrapeNaverReservationTargets from '../core/naver-reservation-common';
import { NaverReservationTarget } from '../types/naver-reservation-target.types';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//강서별빛우주과학관
//placeNo 12

const url =
  'https://map.naver.com/p/search/%EA%B0%95%EC%84%9C%20%EB%B3%84%EB%B9%9B/place/1468739137?placePath=?entry=pll&from=nx&fromNxList=true&searchType=place&c=15.00,0,0,0,dh';

export default async function getGangseoByulBitReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const defaultGangseoByulBitTargets: NaverReservationTarget[] = [
      {
        url,
        buttonName: '천체투영실(토/일/공휴일)',
        seq: 1,
      },
      // {
      //   url,
      //   buttonName: '아기랑 함께하는 천체투영실',
      //   seq: 2,
      // },
      {
        url,
        buttonName: '주말감상회',
        seq: 3,
      },
      {
        url,
        buttonName: '전시해설+천체투영실(토/일/공휴일)',
        seq: 4,
      },
    ];

    const reservations = await scrapeNaverReservationTargets(
      12,
      defaultGangseoByulBitTargets,
      '예매',
      LOG_PREFIX_12
    );

    return { result: reservations, logPrefix: LOG_PREFIX_12 };
  }, LOG_PREFIX_12);
}
