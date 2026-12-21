import type { ReactNode } from "react";
import { Dialog } from "../ui/dialog";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  size?: "md" | "lg";
}

/** A panel on the right side of the workspace. It has the same focus and Escape rules as a dialog. */
export function Drawer({ subtitle, size = "md", ...rest }: DrawerProps) {
  return <Dialog {...rest} description={subtitle} side={size} initialFocus="none" />;
}
