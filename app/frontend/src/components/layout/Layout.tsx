import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Close sidebar on route change (mobile)
  useEffect(() => {
    document.body.classList.remove('toggle-sidebar');
    setSidebarOpen(false);
  }, [location]);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
    document.body.classList.toggle('toggle-sidebar');
  };

  return (
    <>
      <Header onToggleSidebar={toggleSidebar} />
      <Sidebar />
      <main id="main" className="main">
        <Outlet />
      </main>
      <Footer />
      <a
        href="#"
        className={`back-to-top d-flex align-items-center justify-content-center${sidebarOpen ? '' : ''}`}
        onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
      >
        <i className="bi bi-arrow-up-short" />
      </a>
    </>
  );
}
