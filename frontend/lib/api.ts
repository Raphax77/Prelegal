"use client";

import type { NdaFormValues } from "@/lib/nda-document";

export interface User {
  id: number;
  email: string;
}

export interface SavedDocumentSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedDocument extends SavedDocumentSummary {
  values: NdaFormValues;
}

export interface NdaChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface NdaChatResponse {
  reply: string;
  values: NdaFormValues;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function apiOrigin(): string {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") {
    return "";
  }
  return `${window.location.protocol}//${window.location.hostname}:8000`;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${apiOrigin()}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      typeof result === "object" && result !== null && "detail" in result
        ? (result as { detail?: unknown }).detail
        : null;
    const message = typeof detail === "string" ? detail : "The request could not be completed.";
    throw new ApiError(message, response.status);
  }

  return result as T;
}

export const authApi = {
  me: () => request<User>("/api/auth/me"),
  signIn: (email: string, password: string) =>
    request<User>("/api/auth/signin", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signUp: (email: string, password: string) =>
    request<User>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signOut: () => request<void>("/api/auth/signout", { method: "POST" }),
};

export const documentsApi = {
  list: () => request<SavedDocumentSummary[]>("/api/documents"),
  get: (id: string) => request<SavedDocument>(`/api/documents/${encodeURIComponent(id)}`),
  create: (values: NdaFormValues) =>
    request<SavedDocument>("/api/documents", {
      method: "POST",
      body: JSON.stringify({ values }),
    }),
  update: (id: string, values: NdaFormValues) =>
    request<SavedDocument>(`/api/documents/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ values }),
    }),
  remove: (id: string) =>
    request<void>(`/api/documents/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

export const ndaChatApi = {
  turn: (
    message: string,
    history: NdaChatMessage[],
    values: NdaFormValues,
    aiDisclosureAccepted: boolean,
  ) =>
    request<NdaChatResponse>("/api/nda-chat/turn", {
      method: "POST",
      body: JSON.stringify({ message, history, values, aiDisclosureAccepted }),
    }),
};
