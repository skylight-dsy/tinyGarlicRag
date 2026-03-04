import { useEffect, useRef } from "react";

export const usePageVisibility = (onHidden?: () => void) => {
  const isPageVisibleRef = useRef(true);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === "visible";
      isPageVisibleRef.current = isVisible;

      if (!isVisible && onHidden) {
        onHidden();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [onHidden]);

  return isPageVisibleRef;
};
