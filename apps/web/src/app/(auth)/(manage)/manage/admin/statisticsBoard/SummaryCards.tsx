import { Card, Col, Row, Statistic, theme, Tooltip } from "antd";
import React from "react";

import { IconWrapper } from "./styles";
import { SummaryData } from "./types";

interface SummaryCardsProps {
  summaryData: SummaryData[];
}

const SummaryCards: React.FC<SummaryCardsProps> = ({ summaryData }) => {
  const { token } = theme.useToken();

  return (
    <div style={{ marginBottom: 50 }}>
      <Row gutter={[{ sm: 64, md: 32, lg: 128, xl: 16 }, 16]} justify="space-around">
        {summaryData.map((item, index) => (
          <Col xs={24} sm={12} md={8} lg={8} xl={{ flex: "20%" }} key={index}>
            <Tooltip
              title={
                item.title === "用户留存率"
                  ? "用户在某段时间内开始使用应用，经过一段时间后，仍然继续使用该应用的用户，被认作是留存用户。"
                  : ""
              }
            >
              <Card
                size="small"
                style={{
                  cursor: item.title === "用户留存率" ? "pointer" : "default",
                  borderRadius: "8px",
                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
                }}
              >
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  width: "100%",
                  justifyContent: "space-between",
                  gap: "15px",
                }}
                >
                  <IconWrapper>{item.icon}</IconWrapper>
                  <Statistic
                    style={{ flex: 2, whiteSpace: "nowrap" }}
                    value={item.value}
                    valueStyle={{ color: token.colorPrimary, fontSize: "24px", fontWeight: 500 }}
                    formatter={(value) => (
                      <>
                        <div>
                          <span style={{ fontSize: "14px", marginLeft: "5px", color: "#8c8c8c" }}>
                            {item.title + ": "}
                          </span>
                          {item.title === "用户留存率" ? <div>{value}</div> : value}
                        </div>
                        <div>
                          {item.total !== undefined && (
                            <span style={{ fontSize: "14px", marginLeft: "5px", color: "#8c8c8c" }}>
                              {`总${item.title.replace("新增", "")}: `}
                            </span>
                          )}
                          {item.total}
                        </div>
                      </>
                    )}
                  />
                </div>
              </Card>
            </Tooltip>
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default SummaryCards;
