// components/AgreementModal.tsx

import { Button, Modal } from "antd";
import React from "react";

interface AgreementModalProps {
  visible: boolean;
  onAgree: () => void;
  onDisagree: () => void;
  assName: string
}

const AgreementModal: React.FC<AgreementModalProps> = ({ visible, onAgree, onDisagree, assName }) => {
  return (
    <Modal
      title={`${assName}使用规则`}
      open={visible}
      onCancel={onDisagree}
      footer={[
        <Button key="disagree" onClick={onDisagree}>
          不同意
        </Button>,
        <Button key="agree" type="primary" onClick={onAgree}>
          同意
        </Button>,
      ]}
    >
      <span>1.{assName}是北京大学校园助手，仅用来解答校园学习、生活相关问题。</span><br></br>
      <span>2.该系统仅授权本人使用，请大家妥善保管本人账号，不得交由他人使用。</span><br></br>
      <span>3.您在使用{assName}服务时，应遵守国家相关法律法规，不得传播违法、有害、虚假、诋毁他人、侵害他人合法权益等内容。</span><br></br>
      <span>4.请勿询问与平台无关的问题。如询问平台无关问题，您对通过{assName}获取的信息的真实性、准确性和完整性富有自行判断的责任，不应轻信、依赖或任意传播其内容。</span><br></br>
      <span></span><br></br>
      <span style={{ fontWeight: "bolder", marginTop:"1em", color:"rgb(204,102,0)" }}>已阅读上述规则并同意。</span><br></br>
    </Modal>
  );
};

export default AgreementModal;
