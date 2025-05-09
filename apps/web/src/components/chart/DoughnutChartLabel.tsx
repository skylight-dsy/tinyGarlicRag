import { styled } from "styled-components";

const PieContent = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const PiePercentage = styled.div`
  font-size: 32px;
  color: ${({ theme }) => theme.token.colorPrimary};
  border-bottom: 1px solid #ECECEC;
`;

const PieNumber = styled.div`
  font-size: 20px;
  color: ${({ theme }) => theme.token.colorPrimary};
  border-bottom: 1px solid #ECECEC;
`;

const PieLabel = styled.div`
  font-size: 14px;
  color: #8C8C8C;
`;


interface DoughnutChartLabelProps {
  series: {
    label: string;
    value: number;
  }[];
  dataIndex: number;
}

export const DoughnutChartLabel: React.FC<DoughnutChartLabelProps> = ({ series, dataIndex }) => {
  return (
    <PieContent>
      <PiePercentage>
        {isNaN(Math.round(
          series[dataIndex].value * 100 / series.reduce((sum, item) => sum + item.value, 0),
        )) ? 0 : Math.round(
            series[dataIndex].value * 100 / series.reduce((sum, item) => sum + item.value, 0),
          )}%
      </PiePercentage>
      <PieNumber>
        {isNaN(series[dataIndex].value) ? 0 : series[dataIndex].value}
      </PieNumber>
      <PieLabel>
        {series[dataIndex].label}
      </PieLabel>
    </PieContent>
  );
};


