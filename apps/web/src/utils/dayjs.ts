import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

// 对于部分需要以+8时区为基准获取时间的，应调用此处的dayjs
dayjs.extend(utc);
dayjs.extend(timezone);

export default dayjs;
