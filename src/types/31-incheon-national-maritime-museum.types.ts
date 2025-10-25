export interface BookPlaySequence {
  end_date: string;
  book_remain_count: number;
  total_count: number;
  end_time: string;
  schedule_sequence: number;
  start_time: string;
  book_yn: string;
  elang: string;
  event_id: string;
  play_sequence: number;
  play_date: string;
  needs_scs: string;
  window_remain_count: number;
  lang: string;
  sale_time: string;
}

export interface BookPlaySequenceListResponse {
  data: {
    bookPlaySequenceList: BookPlaySequence[];
  };
}
