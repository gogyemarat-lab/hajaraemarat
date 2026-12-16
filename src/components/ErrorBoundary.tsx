import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع في التطبيق.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F5EFE8] text-[#4A2C1D] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white border border-[#D8C7B4] p-8 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#4A2C1D]">
              تعذر تحميل الصفحة مؤقتاً
            </h1>
            <p className="text-sm text-[#6F5343] leading-relaxed">
              واجهنا عائقاً تقنياً بسيطاً أثناء مزامنة بيانات المتجر. يمكنك إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#4A2C1D] text-white text-sm font-medium hover:bg-[#5C3826] transition-colors cursor-pointer"
            >
              إعادة تحميل المتجر
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
