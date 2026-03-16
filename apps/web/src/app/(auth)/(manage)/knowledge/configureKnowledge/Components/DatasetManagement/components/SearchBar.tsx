// components/SearchBar.tsx
import { ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Switch } from "antd";
import React from "react";

interface SearchBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
  autoRefreshEnabled: boolean;
  onAutoRefreshChange: (enabled: boolean) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  searchTerm,
  onSearchChange,
  onRefresh,
  autoRefreshEnabled,
  onAutoRefreshChange,
}) => {
  return (
    <div style={{ marginBottom: "16px", display: "flex", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", flexGrow: 1 }}>
        <Input
          placeholder="搜索文件"
          prefix={<SearchOutlined />}
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{ width: "200px", marginRight: "8px" }}
        />
        <Button icon={<ReloadOutlined />} onClick={onRefresh} style={{ marginRight: "8px" }}>
          刷新
        </Button>
        <Switch
          checked={autoRefreshEnabled}
          onChange={onAutoRefreshChange}
          checkedChildren="开启自动刷新"
          unCheckedChildren="关闭自动刷新"
        />
      </div>
    </div>
  );
};
