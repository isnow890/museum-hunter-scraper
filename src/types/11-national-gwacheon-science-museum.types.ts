export interface NationalGwacheonScienceCenterDayList {
  LectureList: NationalGwacheonScienceCenterLecture[];
  crumb: NationalGwacheonScienceCenterCrumb;
}

export interface NationalGwacheonScienceCenterLecture {
  RECEIPT_END_DAYS: string;
  ABLE_FLAG: string;
  COURSE_DATE: string;
  COURSE_START_TIME: string;
}

export interface NationalGwacheonScienceCenter {
  reserCheck: number;
  LectureList: {
    COMPANY_CD: string;
    LIMIT_CNT: number;
    NW_CNT: number;
    WRESER_CNT: number;
    SCHEDULE_FLAG: string;
    EW_CNT: number;
    COURSE_CAPACITY: number;
    COURSE_END_TIME: string;
    AGE_FLAG: string;
    COURSE_DATE: string;
    COURSE_NAME: string;
    COURSE_START_TIME: string;
    OWNER_LIMIT: string;
    NEW_CNT: number;
    COURSE_CD: string;
    PRICE_NAME: string;
    WVACANCY_CNT: number;
    COURSE_WEEK_STR: string;
    WAIT_CAPACITY: number;
    RESER_CNT: number;
    VACANCY_CNT: number;
    COURSE_PRICE: number;
    PRICE_NBR: number;
    EX_CNT: number;
  }[];
  crumb: NationalGwacheonScienceCenterCrumb;
}

interface NationalGwacheonScienceCenterCrumb {
  mainCategory: string;
  mainCategoryNumber: number;
  subCategory: string | null;
  subCategoryNumber: number;
  subCategoryUrl: string | null;
  subChild: string | null;
  subChildNumber: number;
  subChildUrl: string | null;
  hiddenChild: string | null;
  dynamicEvent: boolean;
  mainEventId: number;
  breadCrumbs: string | null;
}
