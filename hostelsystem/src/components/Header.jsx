import React from 'react';
import './Header.css';
import { Link } from 'react-router-dom';

export default function Header(){
  return (
    <header className="hs-header">
      <div className="hs-header-left">
        <Link to="/" className="hs-brand">Hostel System</Link>
      </div>
      <nav className="hs-nav">
        <Link to="/">Apply</Link>
        <Link to="/login">Login/Register</Link>
        <Link to="/admin" className="hs-admin">Admin</Link>
      </nav>
    </header>
  );
}
