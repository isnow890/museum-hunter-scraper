import axios from 'axios';
import { NationalMuseumApiResponse } from '../types/2-national-museum-of-korea-childrens-museum.types';
import formatDate from '../utils/format-date';
import { CommonReturnType } from '../types/common-return.types';
// import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_2 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//국립중앙박물관 어린이박물관
//placeNo 2
//seq 1

export default async function getNationalMuseumReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const results = await getNationalMuseum();
    return {
      result: {
        placeNo: 2,
        data: [
          {
            seq: 1,
            reservations: results,
          },
        ],
      },
      logPrefix: LOG_PREFIX_2,
    };
  }, LOG_PREFIX_2);
}

async function getNationalMuseum(): Promise<CommonReturnType[]> {
  const results: CommonReturnType[] = [];

  let currentDate = new Date();
  while (true) {
    const playDate = formatDate(currentDate);
    const url = `https://www.museum.go.kr/ticket_reservation/Web/Book/GetBookPlaySequence.json?shop_code=102830101202&play_date=${playDate}&product_group_code=0101`;
    try {
      const response = await axios.get<NationalMuseumApiResponse>(url);
      const data = response.data;
      const list = data.data.bookPlaySequenceList;
      // logger.info(`${LOG_PREFIX} 날짜: ${playDate}`);
      if (!list || list.length === 0) {
        // logger.info(`${LOG_PREFIX} 더 이상 데이터가 없습니다. 종료합니다.`);
        break;
      }
      for (const item of list) {
        try {
          const result = {
            reservationDate: playDate,
            operatingTime: `${item.start_time.substring(0, 2)}:${item.start_time.substring(2, 4)} ~ ${item.end_time.substring(0, 2)}:${item.end_time.substring(2, 4)}`,
            maxCapacity: item.book_remain_count.toString(),
            canReservation: item.book_remain_count.toString() !== '0',
          };
          // logger.info(
          //   `${LOG_PREFIX} 추가되는 예약 데이터: ${JSON.stringify(result)}`
          // );
          results.push(result);
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_2} item 처리 중 에러:`, err);
        }
      }
    } catch (err) {
      logErrorAndNotify(`${LOG_PREFIX_2} 에러 발생:`, err);
    }
    // 날짜 1일 증가
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return results;
}
