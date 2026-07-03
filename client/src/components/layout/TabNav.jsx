import React from 'react';

const TABS = [
  { label: '📊 Analytics', index: 0 },
  { label: '📜 Ledger', index: 1 },
  { label: '🛡️ Security', index: 2 },
  { label: '⚙️ Control Panel', index: 3 },
];

export default function TabNav({ activeTab, onTabChange, isAdmin }) {
  return (
    <nav className="flex flex-wrap gap-2">
      {TABS.map((tab) => (
        <button
          key={tab.index}
          onClick={() => onTabChange(tab.index)}
          className={`tab-btn ${
            activeTab === tab.index ? 'tab-btn-active' : 'tab-btn-inactive'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
