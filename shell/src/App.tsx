import React, { Suspense, lazy, Component, ReactNode } from "react";
import { Routes, Route, NavLink, Navigate } from "react-router-dom";
import "./styles.css";

// Lazy-load remote micro apps via Module Federation
const AnalyticsApp = lazy(() => import("analytics/App"));
const UsersApp = lazy(() => import("users/App"));
const SettingsApp = lazy(() => import("settings/App"));
const TodosApp = lazy(() => import("todos/App"));

interface RemoteWrapperProps {
  children: ReactNode;
}

const RemoteWrapper: React.FC<RemoteWrapperProps> = ({ children }) => {
  return (
    <Suspense fallback={<div className="loading">Loading...</div>}>
      <ErrorBoundary>{children}</ErrorBoundary>
    </Suspense>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children?: ReactNode }, ErrorBoundaryState> {
  constructor(props: {}) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="error-state">
          <h3>Failed to load micro app</h3>
          <p>Make sure the remote application is running.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const App: React.FC = () => {
  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>Admin Portal</h1>
          <span className="badge">MFE Demo</span>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/analytics"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            <span className="nav-icon">&#9679;</span> Analytics
          </NavLink>
          <NavLink
            to="/users"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            <span className="nav-icon">&#9679;</span> Users
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            <span className="nav-icon">&#9679;</span> Settings
          </NavLink>
          <NavLink
            to="/todos"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            <span className="nav-icon">&#9679;</span> Todos
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="app-info">
            <span>Shell: :3000</span>
            <span>Analytics: :3001</span>
            <span>Users: :3002</span>
            <span>Settings: :3003</span>
            <span>Todos: :3004</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/analytics" replace />} />
          <Route
            path="/analytics"
            element={
              <RemoteWrapper>
                <AnalyticsApp />
              </RemoteWrapper>
            }
          />
          <Route
            path="/users"
            element={
              <RemoteWrapper>
                <UsersApp />
              </RemoteWrapper>
            }
          />
          <Route
            path="/settings"
            element={
              <RemoteWrapper>
                <SettingsApp />
              </RemoteWrapper>
            }
          />
          <Route
            path="/todos"
            element={
              <RemoteWrapper>
                <TodosApp />
              </RemoteWrapper>
            }
          />
        </Routes>
      </main>
    </div>
  );
};

export default App;
