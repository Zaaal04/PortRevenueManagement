import React, { useState, useRef } from 'react';
import { Upload, Shield, Anchor, FileSpreadsheet, Loader2, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function InitPage() {
  const { checkInit } = useAuth();
  const [adminPassword, setAdminPassword] = useState('');
  const [files, setFiles] = useState([]);
  const [labels, setLabels] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  function handleFileChange(e) {
    const selected = Array.from(e.target.files);
    if (selected.length === 0) return;
    const newLabels = selected.map((f) =>
      f.name.replace(/\.xlsx?$/i, '').replace(/[_-]+/g, ' ').trim()
    );
    setFiles((prev) => [...prev, ...selected]);
    setLabels((prev) => [...prev, ...newLabels]);
    e.target.value = '';
  }

  function removeFile(index) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setLabels((prev) => prev.filter((_, i) => i !== index));
  }

  function updateLabel(index, value) {
    setLabels((prev) => prev.map((l, i) => (i === index ? value : l)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!adminPassword.trim()) {
      setError('Master admin password is required.');
      return;
    }
    if (files.length === 0) {
      setError('Please upload at least one Excel file.');
      return;
    }

    setSubmitting(true);
    setProgress('Uploading files and building system structure...');

    try {
      const formData = new FormData();
      formData.append('adminPassword', adminPassword);
      formData.append('labels', JSON.stringify(labels));
      files.forEach((f) => formData.append('files', f));

      await api.post('/auth/initialize', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      });

      setProgress('System initialized successfully! Redirecting...');
      setTimeout(async () => {
        await checkInit();
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Initialization failed.');
      setProgress('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="watermark-bg flex items-center justify-center min-h-screen p-4">
      <div className="glass-card w-full max-w-xl p-10">
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-white overflow-hidden flex items-center justify-center mb-4 shadow-lg border border-slate-100">
            <img src="/cpt.jpg" alt="Cochin Port Authority Logo" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl font-extrabold text-copa-navy tracking-tight">
            ⚓ Port System Initialization
          </h1>
          <p className="text-gray-500 text-sm mt-2 text-center">
            Configure master credentials and upload initial financial datasets
          </p>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-copa-navy/20 to-transparent mb-8" />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Admin Password */}
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Shield className="w-4 h-4 text-copa-navy" />
              Master Admin Password
            </label>
            <input
              type="password"
              className="copa-input"
              placeholder="Enter master admin password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              disabled={submitting}
            />
          </div>

          {/* File Upload Area */}
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <FileSpreadsheet className="w-4 h-4 text-copa-navy" />
              Financial Data Files (.xlsx)
            </label>
            <div
              className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-copa-blue hover:bg-copa-blue/5 transition-all duration-200"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <p className="text-sm text-gray-600 font-medium">
                Click to upload Excel files
              </p>
              <p className="text-xs text-gray-400 mt-1">
                .xlsx format only · Multiple files supported
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              multiple
              className="hidden"
              onChange={handleFileChange}
              disabled={submitting}
            />
          </div>

          {/* File List with Label Inputs */}
          {files.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">
                Uploaded Files ({files.length})
              </p>
              {files.map((f, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 p-3 shadow-sm"
                >
                  <FileSpreadsheet className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-400 truncate">{f.name}</p>
                    <input
                      type="text"
                      className="w-full mt-1 px-3 py-1.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-copa-blue focus:border-transparent"
                      placeholder="Dataset label"
                      value={labels[i]}
                      onChange={(e) => updateLabel(i, e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    className="p-1 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                    disabled={submitting}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          {/* Progress */}
          {progress && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-copa-navy text-sm font-medium flex items-center gap-3">
              {submitting && <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />}
              {progress}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="copa-btn w-full flex items-center justify-center gap-3 text-base"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Building System Structure...
              </>
            ) : (
              <>
                <Anchor className="w-5 h-5" />
                Build System Structure
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
