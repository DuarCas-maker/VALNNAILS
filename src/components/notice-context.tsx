"use client";
import { createContext } from "react";
export const NoticeContext = createContext<{
  message: string;
  kind: "success" | "error";
} | null>(null);
