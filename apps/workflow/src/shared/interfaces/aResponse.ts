export interface aResponse<T> {
  data: T;
  message: string;
  successful: boolean;
}
export interface ApiResponse<T = any> {
  message: string;
  status: number;
  successful: boolean;
  data: T | null;
}
