import React from 'react';
import './Layout.css';
import Header from './Header';

export default function Layout({ children }){
  return (
    <div className="hs-app">
      <Header />
      <main className="hs-main">
        {children}
      </main>
      <footer className="hs-footer">&copy; {new Date().getFullYear()} Hostel System</footer>
    </div>
  );
}
