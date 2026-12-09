import './PageHeader.css';

function PageHeader({ eyebrow, title, name, afterName, badge, subtitle, actions }) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {name && (
          <div className="page-name-row">
            <span className="page-name">{name}</span>
            {afterName}
            {badge && <span className="page-badge">{badge}</span>}
          </div>
        )}
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export default PageHeader;