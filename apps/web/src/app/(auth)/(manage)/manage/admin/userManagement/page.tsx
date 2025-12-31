"use client";

import {
  ApartmentOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SettingOutlined,
  StopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Button, Checkbox, Dropdown, Input, Menu, message, Modal, Radio, Tag, Tooltip } from "antd";
import React, { useMemo, useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import AddUserModal from "./Components/AddUserModal";
import ChangeUserDeptModal from "./Components/ChangeUserDeptModal";
import DepartmentModal from "./Components/DepartmentModal";
import EditUserModal from "./Components/EditUserModal";
import PermissionModal from "./Components/PermissionModal";
import Sidebar from "./Components/Sidebar";

const PRIMARY_COLOR = "#2597fe";

// ✅ 全部成员的特殊 key
const ALL_MEMBERS_KEY = "all-members";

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
  title: string;
  parentId: number | null;
  userCount?: number
  children?: DepartmentTreeNode[];
}

const UserManagement: React.FC = () => {
  // ✅ 初始化为 "all-members"，显示全部用户
  const [selectedDeptKey, setSelectedDeptKey] = useState<string>(ALL_MEMBERS_KEY);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchRole, setSearchRole] = useState<"USER" | "ADMIN" | "LIBRARY_ADMIN" | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [selectedRole, setSelectedRole] = useState<"USER" | "ADMIN" | "LIBRARY_ADMIN">("USER");
  const [expandedKeys, setExpandedKeys] = useState<string[]>(["1"]);

  // 组织调整相关 state
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | number>();
  const [selectedDeptId, setSelectedDeptId] = useState<string | number>();
  const [selectedTeamId, setSelectedTeamId] = useState<string | number>();

  const [action, setAction] = useState("create");
  const [deptName, setDeptName] = useState<string | null>(null);
  const [editedDeptId, setEditedDeptId] = useState<number | null>(null);
  const [parentId, setParentId] = useState<number | null>(null);

  const [openModal, setOpenModal] =
    React.useState<"addUser" | "department" | "permission" | "changeUserDept" | "editUser" | null>(null);

  const { data: deptTreeData, isLoading: deptLoading, refetch: refetchDeptTree }
    = trpc.manage.departmentTreeRouter.useQuery();
  const adjustUserDepartment = trpc.manage.adjustUserDepartment.useMutation();
  const adjustUserRole = trpc.manage.adjustUserRole.useMutation();
  const changeUserInfo = trpc.manage.changeUserInfo.useMutation();
  const appendUserDepartment = trpc.manage.appendUserDepartment.useMutation();
  const deleteUser = trpc.user.deleteUser.useMutation();
  const changeUserStatus = trpc.user.changeUserStatus.useMutation();
  const deleteDepartment = trpc.manage.deleteDepartment.useMutation();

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

  const handleActionMenuClick = ({ key }) => {
    switch (key) {
      case "permission":
        setOpenModal("permission");
        break;
      case "changeUserDept":
        setOpenModal("changeUserDept");
        break;
      case "enable":
        handleBatchChangeUserStatus(true);
        break;
      case "disable":
        handleBatchChangeUserStatus(false);
        break;
      case "delete":
        handleBatchDeleteUser();
        break;
      default:
        break;
    }
  };

  const actionMenu = (
    <Menu onClick={handleActionMenuClick}>
      <Menu.Item key="permission" icon={<UserOutlined />}>批量修改权限</Menu.Item>
      <Menu.Item key="changeUserDept" icon={<ApartmentOutlined />}>批量修改组织</Menu.Item>
      <Menu.Divider />
      <Menu.Item key="enable" icon={<CheckCircleOutlined />}>批量启用</Menu.Item>
      <Menu.Item key="disable" icon={<StopOutlined />}>批量停用</Menu.Item>
      <Menu.Item key="delete" icon={<DeleteOutlined />}>批量删除用户</Menu.Item>
    </Menu>
  );

  function handleAddOrg() {
    if (selectedUserIds.length === 0) {
      message.warning("请选择成员");
      return;
    } else if (!selectedCompanyId || !selectedDeptId) {
      message.warning("请选择组织与部门");
      return;
    }
    const departmentId = selectedTeamId ? Number(selectedTeamId) : Number(selectedDeptId);
    appendUserDepartment.mutate(
      {
        userIds: selectedUserIds,
        departmentId,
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
    if (selectedUserIds.length === 0) {
      message.warning("请选择成员");
      return;
    } else if (!selectedCompanyId || !selectedDeptId) {
      message.warning("请选择组织与部门");
      return;
    }
    const departmentId = selectedTeamId ? Number(selectedTeamId) : Number(selectedDeptId);
    adjustUserDepartment.mutate(
      {
        userIds: selectedUserIds,
        departmentId,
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

  // ✅ 修改：根据 selectedDeptKey 判断是否查询全部用户
  const {
    data: userData,
    isLoading: userIsLoading,
    refetch: refetchUserData,
  } = trpc.manage.getAllUsersInDepartment.useQuery({
    // ✅ 如果是 "all-members"，传递 null 或特殊标记来获取全部用户
    department: selectedDeptKey === ALL_MEMBERS_KEY
      ? null
      : (selectedDeptKey.includes("-unassigned")
        ? Number(selectedDeptKey.split("-")[0])
        : Number(selectedDeptKey)),
    name: searchKeyword || undefined,
    role: searchRole || undefined,
    onlyUnassigned: selectedDeptKey.includes("-unassigned") ? true : false,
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

  const selectedUserRole = selectedUserIds.length === 1 ?
    (userData?.data || []).find((u) => u.id === selectedUserIds[0])?.role : undefined;

  function handleDeptSelect(selectedKeys: React.Key[], _info: any) {
    // ✅ 如果点击的是"全部成员"，设置为 ALL_MEMBERS_KEY
    const key = String(selectedKeys[0]);
    setSelectedDeptKey(key);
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
          setSelectedUserIds([]);
          setOpenModal(null);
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
    setOpenModal("department");
  };

  const handleAddDepartment = (parentDeptId: number) => {
    setAction("create");
    setDeptName(null);
    setEditedDeptId(null);
    setParentId(parentDeptId);
    setOpenModal("department");
  };

  const handleChangeDepartment = (deptName: string, id: number, parentDeptId: number | null) => {
    setAction("change");
    setDeptName(deptName);
    setEditedDeptId(id);
    setParentId(parentDeptId);
    setOpenModal("department");
  };

  const handleDeleteUser = (id: number) => {
    const user = userData?.data.find((u) => u.id === id);
    if (!user) {
      message.error("未找到要删除的用户");
      return;
    }
    Modal.confirm({
      title: "确认删除",
      content: `确定要删除用户：${user.name}（ID：${user.identity}）吗？`,
      okText: "确认删除",
      cancelText: "取消",
      okType: "danger",
      onOk: async () => {
        try {
          await deleteUser.mutateAsync({ userId: user.id });
          message.success(`用户：${user.name}（ID：${user.identity}）删除成功`);
          refetchUserData();
        } catch (error: any) {
          message.error(`删除失败: ${error.message}`);
        }
      },
    });
  };

  const handleBatchDeleteUser = () => {
    const usersToDelete = (userData?.data || []).filter((u) => selectedUserIds.includes(u.id));
    if (usersToDelete.length === 0) {
      message.error("未找到要删除的用户");
      return;
    }
    Modal.confirm({
      title: "确认删除",
      content: <>
        <div>确定要删除以下用户：</div>
        {usersToDelete.map((u) => <div>{u.name}（ID：{u.identity}）</div>)}
      </>,
      okText: "确认删除",
      cancelText: "取消",
      okType: "danger",
      onOk: async () => {
        try {
          await Promise.all(selectedUserIds.map((userId) => deleteUser.mutateAsync({ userId })));
          message.success(`${usersToDelete.length} 位用户删除成功`);
          setSelectedUserIds([]);
          refetchUserData();
        } catch (error: any) {
          message.error(`删除失败: ${error.message}`);
        }
      },
    });
  };

  const handleChangeUserStatus = (userId: number) => {
    const user = userData?.data.find((u) => u.id === userId);
    if (!user) {
      message.error("未找到目标用户");
      return;
    }
    // ✅ 修改：enabled 现在是 number（0 或 1），需要转换为 boolean
    const isCurrentlyEnabled = user.enabled === 1;
    const enabled = !isCurrentlyEnabled;
    const text = enabled ? "启用" : "停用";
    try {
      changeUserStatus.mutate(
        { userId, enabled },
        {
          onSuccess: () => {
            message.success(`用户：${user.name}（ID：${user.identity}）已${text}`);
            refetchUserData();
          },
        },
      );
    } catch (error: any) {
      message.error(`${text}失败: ${error.message}`);
    }
  };

  const handleBatchChangeUserStatus = (enabled: boolean) => {
    const text = enabled ? "启用" : "停用";

    const usersToDisable = (userData?.data || []).filter((u) => selectedUserIds.includes(u.id));
    if (usersToDisable.length === 0) {
      message.error(`未找到要${text}的用户`);
      return;
    }
    try {
      Promise.all(
        selectedUserIds.map((userId) => changeUserStatus.mutateAsync({ userId, enabled })),
      ).then(() => {
        message.success(`${usersToDisable.length} 位用户已${text}`);
        setSelectedUserIds([]);
        refetchUserData();
      });
    } catch (error: any) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      message.error(`批量${text}失败: ${errorMessage}`);
    }
  };

  const handleDeleteDepartment = async (id: number) => {
    Modal.confirm({
      title: "确认删除",
      content: "删除该组织将无法恢复，是否继续？",
      okText: "确认",
      cancelText: "取消",
      onOk: async () => {
        try {
          await deleteDepartment.mutateAsync({ id });
          await refetchDeptTree();
          message.success("删除组织成功");
        } catch (err: any) {
          message.error("删除组织失败：" + (err.message ?? "未知错误"));
        }
      },
    });
  };

  return (
    <PageWrapper>
      <HeaderBar>
        <HeaderTitle>用户管理</HeaderTitle>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          style={{ borderRadius: 10, height: 40, fontWeight: 400, fontSize: 14 }}
          onClick={() => setOpenModal("addUser")}
        >
          新增用户
        </Button>
      </HeaderBar>
      <MainWrapper>
        {/* 左侧组织树 */}
        <Sidebar
          deptTreeData={deptTreeData as DepartmentTreeNode[] || []}
          deptLoading={deptLoading}
          selectedDeptKey={selectedDeptKey}
          expandedKeys={expandedKeys}
          setExpandedKeys={setExpandedKeys}
          handleDeptSelect={handleDeptSelect}
          handleCreateDepartment={handleCreateDepartment}
          handleChangeDepartment={handleChangeDepartment}
          handleAddDepartment={handleAddDepartment}
          handleDeleteDepartment={handleDeleteDepartment}
          findNodeById={findNodeById}
        />

        {/* 中间内容区 */}
        <Content>
          {/* 搜索 + 已选 */}
          <div style={{ display: "flex", alignItems: "center", marginBottom: 15 }}>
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
          <ActionBar>
            {/* 筛选 */}
            <FilterRadioGroup>
              <Radio.Group
                value={searchRole}
                onChange={(e) => {
                  setSearchRole(e.target.value);
                  setSelectedUserIds([]);
                }}
              >
                <StyledRadioButton value={null}>全部</StyledRadioButton>
                <StyledRadioButton value={"ADMIN"}>管理员</StyledRadioButton>
                <StyledRadioButton value={"LIBRARY_ADMIN"}>智能体管理员</StyledRadioButton>
                <StyledRadioButton value={"USER"}>普通用户</StyledRadioButton>
              </Radio.Group>
            </FilterRadioGroup>

            {/* 操作按钮 */}
            <BatchActionBar length={selectedUserIds.length}>
              <StyledCheckbox
                checked={selectedUserIds.length === userData?.data?.length && userData?.data?.length > 0}
                indeterminate={selectedUserIds.length > 0 && selectedUserIds.length < (userData?.data?.length ?? 0)}
                onChange={(e) => {
                  setSelectedUserIds(e.target.checked ? userData!.data.map((item) => item.id) : []);
                }}
              >
                {selectedUserIds.length === userData?.data?.length && userData?.data?.length > 0 ? "取消全选" : "全选"}
              </StyledCheckbox>
              <Dropdown overlay={actionMenu} trigger={["click"]}>
                <Button icon={<SettingOutlined />}>
                  批量操作
                </Button>
              </Dropdown>
            </BatchActionBar>
          </ActionBar>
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
                // ✅ 修改：enabled 现在是 number，需要转换为 boolean 用于样式
                enabled={user.enabled === 1}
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
                  <div>ID: {user.identity}</div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <EllipsisSpan text={user.title || "暂无职位"} />
                    -
                    <EllipsisSpan text={user.email || "暂无邮箱"} />
                  </div>
                </div>
                <div style={{ color: "#bbb", fontSize: 12 }}>{user.department || ""}</div>
                <div style={{ margin: "10px 0 4px 0", borderTop: "1px solid #dde1e5" }} />
                <StyledButtonGroup>
                  <Tooltip title="编辑">
                    <Button
                      shape="circle"
                      icon={<EditOutlined />}
                      type="text"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedUserIds([user.id]);
                        setOpenModal("editUser");
                      }}
                    />
                  </Tooltip>
                  {/* ✅ 修改：enabled 现在是 number，需要转换为 boolean 判断 */}
                  <Tooltip title={user.enabled === 1 ? "停用" : "启用"}>
                    <Button
                      shape="circle"
                      icon={user.enabled === 1 ? <StopOutlined /> : <CheckCircleOutlined />}
                      type="text"
                      onClick={() => handleChangeUserStatus(user.id)}
                    />
                  </Tooltip>
                  <Tooltip title="删除">
                    <Button
                      shape="circle"
                      icon={<DeleteOutlined />}
                      type="text"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteUser(user.id);
                      }}
                    />
                  </Tooltip>
                </StyledButtonGroup>
              </UserCardStyled>
            ))}
          </UserGrid>
        </Content>
      </MainWrapper>
      <AddUserModal
        open={openModal === "addUser"}
        onCancel={() => setOpenModal(null)}
        onSuccess={() => {
          refetchUserData();
        }}
      />
      <DepartmentModal
        action={action}
        deptName={deptName}
        id={editedDeptId}
        parentId={parentId}
        open={openModal === "department"}
        onCancel={() => setOpenModal(null)}
        onSuccess={() => {
          refetchDeptTree();
        }}
        deptTreeData={deptTreeData as DepartmentTreeNode[]}
      />
      <PermissionModal
        open={openModal === "permission"}
        onCancel={() => setOpenModal(null)}
        userData={userData?.data || []}
        selectedRole={selectedRole}
        setSelectedRole={setSelectedRole}
        selectedUserIds={selectedUserIds}
        handleAssignRole={handleAssignRole}
      />
      <ChangeUserDeptModal
        open={openModal === "changeUserDept"}
        onCancel={() => setOpenModal(null)}
        userData={userData?.data || []}
        companyOptions={companyOptions}
        departmentOptions={departmentOptions}
        teamOptions={teamOptions}
        selectedUserIds={selectedUserIds}
        selectedCompanyId={selectedCompanyId}
        selectedDeptId={selectedDeptId}
        selectedTeamId={selectedTeamId}
        setSelectedCompanyId={setSelectedCompanyId}
        setSelectedDeptId={setSelectedDeptId}
        setSelectedTeamId={setSelectedTeamId}
        handleAddOrg={handleAddOrg}
        handleAdjustOrg={handleAdjustOrg}
      />
      <EditUserModal
        open={openModal === "editUser"}
        onFinish={handleFinish}
        onCancel={() => setOpenModal(null)}
        userData={userData?.data || []}
        selectedUserIds={selectedUserIds}
        selectedUserRole={selectedUserRole}
        companyOptions={companyOptions}
        departmentOptions={departmentOptions}
        teamOptions={teamOptions}
        selectedCompanyId={selectedCompanyId}
        selectedDeptId={selectedDeptId}
        selectedTeamId={selectedTeamId}
        setSelectedCompanyId={setSelectedCompanyId}
        setSelectedDeptId={setSelectedDeptId}
        setSelectedTeamId={setSelectedTeamId}
        handleAddOrg={handleAddOrg}
        handleAdjustOrg={handleAdjustOrg}
        selectedRole={selectedRole}
        setSelectedRole={setSelectedRole}
        handleAssignRole={handleAssignRole}
      />
    </PageWrapper>
  );
};

