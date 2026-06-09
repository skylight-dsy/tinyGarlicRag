"use client";

import { Divider } from "antd";

import HealthCheckSection from "./HealthCheckSection";
import {
  ActionButton,
  ActionButtonDesc,
  ActionButtonsContainer,
  ActionButtonTitle,
  ContentArea,
  SectionTitle,
} from "./styles";

interface EnableModelSectionProps {
  modelId: number;
  isActive: boolean | undefined;
  healthStatus: string | undefined;
  lastHealthCheck: Date | undefined;
  healthCheckInterval: number | undefined;
  onActivate: () => void;
  onDeactivate: () => void;
  onRefresh: () => void | Promise<void>;
}

export default function EnableModelSection({
  modelId,
  isActive,
  healthStatus,
  lastHealthCheck,
  healthCheckInterval,
  onActivate,
  onDeactivate,
  onRefresh,
}: EnableModelSectionProps) {
  return (
    <ContentArea>
      <SectionTitle>启用大模型</SectionTitle>

      <ActionButtonsContainer>
        <ActionButton
          $type="enable"
          $isActive={isActive === true}
          onClick={onActivate}
        >
          <ActionButtonTitle>启用</ActionButtonTitle>
          <ActionButtonDesc>平台所有智能体可调用该大模型</ActionButtonDesc>
        </ActionButton>

        <ActionButton
          $type="disable"
          $isActive={isActive === false}
          onClick={onDeactivate}
        >
          <ActionButtonTitle>停用</ActionButtonTitle>
          <ActionButtonDesc>请确保无智能体正在调用该模型</ActionButtonDesc>
        </ActionButton>
      </ActionButtonsContainer>

      <Divider />

      <SectionTitle>健康检查</SectionTitle>
      <HealthCheckSection
        modelId={modelId}
        healthStatus={healthStatus}
        lastHealthCheck={lastHealthCheck}
        healthCheckInterval={healthCheckInterval}
        onRefresh={onRefresh}
      />
    </ContentArea>
  );
}
