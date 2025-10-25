import axios from 'axios';
import { PlaceScrapRequest } from '../types/place-scrape-request.types';
import formatDate from '../utils/format-date';
import { NationalAeroMuseumResponse } from '../types/30-national-aviation-museum-response.types';
import { CommonReturnType } from '../types/common-return.types';
import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
import { LOG_PREFIX_30 } from '../core';
import ScrapResultType from '../types/scrap-result.types';
import { measureExecutionTime } from '../utils/measure-execution-time';
//국립항공박물관
//placeNo 30

export default async function getNationalAeroMuseumReservationData(): Promise<ScrapResultType> {
  return await measureExecutionTime(async () => {
    //조종관제
    const results: PlaceScrapRequest = {
      placeNo: 30,
      data: [],
    };
    logger.info(`${LOG_PREFIX_30} 조종관제 시작`);
    const result1 = await getNationalAeroMuseumProcess('gcode1');
    results.data.push({
      seq: 1,
      reservations: result1,
    });

    logger.info(`${LOG_PREFIX_30} 기내훈련 시작`);
    const result2 = await getNationalAeroMuseumProcess('gcode2');
    results.data.push({
      seq: 2,
      reservations: result2,
    });
    //   //항공레포츠
    logger.info(`${LOG_PREFIX_30} 항공레포츠 시작`);
    const result3 = await getNationalAeroMuseumProcess('gcode3');
    results.data.push({
      seq: 3,
      reservations: result3,
    });
    //   //어린이공항
    logger.info(`${LOG_PREFIX_30} 어린이공항 시작`);
    const result4 = await getNationalAeroMuseumProcess('gcode4');
    results.data.push({
      seq: 4,
      reservations: result4,
    });

    return { result: results, logPrefix: LOG_PREFIX_30 };
  }, LOG_PREFIX_30);
}

async function getNationalAeroMuseumProcess(
  gcode: string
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
    const formattedDate = formatDate(date);
    const url = `https://www.aviation.or.kr/todayData.do?today=${formattedDate}&gcode=${gcode}&pcontrol=1`;
    // logger.info(`${LOG_PREFIX} url: ${url}`);
    // logger.info(`${LOG_PREFIX} 날짜 : ${formattedDate}`);

    try {
      const response = await axios.post<NationalAeroMuseumResponse>(url);
      if (response.data.resultCode === '0') {
        // logger.info(
        //   `${LOG_PREFIX} 날짜 : ${formattedDate}는 예약 불가능한 날짜`
        // );
        // 예약 불가능한 날짜이므로 해당 날짜는 스킵
        continue;
      }

      const dataList = response.data.dataList;
      if (Array.isArray(dataList) && dataList.length > 0) {
        // 첫 번째 아이템 기준으로 중복 체크

        dataList.forEach((item) => {
          try {
            const reservationDate = item.moon_ss_date;
            const operatingTime = `${item.moon_ss_time} ~ ${item.moon_ss_timeE}`;
            // 이미 동일한 reservateDate와 operatingTime이 있으면 추가하지 않음
            const isDuplicate = results.some(
              (r) =>
                r.reservationDate === reservationDate &&
                r.operatingTime === operatingTime
            );
            if (isDuplicate) {
              // logger.info(`${LOG_PREFIX} 중복 데이터(날짜+시간) 발견, skip`);
              return;
            }
            const pushData: CommonReturnType = {
              reservationDate: reservationDate.replaceAll('-', ''),
              operatingTime,
              maxCapacity: item.moon_ss_remain + '/' + item.moon_ss_total,
              canReservation: Number(item.moon_ss_remain) > 0,
            };
            // logger.info(`${LOG_PREFIX} push: ${JSON.stringify(pushData)}`);
            results.push(pushData);
          } catch (err) {
            logErrorAndNotify(`${LOG_PREFIX_30} item 처리 중 에러:`, err);

            return;
          }
        });
      }
    } catch (error) {
      logErrorAndNotify(
        `${LOG_PREFIX_30} ${formattedDate} 데이터 조회 중 오류:`,
        error
      );
      continue;
    }
  }

  // reservationDate, operatingTime, maxCapacity, canReservation 기준으로 중복 제거 후 리턴
  const distinctResults = results.filter((item, idx, arr) => {
    return (
      arr.findIndex(
        (v) =>
          v.reservationDate === item.reservationDate &&
          v.operatingTime === item.operatingTime &&
          v.maxCapacity === item.maxCapacity &&
          v.canReservation === item.canReservation
      ) === idx
    );
  });
  return distinctResults;
}
