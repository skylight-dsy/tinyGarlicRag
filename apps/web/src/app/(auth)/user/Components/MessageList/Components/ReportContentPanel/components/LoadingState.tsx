"use client";

import { CloseOutlined, FileTextOutlined } from "@ant-design/icons";
import { Button } from "antd";
import React from "react";
import { DEFAULT_PRIMARY_COLOR } from "src/app/clientLayout";
import styled, { keyframes } from "styled-components";

import { ButtonGroup, ReportContentHeader, RightPanel } from "../styles";

const shimmer = keyframes`
  0%   { background-position: -600px 0; }
  100% { background-position:  600px 0; }
`;

const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0);    }
`;

const iconGlow = keyframes`
  0%, 100% { box-shadow: 0 0 0 0   rgba(24,144,255,0.18); }
  50%       { box-shadow: 0 0 0 14px rgba(24,144,255,0);   }
`;

const dotBounce = keyframes`
  0%, 80%, 100% { transform: translateY(0);   opacity: 0.35; }
  40%            { transform: translateY(-6px); opacity: 1;    }
`;

const Wrapper = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 56px 48px;
  animation: ${fadeInUp} 0.45s cubic-bezier(.22,1,.36,1) both;
`;

const IconWrap = styled.div`
  width: 72px;
  height: 72px;
  background: linear-gradient(135deg, #e8f4ff 0%, #c8e0ff 100%);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 28px;
  animation: ${iconGlow} 2.6s ease-in-out infinite;

  .anticon {
    font-size: 34px;
    color: ${DEFAULT_PRIMARY_COLOR};
  }
`;

const Title = styled.p`
  margin: 0 0 10px;
  font-size: 17px;
  font-weight: 600;
  color: #1a1a1a;
  letter-spacing: 0.3px;
`;

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #8c8c8c;
  font-size: 14px;
  margin-bottom: 52px;
`;

const Dots = styled.div`
  display: flex;
  gap: 5px;
`;

const Dot = styled.span<{ $d: string }>`
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: ${DEFAULT_PRIMARY_COLOR};
  animation: ${dotBounce} 1.2s ease-in-out infinite;
  animation-delay: ${({ $d }) => $d};
`;

const SkeletonWrap = styled.div`
  width: 100%;
  max-width: 520px;
  display: flex;
  flex-direction: column;
`;

const Line = styled.div<{ $w?: string; $h?: string; $mb?: string; $d?: string }>`
  height:        ${({ $h }) => $h ?? "13px"};
  width:         ${({ $w }) => $w ?? "100%"};
  margin-bottom: ${({ $mb }) => $mb ?? "11px"};
  border-radius: 7px;
  background: linear-gradient(90deg, #eef4ff 0%, #d6eaff 35%, #eef4ff 70%);
  background-size: 600px 100%;
  animation: ${shimmer} 2s ease-in-out infinite;
  animation-delay: ${({ $d }) => $d ?? "0s"};
`;

const Gap = styled.div<{ $h?: string }>`
  height: ${({ $h }) => $h ?? "22px"};
`;

interface LoadingStateProps {
  onClose?: () => void;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ onClose }) => (
  <RightPanel>
    <ReportContentHeader>
      <ButtonGroup>
        <Button className="close-btn" icon={<CloseOutlined />} onClick={onClose} />
      </ButtonGroup>
    </ReportContentHeader>

    <Wrapper>
      <IconWrap>
        <FileTextOutlined />
      </IconWrap>

      <Title>正在生成报告文档</Title>

      <StatusRow>
        AI 正在撰写内容
        <Dots>
          <Dot $d="0s" />
          <Dot $d="0.2s" />
          <Dot $d="0.4s" />
        </Dots>
      </StatusRow>

      <SkeletonWrap>
        {/* 标题行 */}
        <Line $w="52%" $h="17px" $mb="22px" $d="0s" />

        {/* 第一段 */}
        <Line $w="100%" $d="0.05s" />
        <Line $w="96%" $d="0.10s" />
        <Line $w="89%" $d="0.15s" />
        <Line $w="93%" $d="0.20s" />
        <Line $w="68%" $d="0.25s" />

        <Gap />

        {/* 第二节标题 */}
        <Line $w="38%" $h="17px" $mb="18px" $d="0.08s" />

        {/* 第二段 */}
        <Line $w="100%" $d="0.13s" />
        <Line $w="97%" $d="0.18s" />
        <Line $w="84%" $d="0.23s" />
        <Line $w="58%" $d="0.28s" />

        <Gap />

        {/* 第三节标题 */}
        <Line $w="44%" $h="17px" $mb="18px" $d="0.06s" />

        {/* 第三段（渐隐） */}
        <Line $w="100%" $d="0.11s" style={{ opacity: 0.7 }} />
        <Line $w="91%" $d="0.16s" style={{ opacity: 0.5 }} />
        <Line $w="72%" $d="0.21s" style={{ opacity: 0.3 }} />
      </SkeletonWrap>
    </Wrapper>
  </RightPanel>
);
