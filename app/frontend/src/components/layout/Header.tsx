import { Link } from 'react-router-dom';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export default function Header({ onToggleSidebar }: HeaderProps) {
  return (
    <header id="header" className="header fixed-top d-flex align-items-center">
      <div className="d-flex align-items-center justify-content-between">
        <Link to="/" className="logo d-flex align-items-center text-decoration-none">
          <span className="d-none d-lg-block">CINEINDEX</span>
        </Link>
        <i
          className="bi bi-list toggle-sidebar-btn"
          onClick={onToggleSidebar}
          role="button"
          aria-label="Toggle sidebar"
        />
      </div>
    </header>
  );
}
