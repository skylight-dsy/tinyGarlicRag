import React from "react";

import { ChartCard, ChartTitle, Dot } from "./styles";

interface ChartProps {
  title: string;
  children: React.ReactNode;
}

const Chart: React.FC<ChartProps> = ({ title, children }) => {
  return (
    <ChartCard>
      <ChartTitle>
        <Dot />
        {title}
      </ChartTitle>
      {children}
    </ChartCard>
  );
};

export default Chart;
