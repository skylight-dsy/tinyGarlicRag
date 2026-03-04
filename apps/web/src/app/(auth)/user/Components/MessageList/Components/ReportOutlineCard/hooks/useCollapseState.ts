import { useCallback, useEffect, useRef, useState } from "react";
import type { Report } from "src/models/message";

export const useCollapseState = (report: Report, id: number) => {
  const [activeChapterKeys, setActiveChapterKeys] = useState<string[]>([]);
  const [activeSectionKeys, setActiveSectionKeys] = useState<Record<number, string[]>>({});
  const [activeSubSectionKeys, setActiveSubSectionKeys] = useState<Record<string, string[]>>({});

  const isInitializedRef = useRef(false);
  const lastReportIdRef = useRef<number | null>(null);

  const getSubSectionKey = useCallback(
    (chapterIdx: number, sectionIdx: number) => `${chapterIdx}-${sectionIdx}`,
    [],
  );

  const initializeCollapseKeys = useCallback((reportData: Report) => {
    const chapterKeys = reportData.outline.slice(1).map((_, idx) => idx.toString());
    setActiveChapterKeys(chapterKeys);

    const sectionKeys: Record<number, string[]> = {};
    const subSectionKeys: Record<string, string[]> = {};

    reportData.outline.slice(1).forEach((chapter, idx) => {
      const chapterIdx = idx + 1;
      sectionKeys[chapterIdx] = chapter.sections.map((_, i) => i.toString());

      chapter.sections.forEach((section, sectionIdx) => {
        if (section.subSections && section.subSections.length > 0) {
          const key = getSubSectionKey(chapterIdx, sectionIdx);
          subSectionKeys[key] = section.subSections.map((_, i) => i.toString());
        }
      });
    });

    setActiveSectionKeys(sectionKeys);
    setActiveSubSectionKeys(subSectionKeys);
  }, [getSubSectionKey]);

  useEffect(() => {
    const shouldInitialize = !isInitializedRef.current || lastReportIdRef.current !== id;

    if (shouldInitialize) {
      initializeCollapseKeys(report);
      isInitializedRef.current = true;
      lastReportIdRef.current = id;
    }
  }, [report, id, initializeCollapseKeys]);

  return {
    activeChapterKeys,
    setActiveChapterKeys,
    activeSectionKeys,
    setActiveSectionKeys,
    activeSubSectionKeys,
    setActiveSubSectionKeys,
    getSubSectionKey,
  };
};
