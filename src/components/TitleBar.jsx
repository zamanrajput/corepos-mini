/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { BRAND } from '../lib/branding';
import { Minus, Maximize2, X } from 'lucide-react';

export default function TitleBar({ className = '' }) {
  const style = { WebkitAppRegion: 'no-drag' };

  const btn = 'w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all duration-150 group flex-shrink-0';

  return (
    <div className={`titlebar fixed top-0 left-0 right-0 h-8 z-50 flex items-center justify-between px-3 gap-1.5 ${className}`}>
      <span className="text-[10px] text-dark-400 tracking-wide select-none pointer-events-none">
        {BRAND.product} · {BRAND.powered}
      </span>
      <div className="flex items-center gap-1.5">
      <button style={style} onClick={() => window.api?.minimize()} title="Minimize"
        className={`${btn} bg-yellow-500 hover:bg-yellow-400`}>
        <Minus size={7} className="text-yellow-900 opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={3} />
      </button>
      <button style={style} onClick={() => window.api?.maximize()} title="Maximize"
        className={`${btn} bg-green-500 hover:bg-green-400`}>
        <Maximize2 size={7} className="text-green-900 opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={3} />
      </button>
      <button style={style} onClick={() => window.api?.close()} title="Close"
        className={`${btn} bg-red-500 hover:bg-red-400`}>
        <X size={7} className="text-red-900 opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={3} />
      </button>
      </div>
    </div>
  );
}
