"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { soundManager } from "@/lib/soundManager";
import { Icon } from "./Icons";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Catches a crash inside one window, so the rest of the desktop carries on. */
export class WindowErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`"${this.props.title}" stopped working`, error, info.componentStack);
    soundManager.play("ding");
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="grid h-full place-items-center overflow-auto bg-[#f0f0f0] p-4">
        <div className="w-full max-w-sm border border-[#8a8a8a] bg-white shadow-[2px_2px_6px_rgba(0,0,0,0.3)]">
          <div className="flex gap-3 p-4">
            <Icon name="error" size={36} className="shrink-0" />
            <div>
              <p className="text-[15px] leading-snug text-heading">This program has stopped working</p>
              <p className="mt-1.5">A problem caused {this.props.title} to stop working correctly. Your other windows are not affected.</p>
            </div>
          </div>
          <div className="flex justify-end border-t border-[#dfdfdf] bg-[#f0f0f0] px-3 py-2">
            <button autoFocus className="btn btn-default" onClick={this.props.onClose}>Close Window</button>
          </div>
        </div>
      </div>
    );
  }
}
