import styled from "styled-components";

const ReportFileCard = ({
  title,
  onClick,
}: {
  title: string;
  onClick?: () => void;
}) => (
  <ReportCardContainer onClick={onClick}>
    <div style={{ display: "flex", alignItems: "center", width: "100%" }}>
      <FileIconWrapper>
        {/* SVG 文件图标 */}
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="3" width="18" height="18" rx="4" fill="#EAF2FF" />
          <path d="M7 8h10M7 12h7M7 16h4" stroke="#4A82EA" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </FileIconWrapper>
      <div style={{ flex: 1, minWidth: 0 }}>
        <ReportTitle title={title}>{title}</ReportTitle>
      </div>
      {/* SVG 报告预览图 */}
      <PreviewSvg
        width="98"
        height="68"
        viewBox="0 0 98 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="98" height="68" rx="8" fill="#F7FAFF" />
        <rect x="12" y="10" width="74" height="48" rx="6" fill="#fff" stroke="#E4ECF7" strokeWidth="1.5" />
        <rect x="20" y="20" width="40" height="7" rx="2" fill="#E9F0FB" />
        <rect x="20" y="30" width="58" height="5" rx="2" fill="#F0F6FF" />
        <rect x="20" y="38" width="48" height="5" rx="2" fill="#F0F6FF" />
        <rect x="20" y="46" width="28" height="5" rx="2" fill="#F0F6FF" />
        <rect x="64" y="18" width="18" height="16" rx="3" fill="#E5EDFB" />
        <rect x="66" y="20" width="14" height="12" rx="2" fill="#D2E2FE" />
        <rect x="64" y="18" width="18" height="16" rx="3" stroke="#D2E2FE" strokeWidth="1" />
        <rect x="12" y="10" width="74" height="48" rx="6" stroke="#E4ECF7" strokeWidth="1.5" />
      </PreviewSvg>
    </div>
  </ReportCardContainer>
);

// 样式
const ReportCardContainer = styled.div`
  display: flex;
  align-items: center;
  background: #fafdff;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(74,130,234,0.06);
  padding: 20px 28px 20px 20px;
  min-width: 350px;
  min-height: 90px;
  max-width: 540px;
  cursor: pointer;
  margin-bottom: 12px;
  transition: box-shadow .2s;
  &:hover {
    box-shadow: 0 4px 16px rgba(74,130,234,0.10);
  }
`;
const FileIconWrapper = styled.div`
  width: 40px;
  height: 40px;
  background: #eaf2ff;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
`;
const ReportTitle = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: #222;
  max-width: 240px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;
const PreviewSvg = styled.svg`
  width: 98px;
  height: 68px;
  margin-left: 22px;
  border-radius: 8px;
  background: #f2f4fa;
  box-shadow: 0 2px 8px rgba(74,130,234,0.03);
  flex-shrink: 0;
`;

export default ReportFileCard;
