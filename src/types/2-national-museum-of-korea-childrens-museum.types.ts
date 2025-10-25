export interface NationalMuseumApiResponse {
  data: {
    bookPlaySequenceList: BookPlaySequence[] | null;
  };
}

// API 응답 데이터 타입 정의
export interface BookPlaySequence {
  has_group: number;
  window_remain_count: number;
  switch_yn: string;
  play_sequence: number;
  sale_time: string;
  book_yn: string;
  end_time: string;
  book_yn2: string;
  start_time: string;
  book_remain_count: number;
  book_yn0: string;
  group_minimum_count: number;
  schedule_sequence: number;
}
