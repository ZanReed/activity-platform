// ConfirmChunkBoundary.tsx — a lazy confirm that cannot load cancels its
// action instead of taking the page down (review C10 slice 5).
import { Component, type ReactNode } from 'react';

/** If the confirm's chunk cannot load (the warm-up failed and the network is
 *  down now), the app's error boundary would replace the whole page and the
 *  teacher's unsaved grade with it (Fable review). This one renders nothing
 *  and cancels the action instead, so the grade stays on screen. */
export default class ConfirmChunkBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onFail();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
