import type { Metadata } from "next";
import { MyProfile } from "./my-profile";

export const metadata: Metadata = { title: "Moi" };

export default function MoiPage() {
  return <MyProfile />;
}
