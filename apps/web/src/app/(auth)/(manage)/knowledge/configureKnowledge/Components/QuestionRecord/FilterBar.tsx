"use client";
import { SearchOutlined } from "@ant-design/icons";
import { Col, DatePicker, Input, Radio } from "antd";
import dayjs, { Dayjs } from "dayjs";
import React from "react";
import styled from "styled-components";

const { RangePicker } = DatePicker;

const PRIMARY_COLOR = "#2597fe";

// Styled Components
const FilterRow = styled.div`
  margin-bottom: 16px;
  flex-wrap: wrap;
  align-items: center;
  display: flex;
`;

export const StyledRadioButton = styled(Radio.Button)`
  && {
    width: 75px;
    height: 32px;
    padding: 0px;
    border-radius: 8px !important;
    border: 1px solid #e3e7ed !important;
    background: #fff !important;
    color: #595959 !important;
    font-size: 14px;
    font-weight: 400;
    margin-right: 8px;
    transition: all 0.2s;
    // 文字居中
    text-align: center;

    &.ant-radio-button-wrapper-checked {
      background: ${PRIMARY_COLOR} !important;
      color: #fff !important;
      border-color: ${PRIMARY_COLOR} !important;
      z-index: 1;
    }
    &:not(.ant-radio-button-wrapper-checked):hover {
      color: ${PRIMARY_COLOR} !important;
      border-color: ${PRIMARY_COLOR} !important;
      background: #fff !important;
    }
    &:last-child {
      margin-right: 0;
    }
  }
`;

const FilterRadioGroup = styled.div`
  display: flex;
  align-items: center;
  margin-left: 24px;
  && .ant-radio-group {
    display: flex;
    gap: 5px;
    .ant-radio-button-wrapper::before {
      content: none;
    }
  }
`;

interface FilterBarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  dateRange: [Dayjs, Dayjs] | undefined;
  handleDateChange: (dates: [Dayjs | null, Dayjs | null] | null, dateStrings: [string, string]) => void;
  isAnswered: boolean | null;
  setIsAnswered: (v: boolean | null) => void;
  isProcessed: boolean | null;
  setIsProcessed: (v: boolean | null) => void;
}

const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  setSearchQuery,
  dateRange,
  handleDateChange,
  isAnswered,
  setIsAnswered,
  isProcessed,
  setIsProcessed,
}) => {
  return (
    <FilterRow>
      <Col>
        搜索问题：
        <Input
          allowClear
          placeholder="搜索问题"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ width: 150 }}
          prefix={<SearchOutlined />}
        />
      </Col>
      <Col>
        <span style={{ marginLeft:"24px" }}>时间范围：</span>
        <RangePicker
          allowClear
          value={dateRange}
          onChange={ handleDateChange}
          style={{ width: 235 }}
          presets={[
            { label: "最近1天", value: [dayjs().subtract(1, "day"), dayjs()]},
            { label: "最近7天", value: [dayjs().subtract(7, "day"), dayjs()]},
            { label: "最近1个月", value: [dayjs().subtract(1, "month"), dayjs()]},
          ]}
          placeholder={["开始时间", "结束时间"]}
        />
      </Col>
      <Col>
        <FilterRadioGroup>
          <span style={{ marginRight: 8, color: "#888" }}>是否已回答</span>
          <Radio.Group value={isAnswered} onChange={(e) => setIsAnswered(e.target.value)}>
            <StyledRadioButton value={true}>已回答</StyledRadioButton>
            <StyledRadioButton value={false}>未回答</StyledRadioButton>
            <StyledRadioButton value={null}>全部</StyledRadioButton>
          </Radio.Group>
        </FilterRadioGroup>
      </Col>
      <Col>
        <FilterRadioGroup>
          <span style={{ marginRight: 8, color: "#888" }}>问题状态</span>
          <Radio.Group value={isProcessed} onChange={(e) => setIsProcessed(e.target.value)}>
            <StyledRadioButton value={true}>已处理</StyledRadioButton>
            <StyledRadioButton value={false}>未处理</StyledRadioButton>
            <StyledRadioButton value={null}>全部</StyledRadioButton>
          </Radio.Group>
        </FilterRadioGroup>
      </Col>
    </FilterRow>
  );
};

export default FilterBar;
