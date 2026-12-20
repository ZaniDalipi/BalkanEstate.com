import React from 'react';
import { AGENTS_PAGE_CSS } from './agentsPageCss';

/** The agents page's own animation styles (the decorative orbs were dropped with the flat redesign). */
const AgentsPageBackdrop: React.FC = () => <style>{AGENTS_PAGE_CSS}</style>;

export default AgentsPageBackdrop;
