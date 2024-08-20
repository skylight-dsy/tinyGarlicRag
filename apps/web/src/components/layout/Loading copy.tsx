"use client";

import { LoadingOutlined } from "@ant-design/icons";
import { Flex } from "antd";

interface Props {
  color: string | undefined;
}

export const Loading: React.FC<Props> = ({ color }) => {
  console.log("【color】", color);
  return (
    <Flex
      justify="center"
      align="center"
      style={{ height: "100vh" }}
      vertical
    >
      <LoadingOutlined style={{ color }} />
    </Flex>
  );
};
