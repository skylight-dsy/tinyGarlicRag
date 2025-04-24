import React from "react";
import styled from "styled-components";

interface InputWithPrefixProps {
  prefix: string;
  children: React.ReactNode;
}

const InputWithPrefix: React.FC<InputWithPrefixProps> = ({ prefix, children }) => {

  return (
    <Wrapper>
      <Prefix>
        {prefix}
      </Prefix>
      {children}
    </Wrapper>
  );
};

const Wrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 15px;
`;

const Prefix = styled.span`
  color: #595959;
`;

export default InputWithPrefix;
