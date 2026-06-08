"use client";

import { FileTextOutlined, MinusCircleOutlined, PlusCircleOutlined } from "@ant-design/icons";
import { Empty, Tag, Typography } from "antd";
import React, { useMemo } from "react";

import type { AuditDocument } from "../../../types";

const { Text } = Typography;

interface DatasetDiffBlockProps {
  before?: AuditDocument[];
  after?: AuditDocument[];
  /** 无对比基线（首次提交 / CREATE）。开启后只展示提交内容（after），不与 before 做差异比较。 */
  noBaseline?: boolean;
}

const DatasetDiffBlock: React.FC<DatasetDiffBlockProps> = ({ before, after, noBaseline = false }) => {
  const { added, removed, hasSnapshot } = useMemo(() => {
    const hasSnap = Array.isArray(before) || Array.isArray(after);
    const b = before ?? [];
    const a = after ?? [];
    if (noBaseline) {
      return { hasSnapshot: hasSnap, added: a, removed: [] as AuditDocument[] };
    }
    const beforeIds = new Set(b.map((d) => d.id));
    const afterIds = new Set(a.map((d) => d.id));
    return {
      hasSnapshot: hasSnap,
      added: a.filter((d) => !beforeIds.has(d.id)),
      removed: b.filter((d) => !afterIds.has(d.id)),
    };
  }, [before, after, noBaseline]);

  const changedCount = noBaseline ? added.length : added.length + removed.length;

  return (
    <div style={{ marginBottom: 24 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 0",
          marginBottom: 8,
        }}
      >
        <Text strong style={{ fontSize: 15 }}>{noBaseline ? "数据集（提交内容）" : "数据集变更"}</Text>
        {!hasSnapshot
          ? <Tag color="default">未捕获</Tag>
          : changedCount > 0
            ? (
              <Tag color={noBaseline ? "blue" : "orange"}>
                {changedCount} {noBaseline ? "项内容" : "处变化"}
              </Tag>
            )
            : <Tag color="default">{noBaseline ? "暂无内容" : "无变化"}</Tag>}
      </div>

      {/* 仅当有数据集变更时才渲染详情表格；无变化或未捕获时只显示标题徽标 */}
      {hasSnapshot && changedCount > 0 && (
        <div
          style={{
            border: "1px solid #f0f0f0",
            borderRadius: 6,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: noBaseline ? "1fr" : "1fr 1fr",
              background: "#fafafa",
              borderBottom: "1px solid #f0f0f0",
              fontWeight: 500,
              color: "#595959",
              fontSize: 13,
            }}
          >
            {!noBaseline && (
              <div style={{ padding: "10px 16px", borderRight: "1px solid #f0f0f0" }}>
                移除的文档（{removed.length}）
              </div>
            )}
            <div style={{ padding: "10px 16px" }}>
              {noBaseline ? `提交文档（${added.length}）` : `新增的文档（${added.length}）`}
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: noBaseline ? "1fr" : "1fr 1fr",
              minHeight: 80,
            }}
          >
            {!noBaseline && (
              <div
                style={{
                  padding: 12,
                  borderRight: "1px solid #f0f0f0",
                  background: removed.length > 0 ? "#fff1f0" : "#fafafa",
                }}
              >
                {!hasSnapshot
                  ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="未捕获文档快照" />
                  : removed.length === 0
                    ? <Text type="secondary" style={{ fontStyle: "italic" }}>无</Text>
                    : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {removed.map((d) => (
                          <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <MinusCircleOutlined style={{ color: "#ff4d4f" }} />
                            <FileTextOutlined style={{ color: "#8c8c8c" }} />
                            <Text style={{ wordBreak: "break-all" }}>{d.name}</Text>
                          </div>
                        ))}
                      </div>
                    )}
              </div>
            )}

            <div
              style={{
                padding: 12,
                background: added.length > 0 ? "#f6ffed" : "#fafafa",
              }}
            >
              {!hasSnapshot
                ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="未捕获文档快照" />
                : added.length === 0
                  ? <Text type="secondary" style={{ fontStyle: "italic" }}>无</Text>
                  : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {added.map((d) => (
                        <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <PlusCircleOutlined style={{ color: "#52c41a" }} />
                          <FileTextOutlined style={{ color: "#8c8c8c" }} />
                          <Text style={{ wordBreak: "break-all" }}>{d.name}</Text>
                        </div>
                      ))}
                    </div>
                  )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatasetDiffBlock;
