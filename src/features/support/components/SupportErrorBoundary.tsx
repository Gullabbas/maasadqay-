"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class SupportErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Support system error caught by boundary:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-white border border-stone-200 shadow-xl max-w-sm text-xs space-y-2">
          <div className="flex items-center gap-2 text-amber-800 font-bold">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span>Support Assistant Temporarily Unavailable</span>
          </div>
          <p className="text-stone-500">
            You can reach our Lahore team directly on WhatsApp at{" "}
            <a
              href="https://wa.me/923154245424"
              target="_blank"
              rel="noreferrer"
              className="text-brand-600 font-semibold underline"
            >
              0315-4245424
            </a>
            .
          </p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="text-[11px] font-semibold text-stone-600 hover:text-stone-900 flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Reload Assistant
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
