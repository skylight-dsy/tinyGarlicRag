const numberToChinese = (num: number): string => {
  const chineseNumbers = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  if (num <= 10) return chineseNumbers[num];
  if (num < 20) return "十" + (num % 10 === 0 ? "" : chineseNumbers[num % 10]);
  const tens = Math.floor(num / 10);
  const ones = num % 10;
  return chineseNumbers[tens] + "十" + (ones === 0 ? "" : chineseNumbers[ones]);
};

export default numberToChinese;
