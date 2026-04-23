"use client";

import { LeftOutlined } from "@ant-design/icons";
import { Button, message, Modal, Steps } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { trpc } from "src/server/trpc/api";
import styled from "styled-components";

import Step1BasicInfo from "./Components/Step1BasicInfo/index";
import Step2Dataset from "./Components/Step2Dataset";
import Step3Permission from "./Components/Step3Permission";
import Step4Publish from "./Components/Step4Publish";

const steps = [
  { title: "基础信息配置" },
  { title: "数据集" },
  { title: "权限管理" },
  { title: "创建" },
];

// 假设全局Header高度为64px
const GLOBAL_HEADER_HEIGHT = 64;

const PageContainer = styled.div`
  background: #fff;
  min-height: 100vh;
  width: 100%;
`;

const FixedHeader = styled.div`
  position: sticky;
  top: ${GLOBAL_HEADER_HEIGHT}px;
  z-index: 99;
  background: #fff;
  width: 100%;
  border-bottom: 1px solid #eee;
  transition: box-shadow 0.2s;
  padding-top: 8px;
  padding-bottom: 8px;
`;

const HeaderContent = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding-left: 10%;
  padding-right: 10%;
  background: #fff;
`;

const BackButton = styled(Button)`
  font-size: 14px !important;
  color: #666 !important;
  padding-left: 0 !important;
  margin: 0 !important;
  background: none !important;
  box-shadow: none !important;
`;

const MainTitle = styled.h1`
  font-size: 22px;
  font-weight: 600;
  margin: 0;
  padding: 0;
  line-height: 1.2;
  text-align: center;
  margin-top: 20px !important;
  margin-bottom: 8px !important;
`;


const StepsWrapper = styled.div`
  max-width: 900px;
  margin: 0 auto;
  background: #fff;
  padding: 5px 0 5px 0;
`;

const ContentWrapper = styled.div`
  max-width: 1500px;
  margin: 0 auto;
  padding-top: 24px;
  margin-top:55px;
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: start;
  justify-content: space-between;
  min-height: 56px;
`;

const HeaderCol = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  &:nth-child(2) {
    justify-content: center;
  }
  &:nth-child(3) {
    justify-content: flex-end;
  }
`;

const StyledSteps = styled(Steps).attrs({
  className: "clickable-steps",
})`
  .ant-steps-item-container {
    cursor: pointer;
    transition: background-color 0.2s;
    border-radius: 6px;
    padding: 4px 8px;
  }

  .ant-steps-item-container:hover {
    background-color: #f5f5f5;
  }
`;

