"use client";

import { ExclamationCircleOutlined, LockOutlined, PlusOutlined, TeamOutlined, UnlockOutlined } from "@ant-design/icons";
import { Button, Input, message, Modal, Pagination, Space, Table } from "antd";
import { useEffect, useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const PageContent = styled.div`
  width: 80%;
  margin: 0 auto;
  padding: 0 0 32px 0;
`;

const FormCard = styled.div`
  border-radius: 12px;
  padding: 32px 40px 24px 40px;
  background: #f5f7fa;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  margin: 16px 0;
`;

const SectionTitle = styled.div`
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #262626;
`;

const SectionDesc = styled.div`
  color: #888;
  margin-bottom: 28px;
  font-size: 14px;
`;

const PermissionGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 32px;
`;

const PermissionCard = styled.div<{ $active: boolean }>`
  position: relative;
  border: 1.5px solid ${({ $active }) => $active ? "#1677ff" : "#e0e6ed"};
  background: ${({ $active }) => $active ? "#f0f7ff" : "#fff"};
  border-radius: 10px;
  padding: 24px 20px 20px 20px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #1677ff;
    box-shadow: 0 2px 10px rgba(22, 119, 255, 0.1);
  }
`;

const CardIcon = styled.div`
  margin-bottom: 12px;
`;

const CardLabel = styled.div<{ $active: boolean }>`
  font-size: 16px;
  font-weight: 600;
  color: ${({ $active }) => $active ? "#1677ff" : "#262626"};
  margin-bottom: 8px;
`;

const CardDesc = styled.div`
  font-size: 13px;
  color: #8c8c8c;
  line-height: 1.6;
`;

const ActiveDot = styled.div`
  position: absolute;
  top: 14px;
  right: 14px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #1677ff;
`;

const MemberSection = styled.div`
  margin-top: 8px;
  border-top: 1px solid #eee;
  padding-top: 24px;
`;

const MemberToolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
`;

const BatchBar = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
`;

const ButtonRow = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: 32px;
`;

interface Step3PermissionProps {
  knowledgeBaseId: number;
  remoteId?: string;
  isNew: boolean;
  onPrev: () => void;
  onNext: () => void;
  onPermissionChange?: (permission: "me" | "team" | "public") => void;
}

