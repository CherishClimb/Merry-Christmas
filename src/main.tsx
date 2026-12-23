import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { StoreProvider } from './ui/store';
import './styles.css';

/** If a screen ever fails, offer a reload; the saved game is untouched. */
class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <div className="oops"><p>魔法打了个嗝，分数已保存。<br />A little magic hiccup. Your scores are safe.</p><button className="btn btn-gold" onClick={() => location.reload()}>重新加载 · Reload</button></div> : this.props.children; }
}
createRoot(document.getElementById('root')!).render(<StrictMode><Safe><StoreProvider><App /></StoreProvider></Safe></StrictMode>);
