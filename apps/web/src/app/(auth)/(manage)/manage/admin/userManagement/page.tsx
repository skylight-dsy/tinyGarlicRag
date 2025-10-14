"use client";

import {
  PlusOutlined,
} from "@ant-design/icons";
import { Button, Input, message,Spin,Tag,Tree } from "antd";
import React, { useEffect, useMemo,useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import AddUserModal from "./AddUserModal";
import DepartmentModal from "./DepartmentModal";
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

  const [deptOpen, setDeptOpen] = useState(false);
  const [action, setAction] = useState("create");
  const [deptName, setDeptName] = useState<string | null>(null);
  const [editedDeptId, setEditedDeptId] = useState<number | null>(null);
  const [parentId, setParentId] = useState<number | null>(null);

  const [rightTab, setRightTab] = React.useState<"permission" | "org" | "user">("permission");

  const { data: deptTreeData, isLoading: deptLoading,refetch: refetchDeptTree }
  = trpc.manage.departmentTreeRouter.useQuery();
  const adjustUserDepartment = trpc.manage.adjustUserDepartment.useMutation();
  const adjustUserRole = trpc.manage.adjustUserRole.useMutation();
  const changeUserInfo = trpc.manage.changeUserInfo.useMutation();
  const appendUserDepartment = trpc.manage.appendUserDepartment.useMutation();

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

  function handleAddOrg() {
    appendUserDepartment.mutate(
      {
        userIds: selectedUserIds,
        departmentId: Number(selectedTeamId),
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
  const {
    data:userData,
    isLoading:userIsLoading,
    refetch: refetchUserData,
  } = trpc.manage.getAllUsersInDepartment.useQuery({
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
    if (rightTab === "user") {
      // 仅允许单选
      setSelectedUserIds((prev) =>
        prev.includes(userId) ? [] : [userId],
      );
    } else {
      setSelectedUserIds((prev) =>
        prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
      );
    }
  }

  useEffect(() => {
    // 切换到用户详情tab时，确保只选中一个用户
    if (rightTab === "user" && selectedUserIds.length > 1) {
      setSelectedUserIds((prev) => [prev[0]]);
    }
  }, [rightTab]);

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

  const handleFinish = (values: any) => {
    if (!selectedUserIds[0]) return;
    changeUserInfo.mutate(
      {
        id: selectedUserIds[0],
        identity: values.identity,
        name: values.name,
        phone: values.phone,
        email: values.email,
        title: values.title,
        remark: values.remark,
      },
      {
        onSuccess(res) {
          message.success(res.message || "用户信息修改成功！");
          refetchUserData();
        },
        onError(err) {
          message.error(err.message || "用户信息修改失败");
        },
      },
    );
  };

  const handleCreateDepartment = () => {
    setAction("create");
    setDeptName(null);
    setEditedDeptId(null);
    setParentId(null);
    setDeptOpen(true);
  };

  const handleAddDepartment = (parentDeptId: number) => {
    setAction("create");
    setDeptName(null);
    setEditedDeptId(null);
    setParentId(parentDeptId);
    setDeptOpen(true);
  };

  const handleChangeDepartment = (deptName: string, id: number, parentDeptId: number | null) => {
    setAction("change");
    setDeptName(deptName);
    setEditedDeptId(id);
    setParentId(parentDeptId);
    setDeptOpen(true);
  };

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
              onClick={handleCreateDepartment}
              type="primary"
              shape="round"
              size="small"
              style={{ float: "right", background: BACKGROUND_COLOR,color:FONT_COLOR,border:"none" }}
            >
              新增组织
            </Button>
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
                  <TreeItem color={color} background={background}>
                    <div>
                      {node.name}
                      {typeof userCount === "number" && (
                        <span style={{ color: "#4A82EA", marginLeft: 2 }}>
                          （{userCount}人）
                        </span>
                      )}
                    </div>
                    <HiddenButtonGroup>
                      <Button
                        type="text"
                        size="small"
                        onClick={() => handleChangeDepartment(node.name, node.id, node.parentId)}
                      >
                        编辑
                      </Button>
                      {(isFirstLevel || isSecondLevel) && (
                        <Button type="text" size="small" onClick={() => handleAddDepartment(node.id)}>
                          添加
                        </Button>
                      )}
                    </HiddenButtonGroup>
                  </TreeItem>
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
          rightTab={rightTab}
          setRightTab={setRightTab}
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
          handleAddOrg={handleAddOrg}
          onFinish={handleFinish}
        />

      </MainWrapper>
      <AddUserModal
        open={addUserOpen}
        onCancel={() => setAddUserOpen(false)}
      />
      <DepartmentModal
        action={action}
        deptName={deptName}
        id={editedDeptId}
        parentId={parentId}
        open={deptOpen}
        onCancel={() => setDeptOpen(false)}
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
  width: 320px;
  border-right: 1px solid #f0f0f0;
  padding: 24px 16px 16px 24px;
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

const HiddenButtonGroup = styled.div`
  display: none;
  gap: 4px;
  &&& .ant-btn {
    font-size: 13px;
    color: #8C8C8C;
    background: #FFFFFF;
  }
`;

const TreeItem = styled.span<{ color: string, background: string }>`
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
