export interface ApiResponse<T = unknown> {
  isSuccess: boolean;
  message: string | null;
  data: T | null;
}
