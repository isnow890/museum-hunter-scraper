export interface GyeonggiNorthChildrensMuseumResponse {
  success: boolean;
  errorCode: number;
  resultBody: {
    list: GyeonggiNorthChildrensMuseumItem[];
  };
}

export interface GyeonggiNorthChildrensMuseumItem {
  companyCd: string;
  endTime: string;
  entranceDate: string;
  facilityCd: string;
  groupCd: string;
  ordNm: string;
  ordNum: number;
  order: number;
  productCd: string;
  startTime: string;
  taapFacilityProductMembershipSeq: number;
  useEntranceCnt: number;
}
