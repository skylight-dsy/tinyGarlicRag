import {
  QuestionCircleOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  Button,
  Form,
  Input,
  Radio,
  Select,
  Slider,
  Switch,
  Tooltip,
  Upload,
} from "antd";

const { Option } = Select;

const ConfigForm = () => {
  return (
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <h2>配置</h2>
      <p>在这里配置您的知识库或者调整其属性。尤其是解析方法。</p>

      <Form layout="vertical">
        {/* 知识库名称 */}
        <Form.Item
          label="知识库名称"
          required
          rules={[{ required: true, message: "请填写知识库名称" }]}
        >
          <Input defaultValue="1111" />
        </Form.Item>

        {/* 上传图片 */}
        <Form.Item label="知识库图片">
          <Upload>
            <Button icon={<UploadOutlined />}>上传</Button>
          </Upload>
        </Form.Item>

        {/* 语言 */}
        <Form.Item
          label="语言"
          required
          rules={[{ required: true, message: "请选择语言" }]}
        >
          <Select defaultValue="英文" style={{ width: "100%" }}>
            <Option value="英文">英文</Option>
            <Option value="中文">中文</Option>
          </Select>
        </Form.Item>

        {/* 权限 */}
        <Form.Item
          label="权限"
          required
          rules={[{ required: true, message: "请选择权限" }]}
        >
          <Radio.Group defaultValue="私有">
            <Radio value="私有">私有</Radio>
            <Radio value="团队">团队</Radio>
          </Radio.Group>
        </Form.Item>

        {/* 嵌入模型 */}
        <Form.Item
          label="嵌入模型"
          required
          rules={[{ required: true, message: "请选择嵌入模型" }]}
        >
          <Select defaultValue="BAAI/bge-large-zh-v1.5" style={{ width: "100%" }}>
            <Option value="BAAI/bge-large-zh-v1.5">BAAI/bge-large-zh-v1.5</Option>
          </Select>
        </Form.Item>

        {/* 解析方法 */}
        <Form.Item
          label="解析方法"
          required
          rules={[{ required: true, message: "请选择解析方法" }]}
        >
          <Select defaultValue="naive" style={{ width: "100%" }}>
            <Option value="naive">Naive</Option>
            <Option value="qa">QA</Option>
            <Option value="resume">Resume</Option>
          </Select>
          <Tooltip title="选择解析文本的方式。">
            <QuestionCircleOutlined style={{ marginLeft: "8px" }} />
          </Tooltip>
        </Form.Item>

        {/* 每Token数 */}
        <Form.Item label="每Token数">
          <Slider defaultValue={128} max={512} />
        </Form.Item>

        {/* 分段标识符 */}
        <Form.Item
          label="分段标识符"
          required
          rules={[{ required: true, message: "请填写分段标识符" }]}
        >
          <Input placeholder="\n，；。？！" />
        </Form.Item>

        {/* 布隆过滤器 */}
        <Form.Item label="布隆过滤器">
          <Switch defaultChecked />
        </Form.Item>

        {/* 使用 Raptor */}
        <Form.Item label="使用召回增强RAPTOR策略">
          <Switch />
        </Form.Item>

        {/* 保存按钮 */}
        <Form.Item>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px" }}>
            <Button type="default">取消</Button>
            <Button type="primary" htmlType="submit">
              保存
            </Button>
          </div>
        </Form.Item>
      </Form>
    </div>
  );
};

export default ConfigForm;
