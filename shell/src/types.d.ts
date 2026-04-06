// Type declarations for Module Federation remote modules.
// These are resolved at runtime by Webpack; TypeScript needs stubs.

declare module "analytics/App" {
  import { ComponentType } from "react";
  const AnalyticsApp: ComponentType;
  export default AnalyticsApp;
}

declare module "users/App" {
  import { ComponentType } from "react";
  const UsersApp: ComponentType;
  export default UsersApp;
}

declare module "settings/App" {
  import { ComponentType } from "react";
  const SettingsApp: ComponentType;
  export default SettingsApp;
}

declare module "todos/App" {
  import { ComponentType } from "react";
  const TodosApp: ComponentType;
  export default TodosApp;
}
