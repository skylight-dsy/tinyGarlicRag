import styled, { keyframes } from "styled-components";

export const ScrollFadeWrapper = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  & > :nth-child(1) {
    padding-top: 40px;
  }

  /* 顶部渐变遮罩 */
  &::before {
    content: "";
    pointer-events: none;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 50px;
    background: linear-gradient(to top, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.95) 100%);
    z-index: 1;
  }

  /* 底部渐变遮罩 */
  &::after {
    content: "";
    pointer-events: none;
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 80px;
    background: linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.95) 100%);
    z-index: 1;
  }
`;

export const ChatContainer = styled.div<{ $previewWidth?: number }>`
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  overflow: hidden;
  height: 100%;
  transition: padding-right 0.15s ease, height 0.3s ease;
  margin: 0 auto;
  padding-right: ${({ $previewWidth }) => ($previewWidth ? `${$previewWidth}px` : "0")};

  @media (max-width: 768px) {
    width: auto;
  }
`;

export const ReportWelcomeContainer = styled.div<{ totalSidebarOffset: number }>`
  position: fixed;
  top: 64px;
  bottom: 40px;
  left: ${({ totalSidebarOffset }) => `${totalSidebarOffset}px`};
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow-y: auto;
  transition: left 0.3s ease;

  @media (max-width: 768px) {
    left: 0 !important;
    padding: 16px;
    top: 56px;
  }
`;

export const ReportWelcomeContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 800px;
  gap: 16px;
`;

export const FaqWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 16px;
`;

export const InputWrapper = styled.div`
  width: 100%;
  max-width: 800px;
`;

export const ModelWelcomeContainer = styled.div<{ totalSidebarOffset: number }>`
  position: fixed;
  top: 64px;
  bottom: 120px;
  left: ${({ totalSidebarOffset }) => `${totalSidebarOffset}px`};
  right: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow-y: auto;
  padding: 24px 20px;
  transition: left 0.3s ease;

  @media (max-width: 768px) {
    left: 0 !important;
    padding: 16px;
    top: 56px;
    bottom: 100px;
  }
`;

export const StickyInputContainer = styled.div<{
  $isSidebarCollapsed: boolean;
  $isFaqVisible: boolean;
  $isConversationSidebarVisible: boolean;
  $isLoadingRecommend: boolean;
}>`
  position: fixed;
  bottom: 33px;
  transform: translateX(-50%);
  align-items: end;
  border-radius: 15px;
  width: 55%;
  max-width: 800px;
  transition: left 0.3s ease, bottom 0.3s ease;
  z-index: 10;

  @media (max-width: 1024px) {
    width: 70%;
  }

  @media (max-width: 768px) {
    width: 90%;
    left: 50% !important;
    transform: translateX(-50%) !important;
    bottom: 16px !important;
  }

  @media (max-width: 480px) {
    width: 95%;
    left: 50% !important;
    transform: translateX(-50%) !important;
    bottom: 12px !important;
  }
`;

export const StickyDisclaimerContainer = styled.div<{
  $isSidebarCollapsed: boolean;
  $isConversationSidebarVisible: boolean;
}>`
  position: fixed;
  bottom: 5px;
  color: #8c8c8c;
  font-weight: lighter;
  font-size: 0.9em;
  text-align: center;
  transform: translateX(-50%);
  transition: left 0.3s ease;
  z-index: 5;

  @media (max-width: 768px) {
    left: 50% !important;
    font-size: 0.75em;
  }
`;

export const ScrollToBottomBtn = styled.button<{ $visible: boolean }>`
  position: fixed;
  bottom: 148px;
  transform: translateX(-50%);
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 16px;
  border-radius: 20px;
  border: 1px solid rgba(74, 130, 234, 0.3);
  background: rgba(255, 255, 255, 0.92);
  color: #4a82ea;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(74, 130, 234, 0.18);
  backdrop-filter: blur(6px);
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  pointer-events: ${({ $visible }) => ($visible ? "auto" : "none")};
  transition: opacity 0.2s ease, box-shadow 0.2s ease;
  white-space: nowrap;

  &:hover {
    background: #e6f1fc;
    box-shadow: 0 4px 14px rgba(74, 130, 234, 0.28);
  }

  svg {
    font-size: 12px;
  }
`;

const spin = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

export const ConversationLoadingOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
  backdrop-filter: blur(2px);
`;

export const LoadingSpinner = styled.div`
  width: 36px;
  height: 36px;
  border: 3px solid #e6f4ff;
  border-top: 3px solid #1890ff;
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
  margin-bottom: 12px;
`;

export const LoadingText = styled.div`
  color: #1890ff;
  font-size: 14px;
  font-weight: 500;
`;
