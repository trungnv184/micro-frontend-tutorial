import React, { useState, ChangeEvent, FormEvent } from "react";
import "./styles.css";

type Language = "en" | "es" | "fr" | "vi";
type Timezone = "UTC" | "EST" | "PST" | "ICT";

interface Settings {
  siteName: string;
  language: Language;
  darkMode: boolean;
  emailNotifications: boolean;
  pushNotifications: boolean;
  timezone: Timezone;
}

const defaultSettings: Settings = {
  siteName: "Admin Portal",
  language: "en",
  darkMode: false,
  emailNotifications: true,
  pushNotifications: false,
  timezone: "UTC",
};

const App: React.FC = () => {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [saved, setSaved] = useState<boolean>(false);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]): void => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="settings-app">
      <h2>Settings</h2>

      <form onSubmit={handleSave} className="settings-form">
        <div className="form-group">
          <label>Site Name</label>
          <input
            type="text"
            value={settings.siteName}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              update("siteName", e.target.value)
            }
          />
        </div>

        <div className="form-group">
          <label>Language</label>
          <select
            value={settings.language}
            onChange={(e: ChangeEvent<HTMLSelectElement>) =>
              update("language", e.target.value as Language)
            }
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="vi">Vietnamese</option>
          </select>
        </div>

        <div className="form-group">
          <label>Timezone</label>
          <select
            value={settings.timezone}
            onChange={(e: ChangeEvent<HTMLSelectElement>) =>
              update("timezone", e.target.value as Timezone)
            }
          >
            <option value="UTC">UTC</option>
            <option value="EST">Eastern Time</option>
            <option value="PST">Pacific Time</option>
            <option value="ICT">Indochina Time (ICT)</option>
          </select>
        </div>

        <div className="form-group toggle-group">
          <label>
            <input
              type="checkbox"
              checked={settings.darkMode}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                update("darkMode", e.target.checked)
              }
            />
            Dark Mode
          </label>
        </div>

        <div className="form-group toggle-group">
          <label>
            <input
              type="checkbox"
              checked={settings.emailNotifications}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                update("emailNotifications", e.target.checked)
              }
            />
            Email Notifications
          </label>
        </div>

        <div className="form-group toggle-group">
          <label>
            <input
              type="checkbox"
              checked={settings.pushNotifications}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                update("pushNotifications", e.target.checked)
              }
            />
            Push Notifications
          </label>
        </div>

        <button type="submit" className="save-btn">
          {saved ? "Saved!" : "Save Settings"}
        </button>
      </form>
    </div>
  );
};

export default App;
