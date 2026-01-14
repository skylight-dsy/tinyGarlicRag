import { Button, Col, Form, Input, message, Modal, Row, Select } from "antd";
import CryptoJS from "crypto-js";
import React from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

const { Option } = Select;
const ENCRYPT_KEY = "xiaosuan";

interface DepartmentTreeNode {
  id: number;
  name: string;
  key: string;
  parentId: number | null;
  children?: DepartmentTreeNode[];
}

interface AddUserModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess?: () => void;
}

function validatePasswordComplexity(_: any, value: string) {
  if (value.length < 8 || value.length > 20) {
    return Promise.reject(new Error("密码长度需8-20位"));
  }
  if (!/[A-Z]/.test(value)) {
    return Promise.reject(new Error("密码需包含大写字母"));
  }
  if (!/[a-z]/.test(value)) {
    return Promise.reject(new Error("密码需包含小写字母"));
  }
  if (!/[0-9]/.test(value)) {
    return Promise.reject(new Error("密码需包含数字"));
  }
  if (/(.)\1\1/.test(value)) {
    return Promise.reject(new Error("密码不能有超过3个连续重复字符"));
  }
  return Promise.resolve();
}

const AddUserModal: React.FC<AddUserModalProps> = ({
  open,
  onCancel,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = React.useState(false);

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  // 拉取三层组织架构
  const { data: deptTree = [], isLoading: loadingDept } =
    trpc.manage.departmentTreeRouter.useQuery({ level: 3 }, { enabled: open });

  // 注册接口
  const registerMutation = trpc.logon.register.useMutation();

  // 选中的公司id
  const selectedCompanyId = Form.useWatch("company", form);
  // 选中的部门id
  const selectedDeptId = Form.useWatch("department", form);

  // 获取所有公司（第一层级）
  const getAllCompanies = (tree: DepartmentTreeNode[]) => tree;

  // 获取当前公司下的部门（第二层级）
  const getDepartmentsByCompany = (tree: DepartmentTreeNode[], companyId?: string) => {
    if (!companyId) return [];
    const company = tree.find((node) => String(node.id) === companyId);
    return company?.children ? company.children : [];
  };

  // 获取当前部门下的团队（第三层级）
  const getTeamsByDept = (
    tree: DepartmentTreeNode[],
    companyId?: string,
    deptId?: string,
  ) => {
    if (!companyId || !deptId) return [];
    const company = tree.find((node) => String(node.id) === companyId);
    if (!company?.children) return [];
    const dept = company.children.find((node) => String(node.id) === deptId);
    return dept?.children ? dept.children : [];
  };

  // 获取最底层的部门ID（优先级：团队 > 部门 > 公司）
  const getLowestDepartmentId = (values: any): number | undefined => {
    if (values.team) {
      return Number(values.team);
    }
    if (values.department) {
      return Number(values.department);
    }
    if (values.company) {
      return Number(values.company);
    }
    return undefined;
  };

  // 注册表单提交
  const handleFinish = async (values: any) => {
    setLoading(true);
    const encryptedPassword = CryptoJS.AES.encrypt(values.password, ENCRYPT_KEY).toString();

    const departmentId = getLowestDepartmentId(values);

    try {
      const payload = {
        identity: values.identity,
        name: values.name,
        password: encryptedPassword,
        departmentId,
        phone: values.phone,
        email: values.email,
        title: values.title,
        role: values.role,
        remark: values.remark,
      };
      await registerMutation.mutateAsync(payload);
      message.success("用户注册成功！");
      setLoading(false);
      form.resetFields();
      handleCancel();
      // 调用父组件的 onSuccess 回调，用于刷新侧边栏和用户列表
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setLoading(false);
      message.error(err?.message || "注册失败");
    }
  };

  return (
    <Modal
      open={open}
      onCancel={handleCancel}
      footer={null}
      width={600}
      centered
      destroyOnClose
      title={<ModalTitle>新增用户</ModalTitle>}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
      >
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="姓名"
              name="name"
              rules={[{ required: true, message: "请输入姓名" }]}
            >
              <Input placeholder="请输入姓名" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="用户ID"
              name="identity"
              rules={[
                { required: true, message: "请输入用户ID" },
                { min: 3, message: "用户ID最少3位" },
              ]}
            >
              <Input placeholder="请输入用户ID" autoComplete="off" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          label="密码"
          name="password"
          rules={[
            { required: true, message: "请输入密码" },
            { validator: validatePasswordComplexity },
          ]}
        >
          <Input.Password placeholder="请输入密码" autoComplete="new-password" />
        </Form.Item>

        <Form.Item
          label="确认密码"
          name="confirmPassword"
          dependencies={["password"]}
          rules={[
            { required: true, message: "请再次输入密码" },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue("password") === value) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error("两次输入的密码不一致"));
              },
            }),
          ]}
        >
          <Input.Password placeholder="请再次输入密码" autoComplete="new-password" />
        </Form.Item>

        <Form.Item
          label="所属公司"
          name="company"
        >
          <Select
            placeholder="请选择公司（选填）"
            loading={loadingDept}
            allowClear
            onChange={() => {
              form.setFieldsValue({ department: undefined, team: undefined });
            }}
          >
            {getAllCompanies(deptTree).map((company) => (
              <Option key={company.id} value={String(company.id)}>
                {company.name}
              </Option>
            ))}
          </Select>
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="所属部门"
              name="department"
            >
              <Select
                placeholder="请选择部门（选填）"
                loading={loadingDept}
                allowClear
                disabled={!selectedCompanyId}
                onChange={() => {
                  form.setFieldsValue({ team: undefined });
                }}
              >
                {getDepartmentsByCompany(deptTree, selectedCompanyId).map((dept) => (
                  <Option key={dept.id} value={String(dept.id)}>
                    {dept.name}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label="所属团队"
              name="team"
            >
              <Select
                placeholder="请选择团队（选填）"
                loading={loadingDept}
                allowClear
                disabled={!selectedDeptId}
              >
                {getTeamsByDept(deptTree, selectedCompanyId, selectedDeptId).map((team) => (
                  <Option key={team.id} value={String(team.id)}>
                    {team.name}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        <Form.Item
          label="身份权限"
          name="role"
          rules={[{ required: true, message: "请选择用户权限" }]}
        >
          <Select placeholder="请选择权限" allowClear>
            <Option value="USER">用户</Option>
            <Option value="ADMIN">管理员</Option>
            <Option value="LIBRARY_ADMIN">智能体管理员</Option>
          </Select>
        </Form.Item>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="手机号" name="phone">
              <Input placeholder="请输入手机号" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="邮箱" name="email">
              <Input placeholder="请输入邮箱" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item label="职位" name="title">
          <Input placeholder="选填，如：前端开发工程师" />
        </Form.Item>
        <Form.Item label="备注" name="remark">
          <Input.TextArea placeholder="选填，用于记录特殊说明" />
        </Form.Item>
        <FormFooter>
          <Button onClick={onCancel} style={{ marginRight: 16 }}>
            取消
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            style={{ borderRadius: 8, minWidth: 120 }}
          >
            确定添加
          </Button>
        </FormFooter>
      </Form>
    </Modal>
  );
};

export default AddUserModal;

const ModalTitle = styled.div`
  font-weight: 700;
  font-size: 20px;
  color: #222;
`;

const FormFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
`;