export default UserManagement;

// 样式同原来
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

const UserCardStyled = styled.div<{ $checked: boolean, enabled: boolean }>`
  ${({ enabled }) => !enabled && `
    & * {
      color: #c7c7c7 !important;
    }
    & .ant-tag {
      opacity: 0 !important;
    }
  `}
  border-radius: 14px;
  border: 2px solid ${({ $checked }) => ($checked ? "#1890ff" : "#f0f0f0")};
  background: ${({ $checked }) => ($checked ? "#f6fbff" : "#fff")};
  box-shadow: none;
  transition: border-color 0.2s, background 0.2s;
  min-height: 86px;
  cursor: pointer;
  padding: 16px 18px 4px 18px;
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

const FilterRadioGroup = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  && .ant-radio-group {
    display: flex;
    gap: 5px;
    .ant-radio-button-wrapper::before {
      content: none;
    }
  }
`;

const StyledRadioButton = styled(Radio.Button)`
  && {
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

const StyledButtonGroup = styled.div`
  display: flex;
  justify-content: end;
`;

const ActionBar = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 16px;
`;

const BatchActionBar = styled.div<{ length: number }>`
    display: ${({ length }) => length > 0 ? "flex" : "none"};
    height: 32px;
    gap: 16px;
`;

const StyledCheckbox = styled(Checkbox)`
  &&& {
    align-items: center;
    border: 1px solid #d9d9d9;
    border-radius: 8px;
    padding: 0 2px 0 10px;
  }
`;

const EllipsisSpan: React.FC<{ text: string }> = ({ text }) => {
  return (
    <Tooltip title={text}>
      <span
        style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {text}
      </span>
    </Tooltip>
  );
};
