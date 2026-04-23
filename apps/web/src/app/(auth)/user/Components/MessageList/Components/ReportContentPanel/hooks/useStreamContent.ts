import { useCallback, useEffect, useRef, useState } from "react";

import { StreamContentState } from "../types";
import { usePageVisibility } from "./usePageVisibility";

interface UseStreamContentOptions {
  content?: string;
  isStatic?: boolean;
  loadError?: string;
}

export const useStreamContent = ({
  content,
  isStatic,
  loadError,
}: UseStreamContentOptions): StreamContentState & { resetState: () => void } => {
  const [displayedContent, setDisplayedContent] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);

  const targetContentRef = useRef<string>("");
  const streamIndexRef = useRef<number>(0);
  const cancelRef = useRef(false);
  const streamingRef = useRef(false);
  const isMountedRef = useRef(true);

  // 页面不可见时的处理
  const handlePageHidden = useCallback(() => {
    if (targetContentRef.current.length > streamIndexRef.current) {
      cancelRef.current = true;
      setDisplayedContent(targetContentRef.current);
      streamIndexRef.current = targetContentRef.current.length;
      streamingRef.current = false;
      setIsStreaming(false);
    }
  }, []);

  const isPageVisibleRef = usePageVisibility(handlePageHidden);

  const CHUNK_SIZE = 80;
  const FRAME_MS = 16;

  // 流式输出动画
  const streamContent = useCallback(async () => {
    if (streamingRef.current || !isMountedRef.current) {
      return;
    }

    streamingRef.current = true;
    setIsStreaming(true);
    cancelRef.current = false;

    let lastTime = Date.now();

    while (
      streamIndexRef.current < targetContentRef.current.length &&
      !cancelRef.current &&
      isMountedRef.current
    ) {
      if (!isPageVisibleRef.current) {
        if (isMountedRef.current) {
          setDisplayedContent(targetContentRef.current);
          streamIndexRef.current = targetContentRef.current.length;
        }
        break;
      }

      streamIndexRef.current = Math.min(
        streamIndexRef.current + CHUNK_SIZE,
        targetContentRef.current.length,
      );
      if (isMountedRef.current) {
        setDisplayedContent(targetContentRef.current.slice(0, streamIndexRef.current));
      }

      const now = Date.now();
      const elapsed = now - lastTime;
      if (elapsed < FRAME_MS) {
        await new Promise((resolve) => setTimeout(resolve, FRAME_MS - elapsed));
      }
      lastTime = Date.now();
    }

    streamingRef.current = false;
    if (isMountedRef.current) {
      setIsStreaming(false);
    }
  }, [isPageVisibleRef]);

  // 重置状态
  const resetState = useCallback(() => {
    cancelRef.current = true;
    setDisplayedContent("");
    targetContentRef.current = "";
    streamIndexRef.current = 0;
    streamingRef.current = false;
    setIsStreaming(false);
  }, []);

  // 监听内容变化
  useEffect(() => {
    isMountedRef.current = true;

    if (loadError) {
      resetState();
      return;
    }

    if (!content) {
      resetState();
      return;
    }

    if (isStatic) {
      cancelRef.current = true;
      targetContentRef.current = content;
      setDisplayedContent(content);
      streamIndexRef.current = content.length;
      streamingRef.current = false;
      setIsStreaming(false);
      return;
    }

    const isNewContent =
      !content.startsWith(targetContentRef.current) ||
      targetContentRef.current.length === 0;

    if (isNewContent) {
      cancelRef.current = true;
      streamingRef.current = false;

      setTimeout(() => {
        if (!isMountedRef.current) return;

        targetContentRef.current = content;
        streamIndexRef.current = 0;
        setDisplayedContent("");
        cancelRef.current = false;

        if (!isPageVisibleRef.current) {
          setDisplayedContent(content);
          streamIndexRef.current = content.length;
        } else {
          streamContent();
        }
      }, 10);
    } else {
      targetContentRef.current = content;

      if (!isPageVisibleRef.current) {
        setDisplayedContent(content);
        streamIndexRef.current = content.length;
        return;
      }

      if (!streamingRef.current && content.length > streamIndexRef.current) {
        cancelRef.current = false;
        streamContent();
      }
    }

    return () => {
      isMountedRef.current = false;
      cancelRef.current = true;
    };
  }, [content, isStatic, loadError, streamContent, resetState, isPageVisibleRef]);

  return {
    displayedContent,
    isStreaming,
    resetState,
  };
};
