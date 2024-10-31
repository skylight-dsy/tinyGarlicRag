import { QuestionCircleOutlined } from "@ant-design/icons";
import { Input, Select, Slider, Table } from "antd";
import { useState } from "react";

const { TextArea } = Input;
const { Option } = Select;

const SearchTestForm = () => {
  const [selectedFiles, setSelectedFiles] = useState([]);

  const fileColumns = [
    {
      title: "文件名",
      dataIndex: "fileName",
      key: "fileName",
    },
    {
      title: "操作",
      key: "action",
      render: () => <span>暂无数据</span>,
    },
  ];

  return (
    <div style={{ display: "flex", gap: "16px" }}>
      {/* 左侧配置栏 */}
      <div style={{ flex: 1 }}>
        <h2>检索测试</h2>
        <p>最后一步！成功后，剩下的就交给小蒜吧。</p>

        <div style={{ marginBottom: "16px" }}>
          <label>
            相似度阈值 <QuestionCircleOutlined />
          </label>
          <Slider defaultValue={50} />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label>
            关键字相似度权重 <QuestionCircleOutlined />
          </label>
          <Slider defaultValue={50} />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label>
            Rerank模型 <QuestionCircleOutlined />
          </label>
          <Select placeholder="请选择" style={{ width: "100%" }}>
            <Option value="model1">模型1</Option>
            <Option value="model2">模型2</Option>
          </Select>
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label>测试文本</label>
          <TextArea rows={4} placeholder="输入测试文本..." />
        </div>
      </div>

      {/* 右侧文件选择列表 */}
      <div style={{ flex: 1 }}>
        <h3>0/0 选定的文件</h3>
        <Table
          dataSource={selectedFiles}
          columns={fileColumns}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          locale={{ emptyText: "暂无数据" }}
          style={{ border: "1px solid #f0f0f0", padding: "16px", borderRadius: "4px" }}
        />
      </div>
    </div>
  );
};

export default SearchTestForm;
