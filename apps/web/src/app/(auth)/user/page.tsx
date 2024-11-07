"use client";

import { CheckOutlined, CopyOutlined } from "@ant-design/icons";
import { MenuFoldOutlined,MenuUnfoldOutlined } from "@ant-design/icons";
import { Button,Layout,
  Menu, message as antMessage, Radio,Watermark }
  from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { parseCookies } from "nookies";
import { Suspense,useEffect, useRef, useState } from "react";
import { NotFoundPage } from "src/components/NotFoundPage";
import MessageListContainer from "src/components/tinyGarlic/MessageListContainer";
import FaqSection from "src/components/tinyGarlic/QuestionSection";
import TextAreaWithButton from "src/components/tinyGarlic/TextAreaWithButton";
import { Message } from "src/models/message";
import { trpc } from "src/server/trpc/api";
import { useUserStore } from "src/store/userStore"; // 导入 zustand store
import { handleSend } from "src/utils/chatHandler";
import styled from "styled-components";


const { Sider } = Layout;

// 模板消息
const categories = [
  {
    title: "电气设备",
    items: [
      "空调",
      "空气净化器",
      "冰箱",
      "电源",
      "活性炭吸附箱",
      "除湿机",
      "直流电源",
      "净化器",
      "UPS电源",
      "不间断电源",
    ],
  },
  {
    title: "仪器仪表",
    items: [
      "移液器",
      "单道移液器",
      "质量流量控制器",
      "精密移液器",
      "电子天平",
      "液氮罐",
      "激光器",
      "二氧化碳培养箱",
      "电泳槽",
      "体视显微镜",
    ],
  },
  {
    title: "信息化设备",
    items: [
      "笔记本电脑",
      "微机",
      "无线AP",
      "交换机",
      "平板电脑",
      "服务器",
      "工作站",
      "硬盘",
      "路由器",
      "机柜",
    ],
  },
  {
    title:"办公设备",
    items:[
      "多功能一体机",
      "投影机",
      "数码相机",
      "扫描仪",
      "红外触发相机",
      "红外相机",
      "相机镜头",
      "触控一体机",
      "幕布",
      "无线投屏",
    ],
  },
];

