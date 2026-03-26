import { Button, Spin, Tree } from "antd";
import React from "react";
import styled from "styled-components";

const FONT_COLOR = "#4A82EA";
const BACKGROUND_COLOR = "#E3EFFF";

interface DepartmentTreeNode {
  id: number;
  name: string;
  key: string;
  title: string;
  parentId: number | null;
  userCount?: number;
  children?: DepartmentTreeNode[];
}

interface SidebarProps {
  deptTreeData: DepartmentTreeNode[];
  deptLoading: boolean;
  selectedDeptKey: string;
  expandedKeys: string[];
  setExpandedKeys: (keys: string[]) => void;
  handleDeptSelect: (selectedKeys: React.Key[], info: any) => void;
  handleCreateDepartment: () => void;
  handleChangeDepartment: (deptName: string, id: number, parentId: number | null) => void;
  handleAddDepartment: (parentId: number) => void;
  handleDeleteDepartment: (id: number) => Promise<void>;
  findNodeById: (tree: DepartmentTreeNode[], id: string | number) => DepartmentTreeNode | undefined;
}

// 处理树数据，插入“未分配部门”节点（id为负数，key为字符串）
function addUnassignedDepartmentNodes(treeData: DepartmentTreeNode[]): DepartmentTreeNode[] {
  return treeData.map((node) => {
    if (node.children && node.children.length > 0) {
      const processedChildren = addUnassignedDepartmentNodes(node.children);
      if (node.parentId === null) {
        // 一级节点
        return { ...node, children: processedChildren };
      } else {
        // 二级节点
        const thirdLevelUserCount = processedChildren.reduce(
          (sum, child) => sum + (child.userCount || 0), 0,
        );
        const directUserCount = (node.userCount || 0) - thirdLevelUserCount;
        if (directUserCount > 0) {
          return {
            ...node,
            children: [
              ...processedChildren,
              {
                id: -Math.abs(node.id), // 负数且唯一
                key: `${node.key}-unassigned`,
                name: "其他",
                title: "其他",
                parentId: node.id,
                userCount: directUserCount,
                children: [],
              },
            ],
          };
        }
        return { ...node, children: processedChildren };
      }
    } else {
      // 叶子节点
      return { ...node };
    }
  });
}

const Sidebar: React.FC<SidebarProps> = ({
  deptTreeData,
  deptLoading,
  selectedDeptKey,
  expandedKeys,
  setExpandedKeys,
  handleDeptSelect,
  handleCreateDepartment,
  handleChangeDepartment,
  handleAddDepartment: _handleAddDepartment,
  handleDeleteDepartment,
  findNodeById,
}) => {
  const processedTreeData = addUnassignedDepartmentNodes(deptTreeData);
  const totalUserCount = deptTreeData.reduce((sum, node) => sum + (node.userCount || 0), 0);

  return (
    <SidebarWrapper>
      <SidebarHeader>
        <span style={{ color: FONT_COLOR }}>组织架构（{totalUserCount}人）</span>
        <Button
          onClick={handleCreateDepartment}
          type="primary"
          shape="round"
          size="small"
          style={{
            float: "right",
            background: BACKGROUND_COLOR,
            color: FONT_COLOR,
            border: "none",
          }}
        >
          新增组织
        </Button>
      </SidebarHeader>
      {deptLoading ? (
        <Spin style={{ width: "100%", marginTop: 32 }} />
      ) : (
        <Tree
          treeData={processedTreeData}
          selectedKeys={[selectedDeptKey]}
          expandedKeys={expandedKeys}
          onExpand={(keys) => setExpandedKeys(keys.map(String))}
          onSelect={handleDeptSelect}
          defaultExpandAll={false}
          showLine={false}
          titleRender={(node: DepartmentTreeNode) => {
            // 一级节点
            const isFirstLevel = node.parentId === null;
            // 二级节点
            let isSecondLevel = false;
            let parent: DepartmentTreeNode | undefined = undefined;
            if (node.parentId && processedTreeData) {
              parent = findNodeById(processedTreeData, node.parentId);
              isSecondLevel = parent?.parentId === null;
            }
            // 三级节点
            const isThirdLevel = !isFirstLevel && !isSecondLevel;
            // 是否选中
            const isSelected = String(node.key) === selectedDeptKey;
            // 是否选中子节点
            let selectedNode: DepartmentTreeNode | undefined = undefined;
            let isChildSelected = false;
            parent = undefined;
            if (selectedDeptKey) {
              selectedNode = findNodeById(processedTreeData, selectedDeptKey);
            }
            if (selectedNode?.parentId) {
              parent = findNodeById(processedTreeData, selectedNode.parentId);
            }
            isChildSelected = selectedNode?.parentId === node.id || parent?.parentId === node.id;
            const isHighlighted = isSelected || isChildSelected;

            let color = "#5E5E5E";
            let background = "none";

            // 一级节点变色
            if (isFirstLevel && isHighlighted) {
              color = "#4A82EA";
            }

            // 二级节点变色
            if (isSecondLevel && isHighlighted) {
              color = "#4A82EA";
              background = "#E3EFFF";
            }
            // 三级节点变色
            if (isThirdLevel && isHighlighted) {
              color = "#4A82EA";
              background = "#E3EFFF";
            }
            // 显示人数
            const userCount = typeof node.userCount === "number" ? node.userCount : undefined;

            return (
              <TreeItem color={color} background={background}>
                <div>
                  {node.name}
                  {typeof userCount === "number" && (
                    <span style={{ color: "#4A82EA", marginLeft: 2 }}>
                      （{userCount}人）
                    </span>
                  )}
                </div>
                {/* “未分配部门”节点不显示编辑/删除按钮 */}
                {node.name !== "未分配部门" && (
                  <HiddenButtonGroup>
                    <Button
                      type="text"
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleChangeDepartment(node.name, node.id, node.parentId);
                      }}
                    >
                      编辑
                    </Button>
                    <Button
                      type="text"
                      size="small"
                      danger
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteDepartment(node.id);
                      }}
                    >
                      删除
                    </Button>
                  </HiddenButtonGroup>
                )}
              </TreeItem>
            );
          }}
        />
      )}
    </SidebarWrapper>
  );
};

export default Sidebar;

// 样式
const SidebarWrapper = styled.div`
  width: 320px;
  border-right: 1px solid #f0f0f0;
  padding: 24px 16px 16px 0px;
  min-width: 220px;
  background: #fff;
  &&&& {
    .ant-tree-list-holder-inner {
      align-items: stretch;
    }
    .ant-tree-node-content-wrapper {
      background-color: transparent;
      flex: 1;
    }
  }
`;

const SidebarHeader = styled.div`
  font-weight: 600;
  font-size: 16px;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const HiddenButtonGroup = styled.div`
  display: none;
  gap: 4px;
  &&& .ant-btn-text {
    font-size: 13px;
    color: #8C8C8C;
    background: #FFFFFF;
  }
`;

const TreeItem = styled.span<{ color: string; background: string }>`
  width: 100%;
  font-size: 15px;
  color: ${({ color }) => color};
  background: ${({ background }) => background};
  border-radius: 8px;
  padding: 2px 5px;
  display: flex;
  justify-content: space-between;
  &:hover {
    background: #efefef;
    ${HiddenButtonGroup} {
      display: flex;
    }
  }
`;
