// 流式处理工具
export class StreamProcessor {
  private buffer = "";
  private isProcessing = false;

  constructor(
    private onUpdate: (content: string) => void,
    private delay: number = 30, // 每个字符的延迟时间(ms)
  ) {}

  // 添加新内容到缓冲区
  addContent(content: string) {
    this.buffer += content;
    if (!this.isProcessing) {
      this.processBuffer();
    }
  }

  // 逐字符处理缓冲区内容
  private async processBuffer() {
    this.isProcessing = true;

    while (this.buffer.length > 0) {
      // 取出一个字符
      const char = this.buffer[0];
      this.buffer = this.buffer.slice(1);

      // 更新显示
      this.onUpdate(char);

      // 添加延迟
      await new Promise((resolve) => setTimeout(resolve, this.delay));
    }

    this.isProcessing = false;
  }

  // 清空缓冲区
  clear() {
    this.buffer = "";
    this.isProcessing = false;
  }
}

// SSE 数据解析器
export class SSEParser {
  private buffer = "";

  constructor(private onMessage: (data: any) => void) {}

  // 处理接收到的数据块
  processChunk(chunk: string) {
    this.buffer += chunk;

    const lines = this.buffer.split("\n");
    this.buffer = lines.pop() || ""; // 保留最后一个不完整的行

    for (const line of lines) {
      if (line.startsWith("data:")) {
        try {
          const jsonStr = line.slice(5).trim();
          if (jsonStr) {
            const data = JSON.parse(jsonStr);
            this.onMessage(data);
          }
        } catch (error) {
          console.warn("JSON解析错误:", error);
        }
      }
    }
  }
}
