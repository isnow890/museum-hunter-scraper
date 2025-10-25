import axios from 'axios';
import { GyeonggiNorthChildrensMuseumResponse } from '../types/8-gyeonggi-north-childrens-museum-response.types';
import formatDate from '../utils/format-date';
import { CommonReturnType } from '../types/common-return.types';
// import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_8 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';

//www.taap.co.kr/?companyCd=TA000028&targetDate=&reLoginUrl=

//경기북부어린이박물관
//placeNo 8
//seq 1

export default async function getGyeonggiNorthMuseumReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    const reservations = await getTaapReservationData();
    return {
      result: {
      placeNo: 8,
      data: [
        {
          seq: 1,
          reservations,
        },
      ],
    },
      logPrefix: LOG_PREFIX_8,
    };
  }, LOG_PREFIX_8);
}

async function getTaapReservationData(): Promise<CommonReturnType[]> {
  const results: CommonReturnType[] = [];
  let currentDate = new Date();

  // 이번 달 1일 ~ 다음 달 말일까지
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
    const formattedDate = formatDate(date, '');
    const url = `https://www.taap.co.kr/productOrdAction.do?companyCd=TA000028&productCd=PR000321&date=${formattedDate}&entranceType=E&entranceStartTime=%3A&entranceEndTime=%3A&callCenterReserv=N`;

    try {
      const response =
        await axios.post<GyeonggiNorthChildrensMuseumResponse>(url);
      const list = response.data.resultBody.list;

      if (list && list.length > 0) {
        for (const item of list) {
          try {
            const result: CommonReturnType = {
              reservationDate: formattedDate,
              operatingTime: `${item.startTime} ~ ${item.endTime}`,
              maxCapacity: item.useEntranceCnt.toString(),
              canReservation: item.useEntranceCnt > 0,
            };
            // logger.info(
            //   `${LOG_PREFIX} ${formattedDate} 예약 데이터: ${JSON.stringify(result)}`
            // );
            results.push(result);
          } catch (err) {
            logErrorAndNotify(`${LOG_PREFIX_8} item 처리 중 에러:`, err);
            continue;
          }
        }
      }
    } catch (error) {
      logErrorAndNotify(
        `${LOG_PREFIX_8} ${formattedDate} 데이터 조회 중 오류:`,
        error
      );
      continue;
    }
  }

  return results;
}
