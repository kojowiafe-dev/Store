'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minLength?: number;
  required?: boolean;
  autoComplete?: string;
  id?: string;
  showIcon?: boolean;
}

export function PasswordInput({
  value,
  onChange,
  placeholder = '••••••••',
  minLength,
  required = true,
  autoComplete,
  id,
  showIcon = true,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative flex items-center group">
      {showIcon && (
        <Lock
          className="absolute left-3.5 w-4 h-4 text-[#8A847A] group-focus-within:text-[#141413] transition-colors pointer-events-none"
          strokeWidth={1.75}
        />
      )}
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full text-xs sm:text-sm ${
          showIcon ? 'pl-10' : 'pl-3.5'
        } pr-20 py-2.5 rounded-xl border border-[#E2DDD3] bg-[#F6F4EF]/40 focus:bg-white focus:outline-none focus:border-[#141413] focus:ring-4 focus:ring-[#141413]/5 transition-all font-normal placeholder:text-[#8A847A] [&::-ms-reveal]:hidden [&::-ms-clear]:hidden`}
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute right-2 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white border border-[#E7E3DA] hover:border-[#141413]/30 text-[#57534E] hover:text-[#141413] transition-colors cursor-pointer select-none shadow-2xs"
      >
        {visible ? (
          <>
            <EyeOff className="w-3 h-3" />
            <span>Hide</span>
          </>
        ) : (
          <>
            <Eye className="w-3 h-3" />
            <span>Show</span>
          </>
        )}
      </button>
    </div>
  );
}