function Page() {
  // 获取Next.js的路由对象
  const router = useRouter();

  const searchParams = useSearchParams();
  const [inputValue, setInputValue] = useState("");
  // 控制消息暂停/继续
  const [isPaused, setIsPaused] = useState(false);

  const [messages, setMessages] = useState<Message[]>([]);

  // 用于存储等待显示的消息
  const [queuedMessages, setQueuedMessages] = useState<Message[]>([]);
  // 控制常见问题部分的显示/隐藏
  const [isFaqVisible, setIsFaqVisible] = useState(true);
  // 控制悬停状态
  const [hoveredCodeBlock, setHoveredCodeBlock] = useState<number | null>(null);

  const [expanded, setExpanded] = useState<string | null>(null); // 记录展开的Panel

  // 记录选择的知识库
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState<number | null>(null);
  const [knowledgeBases, setKnowledgeBases] = useState<{ id: number; name: string }[]>([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);


  // 用来引用消息列表底部的一个空 div
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 是否响应？
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false); // 新增状态，表示是否正在处理消息

  // 新增：维护一个状态对象来记录每条消息的复制按钮状态
  const [copyIcons, setCopyIcons] = useState<Record<number, React.ReactNode>>({});

  // 创建一个 useRef 来保存 isPaused 的状态
  const isPausedRef = useRef(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  // 背景图片自适应
  const [backgroundSize, setBackgroundSize] = useState<string>("auto");

  // 登录检查状态
  const [isAuthChecked, setIsAuthChecked] = useState(false);


  const { username } = useUserStore(); // 获取用户名、角色和清除用户状态的方法


  if (!searchParams) {
    // 跳转不可访问页面
    return <NotFoundPage />;
  }


  // 滚动到最底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView(true);
  };

  // // 黑夜模式
  // const { dark } = useDarkMode();

  // 设置样式颜色
  const textColor = "#000";
  const iconColor = "#000";

  // 名字颜色相关
  const assName = "未名小蒜";
  const backgroundColor =
  "linear-gradient(107.56deg, rgba(224, 242, 232, 0.48) 0%, rgba(229, 237, 211, 0.48) 100%)";
  const fontColor = "#50875B";
  const titleColor = "linear-gradient(90deg, #E0F2E8 0%, #E5EDD3 100%)";
  const buttonColor = "linear-gradient(225deg, #50875B -2.86%, #7DC78B 100%)";

  // 在每次消息列表更新时滚动到底部
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 当 isTyping 变为 false 时，将 queuedMessages 中的消息添加到 messages
  useEffect(() => {
    if (!isLoading && queuedMessages.length > 0) {
      const nextMessage = queuedMessages.shift()!;
      setMessages((prevMessages) => [...prevMessages, nextMessage]);
      setQueuedMessages(queuedMessages);
      handleSendMessage(nextMessage.text, 0); // 自动发送下一条消息
    }
  }, [isLoading, queuedMessages]);

  // 存储对话记录
  const putQuestion = trpc.knowledge.saveUserConversation.useMutation();

  // 计算Token生成
  const putSpeed = trpc.chat.createTokenSpeedEntry.useMutation();

  // 储存未回答问题记录
  const putNoAnswer = trpc.chat.createUnansweredQuestion.useMutation();

  const handleSendMessage = (text: string,tem: number) => {
    handleSend(
      text,
      isProcessing,
      setIsLoading,
      setIsProcessing,
      setInputValue,
      isPausedRef,
      setMessages,
      messages,
      setIsFaqVisible,
      abortControllerRef,
      scrollToBottom,
      setIsPaused,
      knowledgeBases.find((kb) => kb.id === selectedKnowledgeBase)?.name ?? "",
      putQuestion,
      putSpeed,
      putNoAnswer,
    );
  };


  const handlePauseResume = () => {
    setIsPaused((prevIsPaused) => {
      const newIsPaused = !prevIsPaused;
      isPausedRef.current = newIsPaused;

      // 如果在暂停时，将不再处理新数据
      if (newIsPaused && abortControllerRef.current) {
        abortControllerRef.current.abort();
        setIsProcessing(false);
        setIsLoading(false);
      }

      return newIsPaused;
    });
  };

  const fetchKnowledgeBases = trpc.chat.getUserAccessibleKnowledgeBases.useQuery();

  useEffect(() => {
    if (fetchKnowledgeBases.data) {
      const knowledgeBaseList = fetchKnowledgeBases.data.data.map((kb) => ({
        id: kb.id,
        name: kb.name,
      }));
      setKnowledgeBases(knowledgeBaseList);
      setSelectedKnowledgeBase(knowledgeBaseList[0]?.id || null); // 默认选择第一个知识库
    }
  }, [fetchKnowledgeBases.data]);

  const handleKnowledgeBaseChange = (event: any) => {
    setSelectedKnowledgeBase(event.target.value);
  };


  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {

    // 等待中直接返回
    if (isLoading || isProcessing) {
      e.preventDefault();
      return;
    }

    // 阻止默认事件
    e.preventDefault();

    // 参数
    const text = (e.target as HTMLAnchorElement).innerText;

    // 发消息
    handleSendMessage(text, 0);

    // 滚动到页面底部
    scrollToBottom();
  };
  const sendFeedback = trpc.chat.sendFeedback.useMutation();

  // 反馈
  const handleFeedback = async (query: string, answer: string, feedback: number) => {

    try {
      sendFeedback.mutate({
        query,
        answer,
        feedback,
        username: username ?? "",
        knowledge_base_name: "PKU0523",
      });

      antMessage.success("反馈成功");
    } catch (error) {
      antMessage.error("反馈失败，请稍后再试。");
    }
  };


  // 更新消息反馈状态
  const updateMessageFeedback = (text: string, feedbackGiven: boolean, liked?: boolean, disliked?: boolean) => {
    setMessages((prevMessages) =>
      prevMessages.map((msg) =>
        msg.text === text ? { ...msg, feedbackGiven, liked, disliked } : msg,
      ),
    );
  };

  // 喜欢
  const handleLike = (message: Message) => {
    if (!message.feedbackGiven) {
      if (message.sender === "assistant") {
        handleFeedback(message.text, message.text, 1);
        updateMessageFeedback(message.text, true, true, false);
      }
    } else {
      if (message.liked) {
        handleFeedback(message.text, message.text, 3);
        updateMessageFeedback(message.text, false, false, false);
      }
    }

  };


  const putDislikeQuestion = trpc.knowledge.putDislikeQuestion.useMutation();


  // 不喜欢
  const handleDislike = async (message: Message, index: number) => {
    if (!message.feedbackGiven) {
      if (message.sender === "assistant") {
        // 找到上一条消息，假设是用户的问题
        const userQuery = messages[index - 1];

        if (userQuery && userQuery.sender === "user") {
          // 将用户的问题 (userQuery.text) 和回答 (message.text) 传递给 handleFeedback
          handleFeedback(userQuery.text, message.text, 2);
          updateMessageFeedback(message.text, true, false, true);

          try {
            // 调用提交不满意反馈的 API
            const response = await putDislikeQuestion.mutateAsync({
              question: userQuery.text, // 用户的问题
              unsatisfactoryAnswer: message.text, // 不满意的回答
              knowledgeBase: "PKU0523", // 假设知识库名称
            });

            if (response.status === "success") {
              antMessage.success("反馈已提交");
            } else {
              antMessage.error("提交反馈失败，请稍后再试");
            }
          } catch (error) {
            console.error("提交反馈时出错:", error);
            antMessage.error("提交反馈时出错，请稍后再试");
          }
        }
      }
    } else {
      if (message.disliked) {
        const userQuery = messages[index - 1];

        if (userQuery && userQuery.sender === "user") {
          handleFeedback(userQuery.text, message.text, 3);
          updateMessageFeedback(message.text, false, false, false);
        }
      }
    }
  };


  // 复制
  const handleCopyCode = async (code: string, index: number | undefined = undefined) => {
    try {
      await navigator.clipboard.writeText(code);
      antMessage.success("复制成功！");
      if (index === undefined) return;
      setCopyIcons((prev) => ({ ...prev, [index]: <CheckOutlined /> }));
      setTimeout(() => setCopyIcons((prev) => ({ ...prev, [index]: <CopyOutlined /> })), 3000);
    } catch (err) {
      antMessage.error("浏览器不支持，请用HTTPS协议访问本网站！");
    }
  };


  const togglePanel = (key: string) => {
    setExpanded(expanded === key ? null : key);
  };

  // 重发消息
  const handleRetry = (message: Message, index: number) => {
    // 找到与当前助手消息对应的用户消息
    const correspondingUserMessage = messages[index - 1];

    // 确保找到的消息是用户发送的
    if (correspondingUserMessage && correspondingUserMessage.sender === "user") {
      handleSendMessage(correspondingUserMessage.text, 0.1); // 重新发送用户消息
    }
  };

  // 背景图片的自适应
  useEffect(() => {
    const updateBackgroundSize = () => {
      if (window.innerWidth <= 768) {
        setBackgroundSize("contain");
      } else {
        setBackgroundSize("auto");
      }
    };

    updateBackgroundSize();

    window.addEventListener("resize", updateBackgroundSize);

    return () => window.removeEventListener("resize", updateBackgroundSize);
  }, []);

  const verifyToken = trpc.user.verifyToken.verifyToken.useMutation();


  // 检查用户是否已同意
  useEffect(() => {
    // 调用 trpc 后端验证 Token
    const verifyUserToken = async () => {
      try {
        const cookies = parseCookies(); // 解析当前页面的 Cookies
        const token = cookies.token || ""; // 从 Cookies 中获取名为 "token" 的值
        const response = await verifyToken.mutateAsync({ token });
        if (response.isValid) {
          setIsAuthChecked(true);
        } else {
          antMessage.error(response.message);
          router.push("/login");
        }
      } catch (error) {
        console.error("Token verification failed:", error);
        antMessage.error("验证失败，请重新登录");
        router.push("/login");
      }
    };

    verifyUserToken();
  }, []);

  if (!isAuthChecked) {
    // 在验证用户身份之前不渲染任何内容
    return null;
  }

  return (
    <Layout style={{ marginLeft: isSidebarCollapsed ? "80px" : "250px" }}>
      <div style={{ height: "100%", background: backgroundColor,minHeight:"100vh",width:"100%" }}>
        <Watermark content={""}>
          <div style={{ display: "flex", justifyContent: "center", backgroundImage:"url('/小北.png'),url('/学长.png')",
            backgroundRepeat:"no-repeat", backgroundPosition:"0 70%,100% 100%",
            backgroundSize: backgroundSize,backgroundAttachment:"fixed",
          }}
          >
            <Sider
              collapsible
              collapsed={isSidebarCollapsed}
              onCollapse={(value) => setIsSidebarCollapsed(value)}
              width={250}
              style={{
                background: "#f7f7f7",
                borderRight: "1px solid #dcdcdc",
                position: "fixed",
                left: 0, // 确保在页面最左侧
                top: 0, // 固定在页面顶部
                height: "100vh",
                zIndex: 10, // 确保侧边栏在最上层
              }}
              trigger={isSidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} // 设置折叠按钮
            >
              <SidebarHeader>
                <Button
                  type="text"
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  icon={isSidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                />
                {!isSidebarCollapsed && <h3>选择知识库</h3>}
              </SidebarHeader>
              <Menu mode="inline" style={{ backgroundColor: "#f7f7f7", borderRight: "none" }}>
                <Menu.ItemGroup title="知识库列表" key="knowledgeBases">
                  {knowledgeBases.map((kb) => (
                    <Menu.Item key={kb.id}>
                      {isSidebarCollapsed ? (
                        <Radio.Group value={selectedKnowledgeBase} onChange={handleKnowledgeBaseChange}>
                          <Radio value={kb.id}>{kb.name[0]}</Radio> {/* 只显示第一个字 */}
                        </Radio.Group>
                      ) : (
                        <Radio.Group value={selectedKnowledgeBase} onChange={handleKnowledgeBaseChange}>
                          <Radio value={kb.id}>{kb.name}</Radio> {/* 显示完整名称 */}
                        </Radio.Group>
                      )}
                    </Menu.Item>
                  ))}
                </Menu.ItemGroup>
              </Menu>

            </Sider>
            <ChatContainer>
              {isFaqVisible && (
                <FaqSection
                  categories={categories}
                  handleLinkClick={handleLinkClick}
                  titleColor={titleColor}
                  fontColor={fontColor}

                />
              )}
              <MessageListContainer
                messages={messages}
                textColor={textColor}
                iconColor={iconColor}
                copyIcons={copyIcons}
                handleCopyCode={handleCopyCode}
                handleLike={handleLike}
                handleDislike={handleDislike}
                setHoveredCodeBlock={setHoveredCodeBlock}
                messagesEndRef={messagesEndRef}
                assName={assName}
                handleRetry={handleRetry}
                togglePanel={togglePanel}
                expanded={expanded}
                userName={username}
              />


              <StickyInputContainer isSidebarCollapsed={isSidebarCollapsed}>
                <TextAreaWithButton
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onPressEnter={() => handleSendMessage(inputValue,0)}
                  onButtonClick={() => handleSendMessage(inputValue,0)}
                  onPause={handlePauseResume}
                  isLoading={isLoading}
                  isProcessing={isProcessing}
                  isSending={!isPaused && isProcessing}
                  isPaused={isPaused}
                  buttonColor={buttonColor}
                />
              </StickyInputContainer>
              <div
                style={{
                  color: "#3d3d3d",
                  fontWeight: "lighter",
                  fontSize: "1em",
                  margin: "0 auto",
                  left: 0,
                  right: 0,
                  position: "fixed",
                  bottom: "-4px",
                  textAlign:"center",
                }}
              >
                小蒜提供的信息仅供参考，还请您仔细甄别核实。
              </div>
            </ChatContainer>

          </div>
        </Watermark>
      </div>
    </Layout>

  );
}

export default function PageWithSuspense() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Page />
    </Suspense>
  );
}

// Styled Components
const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  min-height:93.5vh;
  height: 100%;
  width: 100%;
  max-width: 1200px;
`;


const StickyInputContainer = styled.div<{ isSidebarCollapsed: boolean }>`
  position: fixed;
  bottom: 20px;
  background: #fff;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: end;
  border-radius: 10px;
  width: 60%;
  max-width: 1200px;
  left: calc(50% + ${(props) => (props.isSidebarCollapsed ? "30px" : "125px")});
  transform: translateX(-50%);
  transition: left 0.3s ease;
`;


const SidebarHeader = styled.div`
  display: flex;
  align-items: center;
  padding: 10px;
  font-size: 16px;
  background-color: #f7f7f7;
  border-bottom: 1px solid #dcdcdc;
  h3 {
    margin: 0 0 0 10px;
    font-size: 16px;
    font-weight: 600;
    color: #333;
  }
`;
