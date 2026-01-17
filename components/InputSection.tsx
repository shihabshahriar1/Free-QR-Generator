
import React from 'react';
import { QRType } from '../types';

interface InputSectionProps {
  type: QRType;
  data: Record<string, string>;
  onChange: (field: string, value: string) => void;
}

const InputSection: React.FC<InputSectionProps> = ({ type, data, onChange }) => {
  const renderField = (label: string, field: string, placeholder: string, inputType: string = "text") => (
    <div className="mb-4">
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input
        type={inputType}
        value={data[field] || ''}
        onChange={(e) => onChange(field, e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
      />
    </div>
  );

  switch (type) {
    case QRType.URL:
      return renderField("Website URL", "url", "https://example.com");
    case QRType.TEXT:
      return (
        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
          <textarea
            value={data.text || ''}
            onChange={(e) => onChange("text", e.target.value)}
            placeholder="Enter your message here..."
            className="w-full h-32 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
          />
        </div>
      );
    case QRType.V_CARD:
      return (
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-1">{renderField("First Name", "firstName", "John")}</div>
          <div className="col-span-1">{renderField("Last Name", "lastName", "Doe")}</div>
          <div className="col-span-2">{renderField("Email", "email", "john@example.com", "email")}</div>
          <div className="col-span-1">{renderField("Phone", "phone", "+1234567890", "tel")}</div>
          <div className="col-span-1">{renderField("Organization", "org", "ACME Inc")}</div>
        </div>
      );
    case QRType.WIFI:
      return (
        <div className="space-y-4">
          {renderField("Network Name (SSID)", "ssid", "MyHomeWiFi")}
          {renderField("Password", "password", "••••••••", "password")}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Encryption</label>
            <select
              value={data.encryption || 'WPA'}
              onChange={(e) => onChange("encryption", e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none"
            >
              <option value="WPA">WPA/WPA2</option>
              <option value="WEP">WEP</option>
              <option value="nopass">None</option>
            </select>
          </div>
        </div>
      );
    case QRType.PHONE:
      return renderField("Phone Number", "phone", "+1234567890", "tel");
    case QRType.EMAIL:
      return (
        <div className="space-y-4">
          {renderField("Recipient Email", "email", "hello@example.com", "email")}
          {renderField("Subject", "subject", "Contact Request")}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">Message Body</label>
            <textarea
              value={data.body || ''}
              onChange={(e) => onChange("body", e.target.value)}
              className="w-full h-24 px-4 py-2 border border-slate-200 rounded-lg outline-none resize-none"
            />
          </div>
        </div>
      );
    case QRType.EVENT:
      return (
        <div className="space-y-4">
          {renderField("Event Title", "title", "Annual Conference")}
          {renderField("Location", "location", "Grand Hall, NY")}
          {renderField("Start Date/Time", "date", "", "datetime-local")}
        </div>
      );
    default:
      return <div className="text-slate-400">Select a QR type to begin.</div>;
  }
};

export default InputSection;
