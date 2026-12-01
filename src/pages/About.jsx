/*
 * The contents of this file are subject to the Common Public Attribution License Version 1.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at https://spdx.org/licenses/CPAL-1.0.html. The License is based on the Mozilla Public License Version 1.1 but Sections 14 and 15 have been added to cover use of software over a computer network and provide for limited attribution for the Original Developer. In addition, Exhibit A has been modified to be consistent with Exhibit B.
 * Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either express or implied. See the License for the specific language governing rights and limitations under the License.
 * The Original Code is Core POS Mini.
 * The Original Developer is the Initial Developer.
 * The Initial Developer of the Original Code is CoreLogic Solutions. All portions of the code written by CoreLogic Solutions are Copyright (c) 2026 CoreLogic Solutions. All Rights Reserved.
 * Contributor ______________________.
 */

import { BRAND } from '../lib/branding';
import { Coffee, Globe, Mail, Code2, Shield, Zap, HeartHandshake } from 'lucide-react';

export default function About() {
  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-6 py-4 border-b border-dark-600">
        <h1 className="font-display font-700 text-xl">About</h1>
        <p className="text-dark-400 text-xs mt-0.5">{BRAND.product} — by {BRAND.name}</p>
      </div>

      <div className="flex-1 px-6 py-6 space-y-5 max-w-2xl">

        {/* App identity */}
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 flex items-center gap-5">
          <div className="w-16 h-16 bg-brand-500 rounded-2xl flex items-center justify-center flex-shrink-0 pulse-orange">
            <Coffee size={32} className="text-white" />
          </div>
          <div>
            <h2 className="font-display font-800 text-2xl text-white leading-tight">Core POS Mini</h2>
            <p className="text-dark-300 text-sm mt-0.5">Point of Sale System for Cafes & Play Areas</p>
            <div className="flex items-center gap-3 mt-2">
              <span className="px-2 py-0.5 bg-brand-500/15 border border-brand-500/20 text-brand-400 text-xs rounded-full font-600">v{BRAND.version}</span>
              <span className="px-2 py-0.5 bg-dark-600 text-dark-300 text-xs rounded-full">{BRAND.edition}</span>
              <span className="px-2 py-0.5 bg-dark-600 text-dark-300 text-xs rounded-full">2026</span>
            </div>
          </div>
        </div>

        {/* Developer card */}
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6">
          <h3 className="font-display font-700 text-sm text-brand-400 uppercase tracking-widest mb-4">Developed By</h3>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0">
              <Code2 size={22} className="text-white" />
            </div>
            <div className="flex-1">
              <p className="font-display font-700 text-xl text-white">{BRAND.name}</p>
              <p className="text-dark-300 text-sm mt-1 leading-relaxed">
                We build fast, reliable, and practical software for businesses across Pakistan and internationally.
                From POS systems to full-scale SaaS platforms — we deliver with precision.
              </p>

              <div className="mt-4 space-y-2">
                <a href="#" className="flex items-center gap-3 text-sm text-dark-300 hover:text-brand-400 transition-colors group">
                  <div className="w-7 h-7 rounded-lg bg-dark-700 group-hover:bg-brand-500/15 flex items-center justify-center transition-colors">
                    <Globe size={13} className="text-brand-400" />
                  </div>
                  {BRAND.website}
                </a>
                <a href="#" className="flex items-center gap-3 text-sm text-dark-300 hover:text-brand-400 transition-colors group">
                  <div className="w-7 h-7 rounded-lg bg-dark-700 group-hover:bg-brand-500/15 flex items-center justify-center transition-colors">
                    <Mail size={13} className="text-brand-400" />
                  </div>
                  {BRAND.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6">
          <h3 className="font-display font-700 text-sm text-brand-400 uppercase tracking-widest mb-4">What's Included</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Zap,            label: 'Fast POS',           desc: 'One-tap orders, instant cart' },
              { icon: Shield,         label: 'Secure Login',        desc: 'Password-protected access' },
              { icon: Coffee,         label: 'Item Management',     desc: 'Add, edit, categorize items' },
              { icon: HeartHandshake, label: 'Stock Tracking',      desc: 'Auto-deduct on every sale' },
              { icon: Code2,          label: 'Offline First',       desc: 'No internet required' },
              { icon: Globe,          label: 'Thermal Printing',    desc: '80mm USB ESC/POS support' },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-center gap-3 p-3 bg-dark-700 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-brand-500/15 flex items-center justify-center flex-shrink-0">
                  <Icon size={15} className="text-brand-400" />
                </div>
                <div>
                  <p className="text-sm font-600 text-white leading-tight">{label}</p>
                  <p className="text-xs text-dark-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer note */}
        <div className="text-center pb-4">
          <p className="text-xs text-dark-500">
            © 2026 CoreLogic Solutions · All rights reserved
          </p>
          <p className="text-xs text-dark-600 mt-1">
            Free to use. CoreLogic Solutions branding is part of the software and cannot be removed.
          </p>
        </div>

      </div>
    </div>
  );
}
