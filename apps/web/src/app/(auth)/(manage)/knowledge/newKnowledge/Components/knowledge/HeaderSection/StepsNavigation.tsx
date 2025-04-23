import { Steps } from "antd";

const { Step } = Steps;

interface StepsNavigationProps {
  currentStep?: number; // 当前进行到的步骤
  stepStatus?: ("wait" | "process" | "finish" | "error")[]; // 每个步骤的状态数组
}

const defaultStepStatus: ("wait" | "process" | "finish" | "error")[] = [
  "wait", "wait", "wait", "wait", "wait",
];

const StepsNavigation: React.FC<StepsNavigationProps> = ({ currentStep = 0, stepStatus = defaultStepStatus }) => {
  return (
    <Steps current={currentStep} style={{ marginBottom: "24px" }}>
      <Step title="基础信息配置" status={stepStatus[0]} />
      <Step title="数据集" status={stepStatus[1]} />
      <Step title="权限管理" status={stepStatus[2]} />
      {/* <Step title="测试" status={stepStatus[3]} /> */}
      <Step title="发布" status={stepStatus[3]} />
    </Steps>
  );
};

export default StepsNavigation;
