import React from 'react';
import Auth from '../Auth/auth.jsx';

export default function LoginPage({ onAuthSuccess }) {
  return (
    <div className="hs-container">
      <div className="hs-card" style={{width:420,maxWidth:'95%'}}>
        <Auth onAuthSuccess={onAuthSuccess} />
      </div>
    </div>
  );
}
