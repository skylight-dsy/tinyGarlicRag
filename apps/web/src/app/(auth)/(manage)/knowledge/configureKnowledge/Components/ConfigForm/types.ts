import { FormInstance } from "antd";

export interface ConfigFormProps {
  handleTabChange?: (tabKey: string) => void;
  onStepChange?: (step: number) => void;
  handleNameChange?: (name: string) => void;
  handleIdChange?: (id: string) => void;
  updateStepStatus?: (stepIndex: number, status: "wait" | "process" | "finish" | "error") => void;
  id: string;
  name: string;
  setRemoteId?: (remoteId: string) => void;
}

export interface SectionProps {
  form: FormInstance;
  envVariables: any;
}

export interface ParserOption {
  value: string;
  label: string;
  description: string | React.ReactNode;
}

export interface FormValues {
  name: string;
  description: string;
  avatar: string;
  llmId: string;
  embedModel: string;
  // 只有"book" | "naive" | "flow_chart" | "contract" | "picture"四种值可选
  parserId:("book" | "naive" | "flow_chart" | "contract" | "picture");
  useRaptor: boolean;
  prompt: string;
  maxToken?: number;
  chunk_token_num?: number;
  delimiter?: string;
  layout_recognize?: boolean;
  threshold?: number;
  maxCluster?: number;
  llmSetting?: {
    temperature: number;
    top_p: number;
    presence_penalty: number;
    frequency_penalty: number;
    max_tokens: number;
  };
  quote?: boolean;
  selfRag?: boolean;
  systemPrompt?: string;
  prologue?: string;
  emptyResponse?: string;
  topN?: number;
  topK?: number;
  similarityThreshold?: number;
  vectorSimilarityWeight?: number;
}
