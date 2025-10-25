//경기 어린이 박물관
import { GyeonggiChildrensMuseumResponse } from '../types/9-gyeonggi-childrens-museum.types';
import formatDate from '../utils/format-date';
import axios from 'axios';
import { CommonReturnType } from '../types/common-return.types';
// import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_9 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//경기도어린이박물관
//placeNo 9
//seq 1

export default async function getGyeonggiChildrenMuseumReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    //1회차 무료입장(10:00~13:30) - 경기도어린이박물관
    const result1 = await getTaapReservationData('PR001876', '10:00', '13:30');
    //2회차 무료입장(14:00~17:30) - 경기도어린이박물관
    const result2 = await getTaapReservationData('PR001966', '14:00', '17:30');
    const result = {
      placeNo: 9,
      data: [
        {
          seq: 1,
          reservations: [...result1, ...result2],
        },
      ],
    };
    return { result: result, logPrefix: LOG_PREFIX_9 };
  }, LOG_PREFIX_9);
}

//www.taap.co.kr/?companyCd=TA000028&targetDate=&reLoginUrl=
//경기북부어린이박물관
async function getTaapReservationData(
  productCd: string,
  entraceStartTime: string,
  entranceEndTime: string
): Promise<CommonReturnType[]> {
  const results: CommonReturnType[] = [];
  let currentDate = new Date();

  const startDate = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    currentDate.getDate()
  );
  const endDate = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    currentDate.getDate() + 30
  );

  for (
    let date = new Date(startDate);
    date <= endDate;
    date.setDate(date.getDate() + 1)
  ) {
    const formattedDate = formatDate(date, '-');
    const reservationDate = formatDate(date, '');
    const url = `https://www.taap.co.kr/productOrdAction.do?companyCd=TA000047&productCd=${productCd}&date=${formattedDate}&entranceType=N&entranceStartTime=${entraceStartTime}&entranceEndTime=${entranceEndTime}&callCenterReserv=N`;

    try {
      const response = await axios.post<GyeonggiChildrensMuseumResponse>(url);
      const useEntranceCnt = response.data.resultBody.useEntranceCnt;

      const result: CommonReturnType = {
        reservationDate: reservationDate,
        operatingTime: `${entraceStartTime} ~ ${entranceEndTime}`,
        maxCapacity: useEntranceCnt.toString(),
        canReservation: useEntranceCnt > 0,
      };

      // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(result)}`);

      results.push(result);
    } catch (error) {
      logErrorAndNotify(
        `${LOG_PREFIX_9} ${formattedDate} 데이터 조회 중 오류:`,
        error
      );
    }
  }

  return results;
}
