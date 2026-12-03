import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';

export const AuthGate: React.FC = () => {
  const { login, registerGuest } = useGabay();

  const [mode, setMode] = useState<'login' | 'guest-register'>('login');

  // Login State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Guest Registration State
  const [fullName, setFullName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [purposeOfVisit, setPurposeOfVisit] = useState('');
  const [guestPassword, setGuestPassword] = useState('');
  const [showGuestPassword, setShowGuestPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = login(identifier, password);
    if (!res.ok) {
      setAuthError(res.message);
    }
  };

  const handleGuestRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    const res = registerGuest({
      fullName,
      email: guestEmail,
      contactNumber,
      purposeOfVisit,
      password: guestPassword,
    });
    if (!res.ok) {
      setRegError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4">
      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Branding & Demo Info Column */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-blue-900 leading-tight">
                GABAY
              </h1>
              <p className="text-xs text-slate-600">
                Bicol University Polangui Campus
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              Campus Navigation, Room Availability & Faculty Presence System
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Use a synthetic demo account. Roles and credentials are stored in this browser for simulation only. Never enter a real password or personal information.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-blue-50/70 border border-blue-200 space-y-2.5 text-xs">
            <div className="font-bold text-blue-900">
              Demo Accounts Reference (DEMO DATA)
            </div>
            <p className="text-[11px] text-blue-800">
              Password for all sample accounts: <strong>GabayDemoOnly2026</strong>
            </p>
            <div className="space-y-1.5 text-[11px] text-slate-700">
              <div>
                <span className="font-bold text-blue-800">Student:</span>{' '}
                student@gabay.invalid
              </div>
              <div>
                <span className="font-bold text-blue-800">Faculty:</span>{' '}
                faculty01@gabay.invalid
              </div>
              <div>
                <span className="font-bold text-orange-700">Approved Guest:</span>{' '}
                guest.approved@gabay.invalid
              </div>
              <div>
                <span className="font-bold text-orange-700">Pending Guest:</span>{' '}
                guest.pending@gabay.invalid
              </div>
              <div>
                <span className="font-bold text-blue-800">Admin / Guardhouse:</span>{' '}
                admin@gabay.invalid
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex border-b border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError(null);
                setRegError(null);
              }}
              className={`flex-1 py-3.5 px-4 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                mode === 'login'
                  ? 'border-blue-600 text-blue-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-4 h-4" />
              Account Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('guest-register');
                setAuthError(null);
                setRegError(null);
              }}
              className={`flex-1 py-3.5 px-4 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                mode === 'guest-register'
                  ? 'border-orange-600 text-orange-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              Guest Registration
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Sign in to GABAY
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter your registered email or username and password.
                </p>
              </div>

              {authError && (
                <div className="p-3 rounded-lg bg-orange-50 border border-orange-300 text-xs text-orange-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="gabay-login-id"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email or Username
                </label>
                <input
                  id="gabay-login-id"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. student@gabay.invalid"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="gabay-login-pw"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="gabay-login-pw"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                Login
              </button>

              <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between">
                <span>Visiting campus as a guest?</span>
                <button
                  type="button"
                  onClick={() => setMode('guest-register')}
                  className="font-semibold text-orange-600 hover:text-orange-700"
                >
                  Register Guest Account
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleGuestRegisterSubmit} className="p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Campus Guest Registration
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Guest accounts require administrator approval before a Guardhouse QR code is issued. Faculty accounts are created only by administrators.
                </p>
              </div>

              {regError && (
                <div className="p-3 rounded-lg bg-orange-50 border border-orange-300 text-xs text-orange-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                  <span>{regError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Demo Visitor 01"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    required
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="0917-000-0000"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="visitor@example.com"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Purpose of Visit
                </label>
                <input
                  type="text"
                  required
                  value={purposeOfVisit}
                  onChange={(e) => setPurposeOfVisit(e.target.value)}
                  placeholder="e.g. Registrar inquiry, campus tour, academic meeting"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Account Password (min. 6 characters)
                </label>
                <div className="relative">
                  <input
                    type={showGuestPassword ? 'text' : 'password'}
                    required
                    value={guestPassword}
                    onChange={(e) => setGuestPassword(e.target.value)}
                    placeholder="Create a password"
                    className="w-full pl-3 pr-10 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowGuestPassword((s) => !s)}
                    aria-label={showGuestPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                  >
                    {showGuestPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Upon registration, your guest status is set to <strong>Pending Approval</strong>. Once approved by an admin, your unique QR code becomes active in your profile.
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 transition-colors"
              >
                Submit Guest Registration
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
