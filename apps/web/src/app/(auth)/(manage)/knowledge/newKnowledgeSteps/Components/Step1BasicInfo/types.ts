// Step1BasicInfo/types.ts

export interface Step1BasicInfoProps {
  isNew: boolean;
  onNext: (id: number, formData: any, isNewFlag: boolean, remoteId?: any) => void;
  knowledgeBaseId: number;
  initialValues?: any;
  onFormChange?: (formData: any) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void;
}

export interface LLMOption {
  value: string;
  label: string;
}

export interface EnvVariables {
  LLM_R1?: string;
  LLM_V3?: string;
  LLM_MODEL3?: string;
  [key: string]: string | undefined;
}

export interface ParserOption {
  value: string;
  label: string;
  description: string | React.ReactNode;
}
