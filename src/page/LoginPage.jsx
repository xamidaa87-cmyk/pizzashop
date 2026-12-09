import React, { useState } from 'react';
import { loginWithBackendAndEnv } from '../config/request';

export default function LoginPage({ onSuccess, onBackHome }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setError('Login va parolni kiriting.');
      return;
    }

    setLoading(true);
    try {
      const session = await loginWithBackendAndEnv({ username, password });
      onSuccess(session);
    } catch (err) {
      setError(err.message || 'Login yoki parol xato');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex min-h-[calc(100vh-64px)] items-center justify-center px-3 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-[#3a1604] bg-[#1d0901] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2e1002] pb-3">
          <h1 className="text-lg font-extrabold text-[#ff5d00]">Log in</h1>
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs text-stone-400 hover:text-white"
          >
            ← Orqaga
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-300">Login</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin / worker"
              className="w-full rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#ff5d00] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-300">Parol</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#3a1604] bg-[#140600] px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-[#ff5d00] focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#ff5d00] py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#ff5d00]/25 transition hover:bg-[#e55200] disabled:opacity-60"
          >
            {loading ? 'Tekshirilmoqda...' : 'Kirish'}
          </button>
        </form>
      </div>
    </section>
  );
}
