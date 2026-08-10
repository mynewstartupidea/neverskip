import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props { children: ReactNode; }
interface State { error: Error | null; }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Uncaught error:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          className="h-full flex flex-col items-center justify-center gap-4 px-8 text-center"
          style={{ background: "#0d0d0f" }}
        >
          <p className="text-4xl">⚠️</p>
          <p className="font-black text-white text-lg">Something went wrong</p>
          <p className="text-white/40 text-sm">{this.state.error.message}</p>
          <button
            onClick={() => this.setState({ error: null })}
            className="mt-2 px-6 py-3 rounded-2xl font-black text-sm text-white"
            style={{ background: "linear-gradient(135deg, #ff6b00, #ff3b7a)" }}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
