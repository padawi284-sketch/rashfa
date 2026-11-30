'use client';
import Link from 'next/link';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from './store-provider';

export function Header() {
  const { count } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  return (
    <header className="header">
      <div className="container nav">
        <Link href="/" className="brand" onClick={closeMenu}>رشفة<span>.</span></Link>
        <nav className={menuOpen ? 'main-nav nav-open' : 'main-nav'} aria-label="التنقل الرئيسي">
          <Link href="/" onClick={closeMenu}>الرئيسية</Link>
          <Link href="/shop" onClick={closeMenu}>كل المشروبات</Link>
          <a href="/#categories" onClick={closeMenu}>الأقسام</a>
          <Link href="/admin" onClick={closeMenu}>لوحة التحكم</Link>
        </nav>
        <div className="nav-actions">
          <Link href="/cart" className="cart-link" aria-label={`السلة، ${count} منتجات`}><ShoppingBag size={19}/> <span>السلة</span><b>{count}</b></Link>
          <button className="menu-toggle" type="button" aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={21}/> : <Menu size={21}/>}</button>
        </div>
      </div>
    </header>
  );
}
