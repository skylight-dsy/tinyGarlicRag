"use client";
import { CheckCircleOutlined, CloseCircleOutlined, QuestionCircleOutlined, ReloadOutlined } from "@ant-design/icons";
import { Button, message, Select, Tag } from "antd";
import React, { useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const _PRIMARY_COLOR = "#2597fe";

const HealthCheckContainer = styled.div`
  background: #f8f9fa;
  border-radius: 8px;
  padding: 24px;
  margin-top: 16px;
`;

const HealthStatusRow = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 16px;
`;

const StatusLabel = styled.span`
  font-size: 14px;
  color: #666;
  min-width: 100px;
`;

const ConfigRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
`;

const HelpText = styled.div`
  font-size: 12px;
  color: #999;
  margin-top: 8px;
`;

interface HealthCheckSectionProps {
  modelId: number;
  healthStatus?: string;
  lastHealthCheck?: Date | null;
  healthCheckInterval?: number | null;
  onRefresh: () => void | Promise<void>;
}

const HealthCheckSection: React.FC<HealthCheckSectionProps> = ({
  modelId,
  healthStatus,
  lastHealthCheck,
  healthCheckInterval,
  onRefresh,
}) => {
  const [interval, setInterval] = useState<number | null>(healthCheckInterval ?? 60);
  const [checking, setChecking] = useState(false);

  const checkHealthMutation = trpc.manage.checkModelHealth.useMutation();
  const updateIntervalMutation = trpc.manage.updateHealthCheckInterval.useMutation();

  const handleCheckHealth = async () => {
    setChecking(true);
    try {
      const result = await checkHealthMutation.mutateAsync({ modelId });
      if (result.healthy) {
        message.success("模型健康检查通过");
      } else {
        message.error(result.message || "模型健康检查失败");
      }
      await onRefresh();
    } catch (error: any) {
      message.error(error.message || "健康检查失败");
    } finally {
      setChecking(false);
    }
  };

  const handleUpdateInterval = async () => {
    try {
      await updateIntervalMutation.mutateAsync({ modelId, interval });
      message.success("健康检查间隔已更新");
      await onRefresh();
    } catch (error: any) {
      message.error(error.message || "更新失败");
    }
  };

  const getStatusIcon = () => {
    switch (healthStatus) {
      case "healthy":
        return <CheckCircleOutlined style={{ fontSize: 20, color: "#52c41a" }} />;
      case "unhealthy":
        return <CloseCircleOutlined style={{ fontSize: 20, color: "#ff4d4f" }} />;
      default:
        return <QuestionCircleOutlined style={{ fontSize: 20, color: "#d9d9d9" }} />;
    }
  };

  const getStatusTag = () => {
    switch (healthStatus) {
      case "healthy":
        return <Tag color="success">健康</Tag>;
      case "unhealthy":
        return <Tag color="error">异常</Tag>;
      default:
        return <Tag>未知</Tag>;
    }
  };

  const formatLastCheck = () => {
    if (!lastHealthCheck) return "从未检查";
    const date = new Date(lastHealthCheck);
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  };

  return (
    <HealthCheckContainer>
      <HealthStatusRow>
        {getStatusIcon()}
        <StatusLabel>当前状态：</StatusLabel>
        {getStatusTag()}
        <Button
          icon={<ReloadOutlined />}
          onClick={handleCheckHealth}
          loading={checking}
          size="small"
        >
          立即检查
        </Button>
      </HealthStatusRow>

      <HealthStatusRow>
        <StatusLabel>最后检查：</StatusLabel>
        <span style={{ color: "#666" }}>{formatLastCheck()}</span>
      </HealthStatusRow>

      <ConfigRow>
        <StatusLabel>自动检查间隔：</StatusLabel>
        <Select
          value={interval}
          onChange={setInterval}
          style={{ width: 150 }}
          options={[
            { label: "禁用", value: null },
            { label: "1分钟", value: 1 },
            { label: "5分钟", value: 5 },
            { label: "15分钟", value: 15 },
            { label: "30分钟", value: 30 },
            { label: "1小时", value: 60 },
            { label: "6小时", value: 360 },
            { label: "12小时", value: 720 },
            { label: "24小时", value: 1440 },
          ]}
        />
        <Button
          type="primary"
          onClick={handleUpdateInterval}
          loading={updateIntervalMutation.isLoading}
          size="small"
        >
          保存
        </Button>
      </ConfigRow>

      <HelpText>
        💡 启用自动检查后，系统将定期向模型发送测试请求以验证可用性。如果检测到异常，会自动更新状态。
      </HelpText>
    </HealthCheckContainer>
  );
};

export default HealthCheckSection;
