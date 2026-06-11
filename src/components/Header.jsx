import React, { useState, useRef } from 'react';
import { Cloud, Search, Bell, ChevronDown, LogOut, Settings, User } from 'lucide-react';

export default function Header({ user, searchQuery, onSearchChange, onLogout }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-logo">
          <div className="header-logo-icon">
            <Cloud size={18} />
          </div>
          <span className="header-logo-text">CloudVault</span>
        </div>

        <div className="header-search">
          <Search className="header-search-icon" size={16} />
          <input
            id="global-search"
            type="text"
            placeholder="Search files and folders..."
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className="header-right">
        <button className="header-btn" title="Notifications" id="notifications-btn">
          <Bell size={18} />
        </button>

        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <button
            className="header-user"
            onClick={() => setShowDropdown(!showDropdown)}
            id="user-menu-btn"
          >
            <div className="header-avatar">{initials}</div>
            <span className="header-user-name">{user?.name}</span>
            <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
          </button>

          {showDropdown && (
            <div className="user-dropdown glass-elevated">
              <button className="dropdown-item" onClick={() => setShowDropdown(false)}>
                <User size={16} />
                Profile
              </button>
              <button className="dropdown-item" onClick={() => setShowDropdown(false)}>
                <Settings size={16} />
                Settings
              </button>
              <div className="dropdown-divider" />
              <button
                className="dropdown-item danger"
                onClick={() => { setShowDropdown(false); onLogout(); }}
                id="logout-btn"
              >
                <LogOut size={16} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
