export interface WarmemoResultData {
  MAX_CNT: number;
  LIMIT_CNT: number;
  START_TIME: string;
  OFFLINE_ORDER_CNT: number;
  DIFF_MIN: number;
  IS_CLOSE: string;
  ORDER_CNT: number;
  STATUS_NAME: string;
  END_TIME: string;
  GOODS_NUM: number;
  DIFF_HOUR: number;
  TURN_NO: number;
  TURN_NM: string;
}

export interface WarmemoApiResponse {
  turn_ord_cnt: number;
  RESULT_CODE: string;
  RESULT_DATA: WarmemoResultData[];
}
