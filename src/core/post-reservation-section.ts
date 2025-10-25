import axios from 'axios';
import { ApiResponse } from '../types/api-response.types';
import { logger } from '../utils/logger';
import { logErrorAndNotify } from '../utils/log-error-and-notify';
const LOG_PREFIX = '[post-reservation-section.ts]';
import 'dotenv/config';
import ScrapResultType from '../types/scrap-result.types';

/**
 * ReservationSectionType 데이터를 백엔드로 POST 전송하는 wrapper 함수
 * @param reservationSection ReservationSectionType 객체
 * @param backendUrl 백엔드 서버의 엔드포인트 URL
 * @returns 백엔드 응답 데이터
 */
export default async function postDataToApi(
  reservationSection: ScrapResultType
): Promise<void> {
  logger.info(`${LOG_PREFIX} postReservationSectionToBackend 함수 시작`);
  const apiUrl = process.env.API_URL;
  // logger.info(
  //   // `${LOG_PREFIX} POST 요청: ${apiUrl}, 데이터: ${JSON.stringify(reservationSection)}`
  // );
  logger.info(`${LOG_PREFIX} ${reservationSection.logPrefix} api 요청 시작: `);

  if (
    reservationSection.result === null ||
    reservationSection.result === undefined
  ) {
    logger.info(
      `${LOG_PREFIX} ${reservationSection.logPrefix} api 요청 안됨. 데이터 없음.`
    );
    return;
  }
  try {
    const response = await axios.post<ApiResponse>(
      apiUrl!,
      reservationSection.result
    );
    logger.info(
      `${LOG_PREFIX} ${reservationSection.logPrefix} 응답 status: ${response.status}`
    );
    if (response.status === 200) {
      logger.info(
        `${LOG_PREFIX} ${reservationSection.logPrefix} 응답 데이터: ${JSON.stringify(response.data)}`
      );
    } else {
      logErrorAndNotify(
        `${LOG_PREFIX} ${reservationSection.logPrefix} 서버 응답 오류: ${response.status}`,
        response.data
      );
    }
  } catch (err: any) {
    logErrorAndNotify(
      `${LOG_PREFIX} ${reservationSection.logPrefix} axios.post 에러`,
      err
    );
    // throw err;
  }
}
