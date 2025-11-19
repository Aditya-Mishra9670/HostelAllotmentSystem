import React, { Suspense } from 'react';
const AdminAuth = React.lazy(() => import('../admin/adminAuth.jsx'));

class PageErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('Admin page error:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <div style={{color: 'red', padding: 16, background: '#ffebee', borderRadius: 4, margin: 12}}>Error loading admin page: {this.state.error?.message}</div>;
    }
    return this.props.children;
  }
}

export default function AdminPage(){
  return (
    <PageErrorBoundary>
      <div className="hs-container">
        <div className="hs-card" style={{width:980,maxWidth:'98%'}}>
          <Suspense fallback={<div>Loading admin...</div>}>
            <AdminAuth />
          </Suspense>
        </div>
      </div>
    </PageErrorBoundary>
  );
}
