import React from "react";

export interface SummaryData {
  title: string;
  value: number | string;
  total?: number | string | undefined;
  icon: React.ReactNode;
}
