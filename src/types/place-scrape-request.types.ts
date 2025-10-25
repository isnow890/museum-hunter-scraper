import { CommonReturnType } from './common-return.types';

export interface PlaceScrapRequest {
  placeNo: number;
  data: {
    seq: number;
    reservations: CommonReturnType[];
  }[];
}
