import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Loader2 } from 'lucide-react';
import api from '../../api/client';

export default function DatasetUpload({ onSuccess }) {
  const [label, setLabel] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  function handleFileChange(e) {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      if (!label.trim()) {
        setLabel(selected.name.replace(/\.xlsx?$/i, '').replace(/[_-]+/g, ' ').trim());
      }
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (!label.trim()) {
      setMessage({ type: 'error', text: 'Dataset label is required.' });
      return;
    }
    if (!file) {
      setMessage({ type: 'error', text: 'Please select an Excel file.' });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('label', label);
      formData.append('file', file);

      await api.post('/admin/ingest', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      });

      setMessage({ type: 'success', text: 'Dataset ingested successfully!' });
      setLabel('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onSuccess) onSuccess();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || 'Ingestion failed.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="kpi-card p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-copa-navy/10 flex items-center justify-center">
          <Upload className="w-6 h-6 text-copa-navy" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-800">Ingest Supplementary Dataset</h2>
          <p className="text-sm text-gray-500">Upload a new Excel financial dataset</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="text-sm font-semibold text-gray-700 mb-2 block">
            Dataset Label
          </label>
          <input
            type="text"
            className="copa-input"
            placeholder="e.g., FY 2024-25"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            disabled={submitting}
          />
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-700 mb-2 block">
            Excel File (.xlsx)
          </label>
          <div
            className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center cursor-pointer hover:border-copa-blue hover:bg-copa-blue/5 transition-all duration-200"
            onClick={() => fileInputRef.current?.click()}
          >
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileSpreadsheet className="w-6 h-6 text-green-600" />
                <span className="text-sm font-medium text-gray-700">{file.name}</span>
              </div>
            ) : (
              <>
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 font-medium">Click to select file</p>
                <p className="text-xs text-gray-400 mt-1">.xlsx format only</p>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={handleFileChange}
            disabled={submitting}
          />
        </div>

        {message.text && (
          <div
            className={`rounded-xl p-4 text-sm font-medium ${
              message.type === 'success'
                ? 'bg-green-50 border border-green-200 text-green-700'
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <button
          type="submit"
          className="copa-btn flex items-center justify-center gap-3"
          disabled={submitting}
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Ingesting...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              Ingest Dataset
            </>
          )}
        </button>
      </form>
    </div>
  );
}
