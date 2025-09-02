
import React, { useState } from 'react';
import { supabase } from '../services/supabase.ts';
import { UserRole } from '../types.ts';
import { SparklesIcon, LoadingSpinner, AcademicCapIcon, UserIcon, ArrowUturnLeftIcon } from './icons.tsx';

export const Auth: React.FC = () => {
  const [step, setStep] = useState<'role' | 'form'>('role');
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSignUp, setIsSignUp] = useState(false);
  const [role, setRole] = useState<UserRole>('student');

  const handleRoleSelect = (selectedRole: UserRole) => {
    setRole(selectedRole);
    setError(null);
    setStep('form');
  };

  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role: role,
              full_name: fullName,
            },
          },
        });
        if (error) throw error;
        alert('Success! Please check your email to verify your account.');

      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (error: any) {
      setError(error.error_description || error.message);
    } finally {
      setLoading(false);
    }
  };
  
  const handleBack = () => {
    setError(null);
    if (step === 'form') {
        setStep('role');
    }
  };

  const renderHeader = (showBack: boolean) => (
     <header className="flex-shrink-0 flex items-center justify-between p-4 border-b border-white/20">
        <div className="w-8">
            {showBack && (
                <button onClick={handleBack} className="p-1 rounded-md hover:bg-white/10 transition-colors" aria-label="Go back">
                    <ArrowUturnLeftIcon className="w-6 h-6 text-white/80"/>
                </button>
            )}
        </div>
        <div className="flex items-center gap-2">
            <SparklesIcon className="w-7 h-7 text-yellow-300"/>
            <h1 className="text-xl md:text-2xl font-bold text-white">Mwalimu AI</h1>
        </div>
        <div className="w-8"></div>
      </header>
  );

  const renderRoleSelector = () => (
    <>
      {renderHeader(false)}
      <main className="flex-grow overflow-y-auto flex flex-col items-center justify-center p-4 text-center">
        <div className="w-full max-w-md">
            <h2 className="text-3xl font-bold text-white">Karibu! Welcome</h2>
            <p className="text-white/80 mt-1 mb-8">To get started, please select your role.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button onClick={() => handleRoleSelect('student')} className="group flex flex-col items-center justify-center text-center p-6 bg-white/20 rounded-2xl border-2 border-white/30 hover:border-white hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg">
                    <UserIcon className="w-10 h-10 mb-3 text-yellow-300" />
                    <span className="text-xl font-semibold text-white">I'm a Student</span>
                </button>
                <button onClick={() => handleRoleSelect('teacher')} className="group flex flex-col items-center justify-center text-center p-6 bg-white/20 rounded-2xl border-2 border-white/30 hover:border-white hover:bg-white/30 transition-all duration-300 transform hover:scale-105 shadow-lg">
                    <AcademicCapIcon className="w-10 h-10 mb-3 text-yellow-300" />
                    <span className="text-xl font-semibold text-white">I'm a Teacher</span>
                </button>
            </div>
        </div>
      </main>
    </>
  );

  const renderAuthForm = () => (
     <>
        {renderHeader(true)}
        <main className="flex-grow overflow-y-auto flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="mb-6 text-center">
                    <h2 className="text-3xl font-bold text-white">Welcome, {role === 'student' ? 'Student' : 'Teacher'}!</h2>
                    <p className="text-white/80 mt-1">
                        {isSignUp ? 'Create an account' : 'Sign in to your account'} to continue.
                    </p>
                </div>
                
                <form onSubmit={handleAuthAction} className="space-y-4">
                {isSignUp && (
                    <div>
                        <label className="text-sm font-medium text-white/80" htmlFor="full-name">Full Name</label>
                        <input
                        id="full-name"
                        className="w-full p-3 mt-1 bg-white/20 border border-transparent rounded-xl text-white placeholder-white/70 focus:ring-2 focus:ring-yellow-300 focus:border-yellow-300 transition-all duration-200"
                        type="text"
                        placeholder="e.g. Ada Lovelace"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        />
                    </div>
                )}
                <div>
                    <label className="text-sm font-medium text-white/80" htmlFor="email">Email</label>
                    <input
                    id="email"
                    className="w-full p-3 mt-1 bg-white/20 border border-transparent rounded-xl text-white placeholder-white/70 focus:ring-2 focus:ring-yellow-300 focus:border-yellow-300 transition-all duration-200"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    />
                </div>
                <div>
                    <label className="text-sm font-medium text-white/80" htmlFor="password">Password</label>
                    <input
                    id="password"
                    className="w-full p-3 mt-1 bg-white/20 border border-transparent rounded-xl text-white placeholder-white/70 focus:ring-2 focus:ring-yellow-300 focus:border-yellow-300 transition-all duration-200"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    />
                </div>

                {error && <p className="text-yellow-300 bg-red-500/50 rounded-lg p-2 text-sm text-center">{error}</p>}
                
                <div>
                    <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-3 bg-pink-500 text-white font-bold py-3 px-6 rounded-xl text-lg hover:bg-pink-600 transition-all duration-300 transform hover:scale-105 disabled:bg-pink-400 disabled:cursor-wait"
                    >
                    {loading && <LoadingSpinner className="w-6 h-6" />}
                    <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                    </button>
                </div>

                <div className="text-center">
                    <button
                    type="button"
                    onClick={() => {
                        setIsSignUp(!isSignUp);
                        setError(null);
                    }}
                    className="text-sm text-white/70 hover:text-white hover:underline"
                    >
                    {isSignUp
                        ? 'Already have an account? Sign In'
                        : "Don't have an account? Sign Up"}
                    </button>
                </div>
                </form>
            </div>
        </main>
    </>
  );
  
  const renderContent = () => {
      switch(step) {
          case 'role': return renderRoleSelector();
          case 'form': return renderAuthForm();
          default: return renderRoleSelector();
      }
  }

  return (
    <div className="flex flex-col w-full h-screen sm:h-[90vh] max-w-5xl mx-auto overflow-hidden bg-black/20 backdrop-blur-md sm:rounded-2xl shadow-2xl ring-1 ring-white/20">
      {renderContent()}
    </div>
  );
};
