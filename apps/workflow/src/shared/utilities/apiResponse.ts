import { HttpStatus } from "@nestjs/common";
import { ApiResponse, aResponse } from "../interfaces/aResponse";

export function createResponse<T>(
  successful: boolean,
  message: string,
  data: T,
): aResponse<T> {
  return { successful, message, data };
}

export function createNotSuccessfulResponse(message: string): aResponse<null> {
  return {
    data: null,
    message,
    successful: false,
  };
}

/**
 * Create response for a service
 * @param message message to be sent in response
 * @param status http status
 * @param successful boolean value that indicates if an operation did not go well
 * @param data any value that is to be returned
 * @returns
 */
export function createApiResponse<T>(
  message: string,
  status: HttpStatus,
  successful: boolean,
  data: T | null = null,
): ApiResponse<T> {
  return {
    message,
    status,
    successful,
    data,
  };
}