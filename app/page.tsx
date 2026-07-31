import type { Metadata } from "next";
import { RefundRightTool } from "./RefundRightTool";

export const metadata: Metadata = {
  title: "稅捐稽徵法第28條｜退稅請求權期間判斷工具",
  description:
    "依錯誤歸責對象與稅款繳納日期，動態呈現不得申請、10年或15年的退稅請求權期間。",
};

export default function Home() {
  return <RefundRightTool />;
}
