"use client";

import { PropsWithChildren } from "react";
import Header from "src/components/Header";

export default function Layout({ children }: PropsWithChildren) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
