// UserManagement/index.tsx

"use client";

import { PlusOutlined } from "@ant-design/icons";
import React, { useMemo, useState } from "react";
import PageWrapper from "src/app/(auth)/(manage)/manage/admin/Components/PageWrapper";
import { trpc } from "src/server/trpc/api";

import ActionMenu from "./Components/ActionMenu";
import AddUserModal from "./Components/AddUserModal";
import ChangeUserDeptModal from "./Components/ChangeUserDeptModal";
import DepartmentModal from "./Components/DepartmentModal";
import EditUserModal from "./Components/EditUserModal";
import PermissionModal from "./Components/PermissionModal";
import Sidebar from "./Components/Sidebar";
import UserCard from "./Components/UserCard";
import UserFilterBar from "./Components/UserFilterBar";
import UserSearchBar from "./Components/UserSearchBar";
import { ALL_MEMBERS_KEY } from "./constants";
import { findNodeById, useDepartmentTree } from "./hooks/useDepartmentTree";
import { useUserActions } from "./hooks/useUserActions";
import { ContentWrapper, MainContent, UserGrid } from "./styles";
import { ModalType, User, UserRole } from "./types";

const UserManagement: React.FC = () => {
  // 状态管理
  const [selectedDeptKey, setSelectedDeptKey] = useState<string>(ALL_MEMBERS_KEY);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchRole, setSearchRole] = useState<UserRole | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [selectedRole, setSelectedRole] = useState<UserRole>("USER");
  const [expandedKeys, setExpandedKeys] = useState<string[]>(["1"]);

  // 组织调整相关 state
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | number>();
  const [selectedDeptId, setSelectedDeptId] = useState<string | number>();
  const [selectedTeamId, setSelectedTeamId] = useState<string | number>();

  // 部门弹窗相关 state
  const [action, setAction] = useState("create");
  const [deptName, setDeptName] = useState<string | null>(null);
  const [editedDeptId, setEditedDeptId] = useState<number | null>(null);
  const [parentId, setParentId] = useState<number | null>(null);

  const [openModal, setOpenModal] = useState<ModalType>(null);

  // 使用自定义 hooks
  const {
    deptTreeData,
    deptLoading,
    refetchDeptTree,
    companyOptions,
    departmentOptions,
    teamOptions,
  } = useDepartmentTree(selectedCompanyId, selectedDeptId);

  // 获取用户数据
  const {
    data: userData,
    isLoading: userIsLoading,
    refetch: refetchUserData,
  } = trpc.manage.getAllUsersInDepartment.useQuery({
    department:
      selectedDeptKey === ALL_MEMBERS_KEY
        ? null
        : selectedDeptKey.includes("-unassigned")
          ? Number(selectedDeptKey.split("-")[0])
          : Number(selectedDeptKey),
    name: searchKeyword || undefined,
    role: searchRole || undefined,
    onlyUnassigned: selectedDeptKey.includes("-unassigned") ? true : false,
  });

  const users = useMemo(() => {
    const allUsers = (userData?.data || []) as User[];
    return allUsers.filter(
      (u) =>
        u.name.includes(searchKeyword) ||
        u.email?.includes(searchKeyword) ||
        u.department?.includes(searchKeyword) ||
        searchKeyword === "",
    );
  }, [userData?.data, searchKeyword]);

  // 使用用户操作 hook
  const {
    handleAddOrg,
    handleAdjustOrg,
    handleAssignRole,
    handleFinish,
    handleDeleteUser,
    handleBatchDeleteUser,
    handleChangeUserStatus,
    handleBatchChangeUserStatus,
    handleDeleteDepartment,
  } = useUserActions({
    selectedUserIds,
    setSelectedUserIds,
    userData: userData?.data as User[] | undefined,
    refetchUserData,
    refetchDeptTree,
    selectedCompanyId,
    selectedDeptId,
    selectedTeamId,
    selectedRole,
  });

  const selectedUserRole =
    selectedUserIds.length === 1
      ? (userData?.data || []).find((u) => u.id === selectedUserIds[0])?.role
      : undefined;

  const switchDepartment = (key: string) => {
    setSelectedDeptKey(key);
    setSelectedUserIds([]);
  };

  // 事件处理函数
  const handleDeptSelect = (selectedKeys: React.Key[]) => {
    const key = selectedKeys[0] ? String(selectedKeys[0]) : ALL_MEMBERS_KEY;
    switchDepartment(key);
  };

  const handleUserCheck = (userId: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleRemoveSelectedUser = (userId: number) => {
    setSelectedUserIds((prev) => prev.filter((id) => id !== userId));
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

  const handleEditUser = (userId: number) => {
    setSelectedUserIds([userId]);
    setOpenModal("editUser");
  };

  const actionMenu = (
    <ActionMenu
      setOpenModal={setOpenModal}
      handleBatchChangeUserStatus={handleBatchChangeUserStatus}
      handleBatchDeleteUser={handleBatchDeleteUser}
    />
  );

  return (
    <PageWrapper
      title="用户管理"
      rightButton={{
        content: "新增用户",
        icon: <PlusOutlined />,
        onClick: () => setOpenModal("addUser"),
      }}
    >
      <ContentWrapper>
        {/* 左侧组织树 */}
        <Sidebar
          deptTreeData={deptTreeData}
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

        {/* 右侧内容区 */}
        <MainContent>
          <UserSearchBar
            searchKeyword={searchKeyword}
            setSearchKeyword={setSearchKeyword}
            selectedUserIds={selectedUserIds}
            users={users}
            onRemoveSelectedUser={handleRemoveSelectedUser}
          />

          <UserFilterBar
            searchRole={searchRole}
            setSearchRole={setSearchRole}
            setSelectedUserIds={setSelectedUserIds}
            selectedUserIds={selectedUserIds}
            userData={userData?.data as User[] | undefined}
            actionMenu={actionMenu}
          />

          {/* 用户卡片 */}
          <UserGrid>
            {userIsLoading && (
              <div style={{ color: "#bbb", textAlign: "center", width: "100%" }}>加载中...</div>
            )}
            {!userIsLoading && userData?.data?.length === 0 && (
              <div style={{ color: "#bbb", textAlign: "center", width: "100%" }}>暂无成员</div>
            )}
            {(userData?.data || []).map((user) => (
              <UserCard
                key={user.id}
                user={user as User}
                checked={selectedUserIds.includes(user.id)}
                onCheck={handleUserCheck}
                onEdit={handleEditUser}
                onChangeStatus={handleChangeUserStatus}
                onDelete={handleDeleteUser}
              />
            ))}
          </UserGrid>
        </MainContent>
      </ContentWrapper>

      {/* 弹窗组件 */}
      <AddUserModal
        open={openModal === "addUser"}
        onCancel={() => setOpenModal(null)}
        onSuccess={() =>
        {
          refetchDeptTree();
          refetchUserData(); }}
      />
      <DepartmentModal
        action={action}
        deptName={deptName}
        id={editedDeptId}
        parentId={parentId}
        open={openModal === "department"}
        onCancel={() => setOpenModal(null)}
        onSuccess={() => refetchDeptTree()}
        deptTreeData={deptTreeData}
        switchDepartment={switchDepartment}
      />
      <PermissionModal
        open={openModal === "permission"}
        onCancel={() => setOpenModal(null)}
        userData={(userData?.data || []) as User[]}
        selectedRole={selectedRole}
        setSelectedRole={setSelectedRole}
        selectedUserIds={selectedUserIds}
        handleAssignRole={handleAssignRole}
      />
      <ChangeUserDeptModal
        open={openModal === "changeUserDept"}
        onCancel={() => setOpenModal(null)}
        userData={(userData?.data || []) as User[]}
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
        onFinish={(values) => {
          handleFinish(values);
          setOpenModal(null);
        }}
        onCancel={() => setOpenModal(null)}
        userData={(userData?.data || []) as User[]}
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
