"use client";
import { App, ConfigProvider, theme } from "antd";
import enUSlocale from "antd/locale/en_US";
import zhCNlocale from "antd/locale/zh_CN";
import { useSearchParams } from "next/navigation";
import { ThemeProvider } from "styled-components";

type Props = React.PropsWithChildren<{
  color: string | undefined;
}>;

const StyledComponentsThemeProvider: React.FC<Props> = ({ children }) => {
  const { token } = theme.useToken();

  return (
    <ThemeProvider theme={{ token }}>
      {children}
    </ThemeProvider>
  );
};

export const AntdConfigProvider: React.FC<Props> = ({ children, color }) => {
  const search = useSearchParams();
  const dark = search?.get("scowDark") === "true";

  const languageId = search?.get("scowLangId") ?? "zh_cn";

  console.log("【dark,color】", dark, color);
  return (
    <ConfigProvider
      locale={ languageId === "zh_cn" ? zhCNlocale : enUSlocale}
      theme={{ token: { colorPrimary: color, colorInfo: color },
        algorithm: dark ? theme.darkAlgorithm : undefined }}
    >
      <StyledComponentsThemeProvider color={color}>
        <App>
          {children}
        </App>
      </StyledComponentsThemeProvider>
    </ConfigProvider>
  );
};
