import type { Metadata } from "next";
import { TaskGroupsView } from "./TaskGroupsView";

export const metadata: Metadata = { title: "Social tasks" };

// Social tasks by group with custom stars (owner, 29 Nov). Replaced the social posting tool (SocialView).
export default function Page() {
  return <TaskGroupsView />;
}
