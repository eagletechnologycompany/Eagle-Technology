import type { Response } from "express";

export interface ApiMeta {
  timestamp: string;
  [key: string]: unknown;
}

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data: T | null;
  error: { code: string; message: string; details?: unknown } | null;
  meta: ApiMeta;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  status = 200,
  meta: Record<string, unknown> = {}
) {
  const body: ApiEnvelope<T> = {
    success: true,
    data,
    error: null,
    meta: { timestamp: new Date().toISOString(), ...meta },
  };
  return res.status(status).json(body);
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown
) {
  const body: ApiEnvelope<null> = {
    success: false,
    data: null,
    error: details !== undefined ? { code, message, details } : { code, message },
    meta: { timestamp: new Date().toISOString() },
  };
  return res.status(status).json(body);
}
