import { NavLink } from 'react-router-dom';

export default function Sidebar() {
  return (
    <aside id="sidebar" className="sidebar">
      <ul className="sidebar-nav" id="sidebar-nav">
        <li className="nav-item">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : 'collapsed'}`
            }
          >
            <i className="bi bi-search" />
            <span>Search Actors</span>
          </NavLink>
        </li>

        <li className="nav-item">
          <NavLink
            to="/discover"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : 'collapsed'}`
            }
          >
            <i className="bi bi-compass" />
            <span>Discover</span>
          </NavLink>
        </li>

        <li className="nav-item">
          <NavLink
            to="/movies"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : 'collapsed'}`
            }
          >
            <i className="bi bi-film" />
            <span>Movies</span>
          </NavLink>
        </li>

        <li className="nav-item">
          <NavLink
            to="/tv"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : 'collapsed'}`
            }
          >
            <i className="bi bi-tv" />
            <span>TV Shows</span>
          </NavLink>
        </li>

        <li className="nav-item">
          <NavLink
            to="/favorites"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : 'collapsed'}`
            }
          >
            <i className="bi bi-heart" />
            <span>Favorites</span>
          </NavLink>
        </li>

        <li className="nav-heading">System</li>

        <li className="nav-item">
          <a className="nav-link collapsed" href="/metrics" target="_blank" rel="noreferrer">
            <i className="bi bi-bar-chart" />
            <span>Metrics</span>
          </a>
        </li>
      </ul>
    </aside>
  );
}
