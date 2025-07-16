// 阿拉伯数字转中文数字（支持到9999）
export default function numberToChinese(num: number): string {
  const units = ["", "十", "百", "千"];
  const chars = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  if (num === 0) return chars[0];
  let str = "";
  let i = 0;
  while (num > 0) {
    const n = num % 10;
    if (n !== 0) {
      str = chars[n] + units[i] + str;
    } else if (!str.startsWith(chars[0])) {
      str = chars[0] + str;
    }
    num = Math.floor(num / 10);
    i++;
  }
  // 处理十几、二十等特殊情况
  str = str.replace(/^一十/, "十");
  // 去除末尾的“零”
  str = str.replace(/零+$/, "");
  // 连续零只保留一个
  str = str.replace(/零+/g, "零");
  return str;
}
