import axios from 'axios';
// import { BookPlaySequenceListResponse } from '../types/11-national-gwacheon-science-museum.types';
import { CommonReturnType } from '../types/common-return.types';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { BookPlaySequenceListResponse } from '../types/31-incheon-national-maritime-museum.types';
import { LOG_PREFIX_31 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//인천해양박물관 어린이 박물관
//placeNo 31
//seq 1

export default async function getIncheonNationalMaritimeMuseumReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const reservations = await getIncheonNationalMaritimeMuseumBase();

    return {
      result: {
        placeNo: 31,
        data: [
          {
            seq: 1,
            reservations,
          },
        ],
      },
      logPrefix: LOG_PREFIX_31,
    };
  }, LOG_PREFIX_31);
}

async function getIncheonNationalMaritimeMuseumBase(): Promise<
  CommonReturnType[]
> {
  const results: CommonReturnType[] = [];
  const today = new Date();

  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const searchDate = `${yyyy}${mm}${dd}`;

    const url = `https://www.kguide.kr/Web/Book/GetBookPlaySequence.json?shop_code=823820054401&play_date=${searchDate}&pg_time_id=1&product_group_code=0101`;
    try {
      const response = await axios.post<BookPlaySequenceListResponse>(url);
      const list = response.data.data.bookPlaySequenceList;
      if (!list || list.length === 0) {
        // logger.info(`${LOG_PREFIX} [예약불가] 날짜: ${searchDate}`);
        continue;
      }
      for (const item of list) {
        try {
          const pushData: CommonReturnType = {
            reservationDate: item.play_date,
            operatingTime: `${item.start_time.slice(0, 2)}:${item.start_time.slice(2)} ~ ${item.end_time.slice(0, 2)}:${item.end_time.slice(2)}`,
            maxCapacity:
              item.book_remain_count.toString() + '/' + item.total_count,
            canReservation: item.book_remain_count > 0,
          };
          // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(pushData)}`);
          results.push(pushData);
        } catch (err) {
          logErrorAndNotify(`${LOG_PREFIX_31} item 처리 중 에러:`, err);
          continue;
        }
      }
    } catch (error) {
      logErrorAndNotify(
        `${LOG_PREFIX_31} [에러] 날짜: ${searchDate} 데이터 조회 실패: ${error}`
      );
      continue;
    }
  }
  return results;
}
