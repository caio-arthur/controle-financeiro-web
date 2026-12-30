import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { HeaderSlot } from "./headerSlot";
export function Subtitle({ children }: { children: ReactNode }) {
  const slot = useContext(HeaderSlot);
  return slot ? createPortal(children, slot) : null;
}
