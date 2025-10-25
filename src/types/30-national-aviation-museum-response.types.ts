export interface NationalAeroMuseumResponse {
  dataList: NationalAviationMuseumDataItem[];
  resultCode: string;
  resultMsg: string;
}
export interface NationalAviationMuseumDataItem {
  moon_ss_date: string;
  moon_stk_idx: string;
  moon_b_id: string;
  moon_ss_timeNo: string;
  moon_p_idx: string;
  moon_ss_timeE: string;
  moon_ss_remain: string;
  moon_ss_total: string;
  moon_ss_time: string;
  moon_p_title: string;
}
