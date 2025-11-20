import { UploadOutlined } from "@ant-design/icons";
import { Button, Checkbox, Input, List, message, Modal, Spin, Upload } from "antd";
import React, { useEffect } from "react";
import { trpc } from "src/server/trpc/api";
import { uploadFileToReportUrl } from "src/utils/fetchUrls";

export interface Reference {
  title: string;
  checked: boolean;
  fileName?: string; // 文件名
  imgurl?: string; // 图片URL
}

interface EditReferencesModalProps {
  visible: boolean;
  references: Reference[];
  onOk: (selected: Reference[]) => void;
  onCancel: () => void;
  chapterIdx: number;
  onReferencesChange: (references: Reference[]) => void;
  fullReportLoading: boolean;
  conversationId: number;
  outlineIndex: number;
  sectionIndex: number;
}

const EditReferencesModal: React.FC<EditReferencesModalProps> = ({
  visible,
  references,
  onOk,
  onCancel,
  chapterIdx,
  onReferencesChange,
  fullReportLoading,
  conversationId,
  outlineIndex,
  sectionIndex,
}) => {
  const [uploading, setUploading] = React.useState(false);
  const [searchKeyword, setSearchKeyword] = React.useState("");

  // 查询章节参考的 TRPC 调用
  const { data: sectionReferences, isLoading: isLoadingSectionReferences } =
    trpc.chat.getReportSectionReferences.useQuery(
      {
        conversationId,
        outlineIndex,
        sectionIndex,
      },
      {
        enabled: visible && conversationId > 0,
      },
    );

  // 初始化：仅从接口查询的参考
  useEffect(() => {
    if (!visible) return;

    if (sectionReferences?.fileNames) {
      const fileRefs: Reference[] = sectionReferences.fileNames.map((file) => ({
        title: file.fileName,
        checked: true,
        fileName: file.fileName,
        imgurl: file.imgurl,
      }));
      onReferencesChange(fileRefs);
    } else {
      // 如果接口没有返回参考，清空列表
      onReferencesChange([]);
    }
  }, [visible, sectionReferences]);

  // 单个参考勾选/取消
  const handleCheck = (idx: number, checked: boolean) => {
    const newRefs = [...references];
    if (!newRefs[idx]) return;
    newRefs[idx].checked = checked;
    onReferencesChange(newRefs);
  };

  // ✅ 修改：上传文件到后端 API 路由
  const handleCustomUpload = async (options: any) => {
    const { file, onSuccess, onError } = options;
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      // ✅ 添加必要的参数
      formData.append("conversationId", conversationId.toString());
      formData.append("outlineIndex", outlineIndex.toString());
      formData.append("sectionIndex", sectionIndex.toString());

      const res = await fetch(uploadFileToReportUrl, {
        method: "POST",
        body: formData,
        // ✅ 不要手动设置 Content-Type，让浏览器自动设置
      });

      const result = await res.json();

      if (res.ok) {
        message.success(`上传成功: ${file.name}`);

        // ✅ 从响应中获取上传的文件名
        const uploadedFileNames = result.uploadedFileNames || [file.name];

        // ✅ 更新本地引用列表
        const newReferences = uploadedFileNames.map((fileName: string) => ({
          title: fileName,
          checked: true,
          fileName: fileName,
          imgurl: undefined,
        }));

        // ✅ 合并现有引用和新上传的引用
        onReferencesChange([
          ...newReferences,
          ...references.filter(
            (ref) => !uploadedFileNames.includes(ref.fileName || ""),
          ),
        ]);

        onSuccess?.(result, file);
      } else {
        message.error(result.error || `上传失败: ${file.name}`);
        onError?.(result.error || "上传失败");
      }
    } catch (err: any) {
      console.error("文件上传错误:", err);
      message.error(`上传失败: ${file.name}`);
      onError?.(err);
    } finally {
      setUploading(false);
    }
  };

  // 过滤参考列表
  const filteredReferences = references.filter((ref) =>
    ref.title.toLowerCase().includes(searchKeyword.toLowerCase()),
  );

  // 判断是否正在加载
  const isLoading = isLoadingSectionReferences || fullReportLoading;

  return (
    <Modal
      open={visible}
      title="编辑引用资料"
      onOk={() => onOk(references.filter((ref) => ref.checked))}
      onCancel={onCancel}
      okText="确认"
      cancelText="取消"
      width={600}
    >
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <Input.Search
          placeholder="输入关键词搜索参考"
          style={{ flex: 1 }}
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          allowClear
        />
        <Upload
          customRequest={handleCustomUpload}
          showUploadList={false}
          accept=".pdf,.doc,.docx,.txt"
          disabled={uploading}
          multiple={true}
        >
          <Button icon={<UploadOutlined />} loading={uploading}>
            上传本地文件
          </Button>
        </Upload>
      </div>

      {isLoading ? (
        <div
          style={{
            minHeight: 200,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Spin tip="加载参考中..." size="large" />
        </div>
      ) : filteredReferences.length === 0 ? (
        <div
          style={{
            minHeight: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#999",
          }}
        >
          {searchKeyword ? "未找到匹配的参考" : "暂无参考资料"}
        </div>
      ) : (
        <List
          dataSource={filteredReferences}
          renderItem={(item, idx) => (
            <List.Item
              style={{
                padding: "8px 0",
                borderBottom: "1px solid #f0f0f0",
              }}
            >
              <Checkbox
                checked={item.checked}
                onChange={(e) => {
                  const originalIdx = references.findIndex(
                    (ref) => ref.title === item.title,
                  );
                  handleCheck(originalIdx, e.target.checked);
                }}
              >
                <span title={item.title}>{item.title}</span>
                {item.imgurl && (
                  <span
                    style={{
                      marginLeft: 8,
                      fontSize: 12,
                      color: "#999",
                    }}
                  >
                    (含图片)
                  </span>
                )}
              </Checkbox>
            </List.Item>
          )}
        />
      )}

      <div style={{ marginTop: 16, padding: "12px", backgroundColor: "#f5f5f5", borderRadius: 4 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>
            引用条数: <strong>{references.filter((ref) => ref.checked).length}</strong>
          </span>
          <span style={{ fontSize: 12, color: "#999" }}>
            总计: {references.length}
          </span>
        </div>
      </div>

      {/* 显示从接口查询的参考信息 */}
      {sectionReferences?.fileNames && sectionReferences.fileNames.length > 0 && (
        <div style={{ marginTop: 12, padding: "12px", backgroundColor: "#e6f7ff", borderRadius: 4 }}>
          <div style={{ fontSize: 12, color: "#0050b3", marginBottom: 8 }}>
            <strong>章节信息:</strong> {sectionReferences.sectionTitle}
          </div>
          <div style={{ fontSize: 12, color: "#0050b3", marginBottom: 8 }}>
            <strong>位置:</strong> 第 {sectionReferences.outlineIndex}.{sectionReferences.sectionIndex} 章节
          </div>
          <div style={{ fontSize: 12, color: "#0050b3" }}>
            <strong>已有参考:</strong> {sectionReferences.fileNames.length} 个文件
          </div>
          <div style={{ fontSize: 12, color: "#0050b3", marginTop: 8 }}>
            <strong>参考文件:</strong>
            <ul style={{ margin: "4px 0 0 16px", paddingLeft: 0 }}>
              {sectionReferences.fileNames.map((file, idx) => (
                <li key={idx} style={{ listStyle: "disc" }}>
                  {file.fileName}
                  {file.imgurl && (
                    <span style={{ marginLeft: 4, color: "#999" }}>
                      (含图片)
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default EditReferencesModal;
