"use client";

import { ConfigProvider, theme } from "antd";
import { useSearchParams } from "next/navigation";
import { PropsWithChildren } from "react";

export const DarkModeProvider: React.FC<PropsWithChildren<{}>> = ({ children }) => {

  const search = useSearchParams();
  const dark = search?.get("scowDark") === "true";

  return (
    <ConfigProvider theme={{
      algorithm: dark ? theme.darkAlgorithm : undefined,
    }}
    >
      {children}
    </ConfigProvider>
  );
};