export default function NewKnowledgeStepsPage() {
  const searchParams = useSearchParams();
  const [isNew, setIsNew] = useState(searchParams?.get("isNew") === "true");
  const [currentStep, setCurrentStep] = useState(0);
  const [step1FormData, setStep1FormData] = useState<any>({});
  const [knowledgeBaseId, setKnowledgeBaseId] = useState<number>(0); // 本地ID
  const [remoteId, setRemoteId] = useState<string>(""); // 远程ID
  const router = useRouter();
  const step1Ref = useRef<{ validate: () => Promise<any>; save: () => Promise<any> }>(null);

  const [permissionType, setPermissionType] = useState<"me" | "team" | "public">("me");
  const [showPublishModal, setShowPublishModal] = useState(false);

  const togglePublishMutation = trpc.knowledge.togglePublishKnowledgeBase.useMutation();

  const [stepStatus, _setStepStatus] = useState<("wait" | "process" | "finish" | "error")[]>([
    "finish", "finish", "finish", "finish",
  ]);

  const handleStep1Next = (id: number, formData: any, isNewFlag: boolean, remoteIdStr?: string) => {
    setKnowledgeBaseId(id);
    setStep1FormData(formData);
    setIsNew(isNewFlag);
    if (remoteIdStr) {
      setRemoteId(remoteIdStr);
    }
    setCurrentStep(1);
  };

  const handleStepClick = async (nextStep: number) => {
    if (nextStep === currentStep) return;

    if (currentStep === 0) {
      try {
        await step1Ref.current?.validate();
        await step1Ref.current?.save();
        setCurrentStep(nextStep);
      } catch {
        message.warning("请先完成当前表单");
      }
    } else {
      setCurrentStep(nextStep);
    }
  };

  const navigateToConfig = () => {
    const params = new URLSearchParams({
      remoteId,
      id: knowledgeBaseId.toString(),
      name: step1FormData.name,
    });
    router.push(`/knowledge/configureKnowledge?${params.toString()}`);
  };

  const handlePublish = async (_force?: boolean) => {
    if (permissionType === "public") {
      setShowPublishModal(true);
      return;
    }
    message.success("创建成功！");
    navigateToConfig();
  };

  const handleSaveWithoutPublish = () => {
    setShowPublishModal(false);
    message.success("创建成功！");
    navigateToConfig();
  };

  const handleSubmitForAudit = async () => {
    try {
      await togglePublishMutation.mutateAsync({ knowledgeBaseId, isPublished: true });
      setShowPublishModal(false);
      message.success("已提交审核，请等待管理员审核。");
      navigateToConfig();
    } catch (error: any) {
      message.error(error?.message || "提交审核失败");
    }
  };

  return (
    <PageContainer>
      <FixedHeader>
        <HeaderContent>
          <HeaderRow>
            <HeaderCol>
              <BackButton
                type="link"
                icon={<LeftOutlined />}
                onClick={() => router.push("/knowledge")}
              >
                返回智能体列表
              </BackButton>
            </HeaderCol>
            <HeaderCol>
              <MainTitle>创建新的智能体</MainTitle>
            </HeaderCol>
            <HeaderCol>{/* 右侧留空占位 */}</HeaderCol>
          </HeaderRow>
          <StepsWrapper>
            <StyledSteps
              current={currentStep}
              items={steps}
              onChange={(step) => handleStepClick(step)}
              className="clickable-steps"
            />
          </StepsWrapper>
        </HeaderContent>
      </FixedHeader>
      <ContentWrapper>
        {currentStep === 0 && (
          <Step1BasicInfo
            ref={step1Ref}
            isNew={isNew}
            knowledgeBaseId={knowledgeBaseId}
            onNext={handleStep1Next}
            initialValues={step1FormData}
            onFormChange={setStep1FormData}
          />
        )}
        {currentStep === 1 && (
          <Step2Dataset
            onPrev={() => setCurrentStep(0)}
            onNext={() => setCurrentStep(2)}
            knowledgeBaseId={knowledgeBaseId}
            remoteId={remoteId} // 传递远程ID
          />
        )}
        {currentStep === 2 && (
          <Step3Permission
            knowledgeBaseId={knowledgeBaseId}
            remoteId={remoteId}
            isNew={isNew}
            onPrev={() => setCurrentStep(1)}
            onNext={() => setCurrentStep(3)}
            onPermissionChange={setPermissionType}
          />
        )}
        {currentStep === 3 && (
          <Step4Publish
            stepStatus={stepStatus}
            onPrev={() => setCurrentStep(2)}
            onPublish={handlePublish}
          />
        )}
      </ContentWrapper>
      <Modal
        title="确认提交审核？"
        open={showPublishModal}
        onCancel={() => setShowPublishModal(false)}
        footer={[
          <Button key="cancel" onClick={() => setShowPublishModal(false)}>
            取消
          </Button>,
          <Button key="save" onClick={handleSaveWithoutPublish}>
            保存且暂不发布
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={togglePublishMutation.isLoading}
            onClick={handleSubmitForAudit}
          >
            提交审核
          </Button>,
        ]}
      >
        <p>提交后，智能体将进入审核流程，审核期间无法编辑。</p>
        <p>审核通过后，智能体将自动发布。</p>
      </Modal>
    </PageContainer>
  );
}
