"use client";

import {
  PlusOutlined,
} from "@ant-design/icons";
import { Button, Input, message,Spin,Tag,Tree } from "antd";
import React, { useMemo,useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import AddDepartmentModal from "./AddDepartmentModal";
import AddUserModal from "./AddUserModal";
import UserRightPanel from "./UserRightPanel";

const FONT_COLOR = "#4A82EA";
const BACKGROUND_COLOR = "#E3EFFF";


function findNodeById(tree: DepartmentTreeNode[], id: string | number): DepartmentTreeNode | undefined {
  for (const node of tree) {
    if (String(node.key) === String(id)) return node;
    if (node.children) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

const roleLabelMap = {
  USER: "用户",
  ADMIN: "管理员",
  LIBRARY_ADMIN: "智能体管理员",
};
const roleColorMap = {
  USER: "blue",
  ADMIN: "orange",
  LIBRARY_ADMIN: "purple",
};

interface DepartmentTreeNode {
  id: number;
  name: string;
  key: string;
  parentId: number | null;
  userCount?: number
  children?: DepartmentTreeNode[];
}


const UserManagement: React.FC = () => {
  const [selectedDeptKey, setSelectedDeptKey] = useState<string>("1");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [selectedRole, setSelectedRole] = useState<"USER" | "ADMIN" | "LIBRARY_ADMIN">("USER");
  const [expandedKeys, setExpandedKeys] = useState<string[]>(["1"]); // 默认展开第一个
  const [addUserOpen, setAddUserOpen] = useState(false);
  // 组织调整相关 state
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | number>();
  const [selectedDeptId, setSelectedDeptId] = useState<string | number>();
  const [selectedTeamId, setSelectedTeamId] = useState<string | number>();

  const [addDeptOpen, setAddDeptOpen] = useState(false);
  const { data: deptTreeData, isLoading: deptLoading,refetch: refetchDeptTree }
  = trpc.manage.departmentTreeRouter.useQuery();
  const adjustUserDepartment = trpc.manage.adjustUserDepartment.useMutation();
  const adjustUserRole = trpc.manage.adjustUserRole.useMutation();


  // 获取公司列表（第一层级）
  const companyOptions = (deptTreeData as DepartmentTreeNode[] || []).map((c) => ({
    id: c.id,
    name: c.name,
  }));

  // 获取当前公司下部门（第二层级）
  const departmentOptions = React.useMemo(() => {
    if (!selectedCompanyId || !deptTreeData) return [];
    const company = (deptTreeData as DepartmentTreeNode[]).find((c) => c.id === Number(selectedCompanyId));
    return company?.children?.map((dep) => ({
      id: dep.id,
      name: dep.name,
    })) || [];
  }, [selectedCompanyId, deptTreeData]);

  // 获取当前部门下团队（第三层级）
  const teamOptions = React.useMemo(() => {
    if (!selectedCompanyId || !selectedDeptId || !deptTreeData) return [];
    const company = (deptTreeData as DepartmentTreeNode[]).find((c) => c.id === Number(selectedCompanyId));
    const department = company?.children?.find((dep) => dep.id === Number(selectedDeptId));
    return department?.children?.map((team) => ({
      id: team.id,
      name: team.name,
    })) || [];
  }, [selectedCompanyId, selectedDeptId, deptTreeData]);

  // 组织调整确认
  function handleAdjustOrg() {
    if (
      selectedUserIds.length === 0 ||
    !selectedTeamId
    ) {
      message.warning("请选择成员和目标组织");
      return;
    }
    adjustUserDepartment.mutate(
      {
        userIds: selectedUserIds,
        departmentId: Number(selectedTeamId), // 传团队id即可
      },
      {
        onSuccess(res) {
          message.success(res.message || "组织调整成功！");
          setSelectedUserIds([]);
          refetchDeptTree();
          refetchUserData();
        },
        onError(err) {
          message.error(err.message || "组织调整失败");
        },
      },
    );
  }

  // 用户查询
  const { data:userData, isLoading:userIsLoading,refetch: refetchUserData } = trpc.manage.userRouter.useQuery({
    page: 1,
    pageSize: 100,
    department: selectedDeptKey ? Number(selectedDeptKey) : undefined,
    name: searchKeyword || undefined,
  });

  const allUsers = userData?.data || [];

  const users = useMemo(() => {
    return allUsers.filter(
      (u) =>
        (u.name.includes(searchKeyword) ||
          (u.email?.includes(searchKeyword)) ||
          u.department?.includes(searchKeyword) ||
          searchKeyword === ""),
    );
  }, [allUsers, searchKeyword]);


  function handleDeptSelect(selectedKeys: React.Key[], _info: any) {
    setSelectedDeptKey(String(selectedKeys[0]));
    setSelectedUserIds([]);
  }
  function handleUserCheck(userId: number) {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  }


  function handleRemoveSelectedUser(userId: number) {
    setSelectedUserIds((prev) => prev.filter((id) => id !== userId));
  }

  function handleAssignRole() {
    if (selectedUserIds.length === 0) {
      message.warning("请先选择成员");
      return;
    }
    adjustUserRole.mutate(
      {
        userIds: selectedUserIds,
        role: selectedRole,
      },
      {
        onSuccess(res) {
          message.success(res.message || "角色分配成功！");
          setSelectedUserIds([]);
          refetchUserData();
        },
        onError(err) {
          message.error(err.message || "角色分配失败");
        },
      },
    );
  }


  return (
    <PageWrapper>
      <HeaderBar>
        <HeaderTitle>用户管理</HeaderTitle>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          style={{ borderRadius: 10, height: 40, fontWeight: 400, fontSize: 14 }}
          onClick={() => setAddUserOpen(true)}
        >
          新增用户
        </Button>
      </HeaderBar>
      <MainWrapper>

        {/* 左侧组织树 */}
        <Sidebar>
          <SidebarHeader>
            <span style={{ color:FONT_COLOR }}>组织架构</span>
            <Button
              onClick={() => setAddDeptOpen(true)}
              type="primary"
              shape="round"
              size="small"
              style={{ float: "right", background: BACKGROUND_COLOR,color:FONT_COLOR,border:"none" }}
            >新增组织</Button>
          </SidebarHeader>
          {deptLoading ? (
            <Spin style={{ width: "100%", marginTop: 32 }} />
          ) : (
            <Tree
              treeData={deptTreeData as DepartmentTreeNode[] || []}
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
                if (node.parentId && deptTreeData) {
                  parent = findNodeById(deptTreeData as DepartmentTreeNode[], node.parentId);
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
                  selectedNode = findNodeById(deptTreeData as DepartmentTreeNode[], Number(selectedDeptKey));
                }
                if (selectedNode?.parentId) {
                  parent = findNodeById(deptTreeData as DepartmentTreeNode[], selectedNode.parentId);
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
                  <span
                    style={{
                      fontSize: 15,
                      color,
                      background,
                      borderRadius: 8,
                      padding: "2px 5px",
                      display: "inline-block",
                    }}
                  >
                    {node.name}
                    {typeof userCount === "number" && (
                      <span style={{ color: "#4A82EA", marginLeft: 2 }}>
                        （{userCount}人）
                      </span>
                    )}
                  </span>
                );
              }}
            />
          )}
        </Sidebar>

        {/* 中间内容区 */}
        <Content>
          {/* 搜索 + 已选 */}
          <div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
            <Input.Search
              placeholder="搜索成员姓名、邮箱、部门职位"
              allowClear
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              style={{ width: 340, marginRight: 32 }}
            />
            <div style={{ flex: 1 }}>
              已选择 <b>{selectedUserIds.length}</b> 人
              <span style={{ marginLeft: 12 }}>
                {users.filter((u) => selectedUserIds.includes(u.id)).map((u) => (
                  <Tag
                    key={u.id}
                    closable
                    onClose={() => handleRemoveSelectedUser(u.id)}
                    color="blue"
                    style={{ marginRight: 4, marginBottom: 2 }}
                  >
                    {u.name}
                  </Tag>
                ))}
              </span>
            </div>
          </div>
          {/* 用户卡片 */}
          <UserGrid>
            {userIsLoading && <div style={{ color: "#bbb", textAlign: "center", width: "100%" }}>加载中...</div>}
            {!userIsLoading && (userData?.data?.length === 0) && (
              <div style={{ color: "#bbb", textAlign: "center", width: "100%" }}>暂无成员</div>
            )}
            {(userData?.data || []).map((user) => (
              <UserCardStyled
                key={user.id}
                $checked={selectedUserIds.includes(user.id)}
                onClick={() => handleUserCheck(user.id)}
              >
                <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
                  <CheckCircle $checked={selectedUserIds.includes(user.id)} />
                  <span style={{ fontWeight: 500, fontSize: 16, marginLeft: 8 }}>{user.name}</span>
                  <Tag color={roleColorMap[user.role]} style={{ marginLeft: 8 }}>
                    {roleLabelMap[user.role]}
                  </Tag>
                </div>
                <div style={{ color: "#888", fontSize: 13, marginBottom: 2 }}>
                  {user.title || "暂无职位"} - {user.email || "暂无邮箱"}
                </div>
                <div style={{ color: "#bbb", fontSize: 12 }}>{user.department || ""}</div>
              </UserCardStyled>
            ))}
          </UserGrid>
        </Content>

        {/* 右侧权限设置 */}
        <UserRightPanel
          selectedRole={selectedRole}
          setSelectedRole={setSelectedRole}
          selectedUserIds={selectedUserIds}
          userData={userData?.data || []}
          handleAssignRole={handleAssignRole}
          companyOptions={companyOptions}
          departmentOptions={departmentOptions}
          teamOptions={teamOptions}
          selectedCompanyId={selectedCompanyId}
          selectedDeptId={selectedDeptId}
          selectedTeamId={selectedTeamId}
          setSelectedCompanyId={setSelectedCompanyId}
          setSelectedDeptId={setSelectedDeptId}
          setSelectedTeamId={setSelectedTeamId}
          handleAdjustOrg={handleAdjustOrg}
        />

      </MainWrapper>
      <AddUserModal
        open={addUserOpen}
        onCancel={() => setAddUserOpen(false)}
      />
      <AddDepartmentModal
        open={addDeptOpen}
        onCancel={() => setAddDeptOpen(false)}
        onSuccess={() => {
          refetchDeptTree(); // 新增成功后刷新组织树
        }}
        deptTreeData={deptTreeData as DepartmentTreeNode[]}
      />
    </PageWrapper>
  );
};

export default UserManagement;


const MainWrapper = styled.div`
  display: flex;
  flex: 1;
  height: calc(100vh - 64px);
  background: #fff;
`;

const PageWrapper = styled.div`
  height: 100vh;
  background: #fff;
  display: flex;
  flex-direction: column;
`;

const Sidebar = styled.div`
  width: 260px;
  border-right: 1px solid #f0f0f0;
  padding: 24px 16px 16px 24px;
  min-width: 220px;
  background: #fff;
  &&&& .ant-tree-node-content-wrapper {
    background-color: transparent;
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

const Content = styled.div`
  flex: 1;
  padding: 32px 32px 32px 32px;
  overflow-y: auto;
`;

const UserGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 18px;
`;

const UserCardStyled = styled.div<{ $checked: boolean }>`
  border-radius: 14px;
  border: 2px solid ${({ $checked }) => ($checked ? "#1890ff" : "#f0f0f0")};
  background: ${({ $checked }) => ($checked ? "#f6fbff" : "#fff")};
  box-shadow: none;
  transition: border-color 0.2s, background 0.2s;
  min-height: 86px;
  cursor: pointer;
  padding: 16px 18px 14px 18px;
  margin-bottom: 2px;
  &:hover {
    border-color: #1890ff;
    background: #f6fbff;
  }
`;
const CheckCircle = styled.span<{ $checked: boolean }>`
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid ${({ $checked }) => ($checked ? "#1890ff" : "#d9d9d9")};
  border-radius: 50%;
  background: ${({ $checked }) => ($checked ? "#1890ff" : "#fff")};
  box-sizing: border-box;
  position: relative;
  transition: border 0.2s, background 0.2s;
  &::after {
    content: "";
    display: ${({ $checked }) => ($checked ? "block" : "none")};
    width: 8px;
    height: 8px;
    background: #fff;
    border-radius: 50%;
    position: absolute;
    left: 3px;
    top: 3px;
  }
`;

const HeaderBar = styled.div`
  height: 64px;
  padding: 0 70px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #f0f0f0;
  justify-content: space-between;
  background: #fff;
`;

const HeaderTitle = styled.div`
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 1px;
`;
