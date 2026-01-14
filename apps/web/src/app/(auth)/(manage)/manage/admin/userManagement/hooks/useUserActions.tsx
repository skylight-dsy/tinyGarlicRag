// UserManagement/hooks/useUserActions.ts

import { message, Modal } from "antd";
import React from "react";
import { trpc } from "src/server/trpc/api";

import { User, UserRole } from "../types";

interface UseUserActionsProps {
  selectedUserIds: number[];
  setSelectedUserIds: React.Dispatch<React.SetStateAction<number[]>>;
  userData: User[] | undefined;
  refetchUserData: () => void;
  refetchDeptTree: () => void;
  selectedCompanyId?: string | number;
  selectedDeptId?: string | number;
  selectedTeamId?: string | number;
  selectedRole: UserRole;
}

export function useUserActions({
  selectedUserIds,
  setSelectedUserIds,
  userData,
  refetchUserData,
  refetchDeptTree,
  selectedCompanyId,
  selectedDeptId,
  selectedTeamId,
  selectedRole,
}: UseUserActionsProps) {
  const adjustUserDepartment = trpc.manage.adjustUserDepartment.useMutation();
  const adjustUserRole = trpc.manage.adjustUserRole.useMutation();
  const changeUserInfo = trpc.manage.changeUserInfo.useMutation();
  const appendUserDepartment = trpc.manage.appendUserDepartment.useMutation();
  const deleteUser = trpc.user.deleteUser.useMutation();
  const changeUserStatus = trpc.user.changeUserStatus.useMutation();
  const deleteDepartment = trpc.manage.deleteDepartment.useMutation();

  // 添加组织
  const handleAddOrg = () => {
    if (selectedUserIds.length === 0) {
      message.warning("请选择成员");
      return;
    } else if (!selectedCompanyId || !selectedDeptId) {
      message.warning("请选择组织与部门");
      return;
    }
    const departmentId = selectedTeamId ? Number(selectedTeamId) : Number(selectedDeptId);
    appendUserDepartment.mutate(
      { userIds: selectedUserIds, departmentId },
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
  };

  // 调整组织
  const handleAdjustOrg = () => {
    if (selectedUserIds.length === 0) {
      message.warning("请选择成员");
      return;
    } else if (!selectedCompanyId || !selectedDeptId) {
      message.warning("请选择组织与部门");
      return;
    }
    const departmentId = selectedTeamId ? Number(selectedTeamId) : Number(selectedDeptId);
    adjustUserDepartment.mutate(
      { userIds: selectedUserIds, departmentId },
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
  };

  // 分配角色
  const handleAssignRole = () => {
    if (selectedUserIds.length === 0) {
      message.warning("请先选择成员");
      return;
    }
    adjustUserRole.mutate(
      { userIds: selectedUserIds, role: selectedRole },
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
  };

  // 修改用户信息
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
        },
        onError(err) {
          message.error(err.message || "用户信息修改失败");
        },
      },
    );
  };

  // 删除单个用户
  const handleDeleteUser = (id: number) => {
    const user = userData?.find((u) => u.id === id);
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

  // 批量删除用户
  const handleBatchDeleteUser = () => {
    const usersToDelete = (userData || []).filter((u) => selectedUserIds.includes(u.id));
    if (usersToDelete.length === 0) {
      message.error("未找到要删除的用户");
      return;
    }
    Modal.confirm({
      title: "确认删除",
      content: (
        <>
          <div>确定要删除以下用户：</div>
          {usersToDelete.map((u) => (
            <div key={u.id}>
              {u.name}（ID：{u.identity}）
            </div>
          ))}
        </>
      ),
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

  // 修改用户状态
  const handleChangeUserStatus = (userId: number) => {
    const user = userData?.find((u) => u.id === userId);
    if (!user) {
      message.error("未找到目标用户");
      return;
    }
    const isCurrentlyEnabled = user.enabled === 1;
    const enabled = !isCurrentlyEnabled;
    const text = enabled ? "启用" : "停用";
    changeUserStatus.mutate(
      { userId, enabled },
      {
        onSuccess: () => {
          message.success(`用户：${user.name}（ID：${user.identity}）已${text}`);
          refetchUserData();
        },
        onError: (error: any) => {
          message.error(`${text}失败: ${error.message}`);
        },
      },
    );
  };

  // 批量修改用户状态
  const handleBatchChangeUserStatus = (enabled: boolean) => {
    const text = enabled ? "启用" : "停用";
    const usersToChange = (userData || []).filter((u) => selectedUserIds.includes(u.id));
    if (usersToChange.length === 0) {
      message.error(`未找到要${text}的用户`);
      return;
    }
    Promise.all(selectedUserIds.map((userId) => changeUserStatus.mutateAsync({ userId, enabled })))
      .then(() => {
        message.success(`${usersToChange.length} 位用户已${text}`);
        setSelectedUserIds([]);
        refetchUserData();
      })
      .catch((error: any) => {
        const errorMessage = error instanceof Error ? error.message : "未知错误";
        message.error(`批量${text}失败: ${errorMessage}`);
      });
  };

  // 删除部门
  const handleDeleteDepartment = async (id: number) => {
    Modal.confirm({
      title: "确认删除",
      content: "删除该组织将无法恢复，是否继续？",
      okText: "确认",
      cancelText: "取消",
      onOk: async () => {
        try {
          await deleteDepartment.mutateAsync({ id });
          refetchDeptTree();
          message.success("删除组织成功");
        } catch (err: any) {
          message.error("删除组织失败：" + (err.message ?? "未知错误"));
        }
      },
    });
  };

  return {
    handleAddOrg,
    handleAdjustOrg,
    handleAssignRole,
    handleFinish,
    handleDeleteUser,
    handleBatchDeleteUser,
    handleChangeUserStatus,
    handleBatchChangeUserStatus,
    handleDeleteDepartment,
  };
}
