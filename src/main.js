// src/main.js — entry point of the Hypercurious Lab website.
//
// Global context: index.html already contains all text (rendered at build
// time). This file only loads fonts and styles and then starts the optional
// layers, each in its own clearly named phase. Every phase is progressive
// enhancement: if one fails, the readable page underneath is unaffected.

// Self-hosted variable fonts (no third-party font requests).
// Source: https://fontsource.org/docs/getting-started/variable
import '@fontsource-variable/unbounded'; // display: lab name, platform titles
import '@fontsource-variable/atkinson-hyperlegible-next'; // body text
import '@fontsource-variable/jetbrains-mono'; // labels, HUD

// All site styles (see src/styles/index.css for the order).
import './styles/index.css';

// Mark that JavaScript is running, so CSS can enable JS-only presentation.
document.documentElement.classList.add('js');
