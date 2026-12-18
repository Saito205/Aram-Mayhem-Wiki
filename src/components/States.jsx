import { Component } from 'react';

export const Loading = () => <p className="state" role="status">Đang tải dữ liệu…</p>;

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    const missing = this.state.error.message.startsWith("Không đọc được");
    return (
      <div className="state" role="alert">
        <h1>{missing ? "Chưa đọc được dữ liệu" : "Trang gặp lỗi"}</h1>
        {missing
          ? <p>Chạy <code>npm run update</code> trong thư mục dự án để tải dữ liệu, rồi tải lại trang.</p>
          : <p><a href={import.meta.env.BASE_URL}>Tải lại từ trang chủ</a></p>}
        <p className="muted">{this.state.error.message}</p>
      </div>
    );
  }
}
