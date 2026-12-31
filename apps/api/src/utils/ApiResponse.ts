import type {
  ApiErrorResponse as ApiErrorPayload,
  ApiSuccessResponse,
} from '@my-water-rule/shared';
import type { Response } from 'express';

export class ApiResponse {
  static success<TData>(
    res: Response<ApiSuccessResponse<TData>>,
    data: TData,
    statusCode = 200,
    message?: string,
  ): Response<ApiSuccessResponse<TData>> {
    const payload: ApiSuccessResponse<TData> = message
      ? { success: true, message, data }
      : { success: true, data };
    return res.status(statusCode).json(payload);
  }

  static error(
    res: Response<ApiErrorPayload>,
    statusCode: number,
    message: string,
    code = 'internalServerError',
    details?: unknown,
  ): Response<ApiErrorPayload> {
    const payload: ApiErrorPayload = {
      success: false,
      error: details !== undefined ? { message, code, details } : { message, code },
    };
    return res.status(statusCode).json(payload);
  }
}
