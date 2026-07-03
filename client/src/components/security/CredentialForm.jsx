import React, { useState } from 'react';
import { Lock, ShieldCheck, Loader2 } from 'lucide-react';
import api from '../../api/client';

export default function CredentialForm() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (!newPassword.trim()) {
      setMessage({ type: 'error', text: 'New password/PIN is required.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/security/update-credentials', { newPassword, confirmPassword });
      setMessage({ type: 'success', text: 'Credentials updated successfully.' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || 'Failed to update credentials.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto mt-8">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#003366]/10 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-[#003366]" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-800 tracking-tight leading-none">Update Your Login Credentials</h2>
            <p className="text-xs font-semibold text-slate-400 mt-1.5">Set a new password or access PIN</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Lock className="w-4 h-4 text-[#003366]" />
              New Password / PIN
            </label>
            <input
              type="password"
              className="copa-input"
              placeholder="Enter new password or PIN"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Lock className="w-4 h-4 text-[#003366]" />
              Confirm Password / PIN
            </label>
            <input
              type="password"
              className="copa-input"
              placeholder="Confirm new password or PIN"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
            className="copa-btn w-full flex items-center justify-center gap-3"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Updating...
              </>
            ) : (
              <>
                <ShieldCheck className="w-5 h-5" />
                Update Credentials
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
