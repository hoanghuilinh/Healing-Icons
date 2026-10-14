'use client';
// <HealingIconsProvider size={20} strokeWidth={1.75}>…</HealingIconsProvider>: defaults for every
// icon inside (props on an icon still win). Applies to icons rendered in client components.
import { createElement as h } from 'react';
import { IconContext } from './create-icon.js';

export const HealingIconsProvider = ({ children, ...defaults }) =>
  IconContext ? h(IconContext.Provider, { value: defaults }, children) : children;