const Step3Permission: React.FC<Step3PermissionProps> = ({
  knowledgeBaseId,
  isNew,
  onPrev,
  onNext,
  onPermissionChange,
}) => {
  // 权限类型
  const [permissionType, setPermissionType] = useState<"me" | "team" | "public">("me");
  // 成员表格
  const [mainSearchQuery, setMainSearchQuery] = useState<string>("");
  const [data, setData] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const itemsPerPage = 10;
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
  const [_modalSearchQuery, _setModalSearchQuery] = useState<string>("");
  const [modalPage, setModalPage] = useState<number>(1);

  // 搜索成员模态框
  const [modalUserId, setModalUserId] = useState("");
  const [modalUserName, setModalUserName] = useState("");

  // 多选相关的State
  const [mainSelectedRowKeys, setMainSelectedRowKeys] = useState<React.Key[]>([]);
  const [mainSelectedRows, setMainSelectedRows] = useState<any[]>([]);

  // 查询权限
  const { data: permissionData, isLoading: _isPermissionLoading } =
    trpc.knowledge.getKnowledgeBasePermission.useQuery(
      { knowledgeBaseId },
      { enabled: !isNew },
    );

  // 查询成员
  const { data: membersData, refetch: refetchMembers } =
    trpc.manage.getKnowledgeBaseMembers.useQuery(
      {
        knowledgeBaseId,
        page: currentPage,
        limit: itemsPerPage,
        query: mainSearchQuery,
      },
      { enabled: !isNew },
    );

  // 查询平台用户
  const { data: usersData } = trpc.manage.userRouter.useQuery(
    {
      page: modalPage,
      pageSize: itemsPerPage,
      name: modalUserName,
      identity: modalUserId,
    },
  );

  const filteredUsers = (usersData?.data || []).filter((user) =>
    (user.identity === modalUserId) &&
    (user.name === modalUserName),
  );

  // 权限变更
  const updatePermissionMutation = trpc.manage.updateKnowledgeBasePermission.useMutation();

  // 添加/移除成员
  const addUserToKnowledgeBase = trpc.manage.addUserToKnowledgeBase.useMutation();
  const removeUserFromKnowledgeBase = trpc.manage.removeUserFromKnowledgeBase.useMutation();

  // 管理员权限
  const setKnowledgeBaseAdmin = trpc.user.setKnowledgeBaseAdmin.useMutation();
  const removeKnowledgeBaseAdmin = trpc.user.removeKnowledgeBaseAdmin.useMutation();

  // 初始化权限
  useEffect(() => {
    if (permissionData?.data?.permission) {
      setPermissionType(permissionData.data.permission);
      onPermissionChange?.(permissionData.data.permission);
    }
  }, [permissionData]);

  // 初始化成员
  useEffect(() => {
    if (membersData?.data) {
      setData(membersData.data);
      setTotalItems(membersData.totalCount);
    }
  }, [membersData]);

  // 权限切换
  const handlePermissionChange = (e: any) => {
    const selected = e.target.value;
    if (selected === "public") {
      Modal.confirm({
        title: "确认更改权限为公开？",
        icon: <ExclamationCircleOutlined />,
        content: "此操作将允许所有平台注册用户访问该智能体，是否继续？",
        onOk: () => updatePermission("public"),
      });
    } else {
      updatePermission(selected);
    }
  };

  const updatePermission = async (type: "me" | "team" | "public") => {
    await updatePermissionMutation.mutateAsync({
      kb_id: knowledgeBaseId,
      permission: type,
      skipAudit: true,
    });
    setPermissionType(type);
    onPermissionChange?.(type);
    message.success("权限已更新");
    refetchMembers();
  };

  // 成员表格
  const columns = [
    { title: "用户ID", dataIndex: "identity", key: "identity" },
    { title: "姓名", dataIndex: "name", key: "name" },
    { title: "角色", dataIndex: "role", key: "role" },
    {
      title: "操作",
      key: "action",
      render: (text: any, record: any) => (
        <Space>
          <Button
            type="link"
            onClick={() => handleRemoveUser(record.id, record.name, record.identity)}
          >移除该用户</Button>
          <Button
            type="link"
            onClick={() => handleToggleAdmin(record.id, record.isAdmin, record.name, record.identity)}
          >{record.isAdmin ? "取消智能体管理员权限" : "设为智能体管理员"}</Button>
        </Space>
      ),
    },
  ];

  // 移除成员
  const handleRemoveUser = async (id: number, name: string, identity: string) => {
    try {
      await removeUserFromKnowledgeBase.mutateAsync({ knowledgeBaseId, userId: id });
      message.success(`用户 ${name}（ID：${identity}）已移除`);
      refetchMembers();
    } catch (error: any) {
      message.error(`移除用户 ${name}（ID：${identity}）失败：${error?.message || "未知错误"}`);
    }
  };


  // 管理员切换
  const handleToggleAdmin = async (id: number, isAdmin: boolean, name: string, identity: string) => {
    if (isAdmin) {
      await removeKnowledgeBaseAdmin.mutateAsync({ knowledgeBaseId, userId: id });
      message.success(`用户 ${name}（ID：${identity}）的管理员权限已取消`);
    } else {
      await setKnowledgeBaseAdmin.mutateAsync({ knowledgeBaseId, userId: id });
      message.success(`用户 ${name}（ID：${identity}）已设为管理员`);
    }
    refetchMembers();
  };

  const clearModal = () => {
    setIsModalVisible(false);
    setModalUserId("");
    setModalUserName("");
    setSelectedRowKeys([]);
    setSelectedUsers([]);
  };

  // 添加成员
  const handleAddUsers = async () => {
    // 用 Promise.allSettled 并发添加，避免串行慢
    const results = await Promise.allSettled(
      selectedUsers.map((user) =>
        addUserToKnowledgeBase.mutateAsync({ knowledgeBaseId, userId: user.id }).then(
          () => user,
        ),
      ),
    );

    // 类型守卫
    const successUsers = results
      .filter((r): r is PromiseFulfilledResult<any> => r.status === "fulfilled")
      .map((r) => r.value);

    const failedUsers = results
      .filter((r): r is PromiseRejectedResult => r.status === "rejected")
      .map((r, i) => ({
        ...selectedUsers[i],
        error: (r.reason as Error)?.message || "未知错误",
      }));

    if (successUsers.length > 0) {
      message.success(`成功添加 ${successUsers.length} 位用户`);
    }
    if (failedUsers.length > 0) {
      message.error(
        `以下用户添加失败：\n${failedUsers.map((u) => `${u.name}(${u.identity}): ${u.error}`).join("\n")}`,
        6,
      );
    }

    clearModal();
    refetchMembers();
  };

  // 选择成员
  const handleSelectUsers = (newSelectedRowKeys: React.Key[], newSelectedRows: any[]) => {
    setSelectedRowKeys(newSelectedRowKeys);
    setSelectedUsers(newSelectedRows);
  };

  // 分页
  const handlePageChange = (page: number) => setCurrentPage(page);

  // 模态框分页
  const handleModalPageChange = (page: number) => setModalPage(page);

  const PERMISSION_OPTIONS = [
    {
      value: "me" as const,
      icon: <LockOutlined style={{ fontSize: 24, color: "#1677ff" }} />,
      label: "个人",
      desc: "仅自己可访问该智能体",
    },
    {
      value: "team" as const,
      icon: <TeamOutlined style={{ fontSize: 24, color: "#1677ff" }} />,
      label: "团队",
      desc: "仅团队成员可访问，默认仅包含当前用户，可在下方搜索添加成员到团队中",
    },
    {
      value: "public" as const,
      icon: <UnlockOutlined style={{ fontSize: 24, color: "#1677ff" }} />,
      label: "公开",
      desc: "全体平台注册用户可访问",
    },
  ];

  return (
    <PageContent>
      <FormCard>
        <SectionTitle>权限管理</SectionTitle>
        <SectionDesc>管理智能体的权限</SectionDesc>

        <PermissionGrid>
          {PERMISSION_OPTIONS.map((opt) => {
            const active = permissionType === opt.value;
            return (
              <PermissionCard
                key={opt.value}
                $active={active}
                onClick={() => handlePermissionChange({ target: { value: opt.value } })}
              >
                <CardIcon>{opt.icon}</CardIcon>
                <CardLabel $active={active}>{opt.label}</CardLabel>
                <CardDesc>{opt.desc}</CardDesc>
                {active && <ActiveDot />}
              </PermissionCard>
            );
          })}
        </PermissionGrid>

        {/* 团队权限下显示成员管理 */}
        {permissionType === "team" && (
          <MemberSection>
            <MemberToolbar>
              <Input
                placeholder="搜索用户ID或姓名"
                value={mainSearchQuery}
                onChange={(e) => setMainSearchQuery(e.target.value)}
                style={{ width: 220 }}
              />
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setIsModalVisible(true)}
              >添加用户</Button>
            </MemberToolbar>

            {mainSelectedRowKeys.length > 0 && (
              <BatchBar>
                <Button
                  onClick={async () => {
                    for (const row of mainSelectedRows) {
                      await handleRemoveUser(row.id, row.name, row.identity);
                    }
                    setMainSelectedRowKeys([]);
                    setMainSelectedRows([]);
                  }}
                >批量移除</Button>
                <Button
                  onClick={async () => {
                    for (const row of mainSelectedRows) {
                      if (!row.isAdmin) {
                        await handleToggleAdmin(row.id, false, row.name, row.identity);
                      }
                    }
                    setMainSelectedRowKeys([]);
                    setMainSelectedRows([]);
                  }}
                >批量设为管理员</Button>
                <Button
                  onClick={async () => {
                    for (const row of mainSelectedRows) {
                      if (row.isAdmin) {
                        await handleToggleAdmin(row.id, true, row.name, row.identity);
                      }
                    }
                    setMainSelectedRowKeys([]);
                    setMainSelectedRows([]);
                  }}
                >批量取消管理员</Button>
              </BatchBar>
            )}

            <Table
              columns={columns}
              dataSource={data}
              pagination={false}
              rowKey="id"
              rowSelection={{
                selectedRowKeys: mainSelectedRowKeys,
                onChange: (keys, rows) => {
                  setMainSelectedRowKeys(keys);
                  setMainSelectedRows(rows);
                },
              }}
            />
            <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <Pagination
                simple
                current={currentPage}
                total={totalItems}
                pageSize={itemsPerPage}
                onChange={handlePageChange}
              />
            </div>

            <Modal
              title="选择用户"
              open={isModalVisible}
              onCancel={() => clearModal()}
              onOk={handleAddUsers}
              okButtonProps={{ disabled: selectedUsers.length === 0 }}
            >
              <div style={{ color: "#faad14", marginBottom: 8 }}>请同时匹配用户ID与用户名</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <Input
                  placeholder="用户ID"
                  value={modalUserId}
                  onChange={(e) => setModalUserId(e.target.value)}
                  style={{ flex: 1 }}
                />
                <Input
                  placeholder="用户名"
                  value={modalUserName}
                  onChange={(e) => setModalUserName(e.target.value)}
                  style={{ flex: 1 }}
                />
              </div>
              {filteredUsers.length > 0 && (
                <Table
                  rowKey="identity"
                  columns={[
                    { title: "用户ID", dataIndex: "identity", key: "identity" },
                    { title: "用户名", dataIndex: "name", key: "name" },
                  ]}
                  dataSource={filteredUsers}
                  rowSelection={{ type: "checkbox", selectedRowKeys, onChange: handleSelectUsers }}
                  pagination={{
                    current: modalPage,
                    total: filteredUsers.length,
                    pageSize: itemsPerPage,
                    onChange: handleModalPageChange,
                  }}
                />
              )}
            </Modal>
          </MemberSection>
        )}

        <ButtonRow>
          <Button type="primary" onClick={onPrev}>上一步</Button>
          <Button type="primary" onClick={onNext}>下一步</Button>
        </ButtonRow>
      </FormCard>
    </PageContent>
  );
};

export default Step3Permission;
